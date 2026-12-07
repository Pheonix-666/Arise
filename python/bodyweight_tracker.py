"""
ARISE - Real-Time Bodyweight Exercise Vision Tracker (Python)
Live camera tracking with MediaPipe Tasks Vision, Skeleton Rendering, and Cyberpunk HUD.
"""

import sys
import os
import time
import argparse
import cv2
import numpy as np

try:
    import winsound

    def play_sound(freq: int = 880, dur: int = 100):
        try:
            winsound.Beep(freq, dur)
        except Exception:
            pass
except Exception:
    def play_sound(freq: int = 880, dur: int = 100):
        pass

import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

from geometry import (
    Landmark,
    NOSE,
    LEFT_SHOULDER,
    RIGHT_SHOULDER,
    LEFT_ELBOW,
    RIGHT_ELBOW,
    select_best_side,
    smooth_landmarks,
    SKELETON_CONNECTIONS,
)
from rep_counter import BodyweightRepCounter

MODEL_PATH = os.path.join(
    os.path.dirname(__file__), "..", "public", "mediapipe", "pose_landmarker_lite.task"
)


def create_detector(model_path: str = MODEL_PATH):
    norm_path = os.path.abspath(model_path)
    if not os.path.exists(norm_path):
        raise FileNotFoundError(f"Model file not found at {norm_path}")
    base_options = python.BaseOptions(model_asset_path=norm_path)
    options = vision.PoseLandmarkerOptions(
        base_options=base_options,
        running_mode=vision.RunningMode.IMAGE,
        num_poses=1,
        min_pose_detection_confidence=0.5,
        min_pose_presence_confidence=0.5,
        min_tracking_confidence=0.5,
    )
    return vision.PoseLandmarker.create_from_options(options)


def draw_skeleton(frame: np.ndarray, landmarks: list, is_depth_reached: bool):
    h, w, _ = frame.shape
    bone_color = (0, 255, 128) if is_depth_reached else (255, 242, 0)

    for i, j in SKELETON_CONNECTIONS:
        if i < len(landmarks) and j < len(landmarks):
            a, b = landmarks[i], landmarks[j]
            if a.visibility > 0.4 and b.visibility > 0.4:
                pt1 = (int(a.x * w), int(a.y * h))
                pt2 = (int(b.x * w), int(b.y * h))
                cv2.line(frame, pt1, pt2, bone_color, 2, cv2.LINE_AA)

    for lm in landmarks:
        if lm.visibility > 0.5:
            pt = (int(lm.x * w), int(lm.y * h))
            cv2.circle(frame, pt, 4, (246, 92, 139), -1, cv2.LINE_AA)


def draw_hud(
    frame: np.ndarray,
    result: dict,
    landmarks: list,
    side: str,
    fps: float = 0.0,
):
    h, w, _ = frame.shape
    # Top banner
    cv2.rectangle(frame, (0, 0), (w, 85), (8, 5, 3), -1)
    cv2.line(frame, (0, 85), (w, 85), (255, 242, 0), 2)

    ex_name = result["exercise"].upper().replace("_", " ")
    cv2.putText(
        frame,
        f"[ ARISE // {ex_name} ]",
        (15, 25),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.55,
        (255, 242, 0),
        1,
        cv2.LINE_AA,
    )

    reps_str = f"REPS: {result['reps']}"
    cv2.putText(
        frame,
        reps_str,
        (15, 65),
        cv2.FONT_HERSHEY_DUPLEX,
        1.1,
        (255, 255, 255),
        2,
        cv2.LINE_AA,
    )

    phase_str = result["phase"].upper()
    phase_color = (0, 255, 128) if result["bottom_reached"] else (200, 200, 200)
    cv2.putText(
        frame,
        f"PHASE: {phase_str}",
        (w - 260, 30),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.55,
        phase_color,
        1,
        cv2.LINE_AA,
    )

    info_str = f"Angle: {result['angle']}deg | FPS: {int(fps)}"
    cv2.putText(
        frame,
        info_str,
        (w - 260, 60),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.45,
        (180, 180, 180),
        1,
        cv2.LINE_AA,
    )

    # Push-up horizontal elbow depth line
    if result["exercise"] == "push_up" and landmarks:
        e_idx = LEFT_ELBOW if side == "left" else RIGHT_ELBOW
        elbow_y = int(landmarks[e_idx].y * h)
        is_bottom = result["bottom_reached"]

        if 0 < elbow_y < h:
            line_color = (0, 255, 128) if is_bottom else (0, 200, 255)
            cv2.line(frame, (0, elbow_y), (w, elbow_y), line_color, 2, cv2.LINE_AA)
            tag = (
                "[ DEPTH CONFIRMED: HEAD BELOW ELBOW ]"
                if is_bottom
                else "ELBOW THRESHOLD: LOWER HEAD TO CROSS LINE"
            )
            cv2.putText(
                frame,
                tag,
                (20, max(20, elbow_y - 8)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                line_color,
                1,
                cv2.LINE_AA,
            )

    # Bottom feedback banner
    cv2.rectangle(frame, (0, h - 45), (w, h), (8, 5, 3), -1)
    msg_color = (0, 255, 255) if result["flags"] else (0, 255, 128)
    cv2.putText(
        frame,
        f"> {result['feedback']}",
        (15, h - 16),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.55,
        msg_color,
        1,
        cv2.LINE_AA,
    )


def main():
    parser = argparse.ArgumentParser(description="ARISE Bodyweight Calisthenics Tracker")
    parser.add_argument(
        "--exercise",
        type=str,
        default="push_up",
        choices=["push_up", "squat", "pull_up", "dip", "sit_up"],
        help="Bodyweight exercise to track",
    )
    parser.add_argument("--camera", type=int, default=0, help="Camera device index")
    parser.add_argument("--video", type=str, default=None, help="Video file path")
    parser.add_argument("--headless", action="store_true", help="Run without UI window")
    args = parser.parse_args()

    print(f"[ARISE TRACKER] Initializing {args.exercise.upper()} model...")
    detector = create_detector()
    counter = BodyweightRepCounter(exercise=args.exercise)

    cap_source = args.video if args.video else args.camera
    cap = cv2.VideoCapture(cap_source)
    if not cap.isOpened():
        print(f"Error: Unable to open video source {cap_source}")
        sys.exit(1)

    print(f"[ARISE TRACKER] Vision engine active. Press 'q' to stop, 'r' to reset.")

    smoothed_landmarks = None
    prev_reps = 0
    prev_time = time.time()
    fps = 30.0

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        now_time = time.time()
        fps = 0.9 * fps + 0.1 * (1.0 / max(0.001, now_time - prev_time))
        prev_time = now_time
        timestamp_ms = now_time * 1000.0

        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_frame)

        detection_result = detector.detect(mp_image)
        side = "left"
        res = {
            "exercise": args.exercise,
            "reps": counter.reps,
            "partial_reps": counter.partial_reps,
            "phase": counter.phase,
            "angle": 0.0,
            "bottom_reached": counter.bottom_reached,
            "flags": [],
            "feedback": "Position full body in frame",
        }

        if detection_result.pose_landmarks:
            raw_lm = detection_result.pose_landmarks[0]
            current_lms = [
                Landmark(x=lm.x, y=lm.y, z=lm.z, visibility=getattr(lm, "visibility", 1.0))
                for lm in raw_lm
            ]
            smoothed_landmarks = smooth_landmarks(smoothed_landmarks, current_lms, alpha=0.45)
            side = select_best_side(smoothed_landmarks)
            res = counter.process_frame(smoothed_landmarks, timestamp_ms)

            # Beep on rep complete
            if res["reps"] > prev_reps:
                play_sound(880, 120)
                prev_reps = res["reps"]

        if not args.headless:
            if smoothed_landmarks:
                draw_skeleton(frame, smoothed_landmarks, res["bottom_reached"])
            draw_hud(frame, res, smoothed_landmarks or [], side, fps)
            cv2.imshow("ARISE // Bodyweight Optical Tracker", frame)
            key = cv2.waitKey(1) & 0xFF
            if key == ord("q") or key == 27:
                break
            elif key == ord("r"):
                counter.reset()
                prev_reps = 0

    cap.release()
    cv2.destroyAllWindows()
    print("\n--- WORKOUT SESSION SUMMARY ---")
    print(f"Exercise: {args.exercise.upper()}")
    print(f"Counted Reps: {counter.reps}")
    print(f"Partial Reps: {counter.partial_reps}")
    print("-------------------------------")


if __name__ == "__main__":
    main()
