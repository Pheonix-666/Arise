"""
ARISE - Bodyweight Calisthenics Rep Counter Engine
Accurate rep counting with biomechanical depth and body alignment verification.
"""

from typing import List, Dict, Any, Optional
from geometry import (
    Landmark,
    NOSE,
    LEFT_SHOULDER,
    RIGHT_SHOULDER,
    LEFT_ELBOW,
    RIGHT_ELBOW,
    LEFT_WRIST,
    RIGHT_WRIST,
    LEFT_HIP,
    RIGHT_HIP,
    LEFT_KNEE,
    RIGHT_KNEE,
    LEFT_ANKLE,
    RIGHT_ANKLE,
    calculate_angle,
    select_best_side,
    check_body_line,
    is_head_below_elbow,
    is_hip_below_knee,
    is_chin_above_hands,
)


class BodyweightRepCounter:
    def __init__(self, exercise: str = "push_up", min_visibility: float = 0.5):
        self.exercise = exercise.lower()
        self.min_visibility = min_visibility
        self.reps = 0
        self.partial_reps = 0
        self.phase = "up"
        self.bottom_reached = False
        self.rep_start_time_ms = 0.0
        self.last_rep_end_time_ms = 0.0
        self.last_rep_duration_ms = 0.0
        self.active_flags: List[str] = []
        self.feedback_message = "Ready"

    def reset(self):
        self.reps = 0
        self.partial_reps = 0
        self.phase = "up"
        self.bottom_reached = False
        self.rep_start_time_ms = 0.0
        self.last_rep_end_time_ms = 0.0
        self.active_flags.clear()
        self.feedback_message = "Ready"

    def process_frame(
        self, landmarks: List[Landmark], timestamp_ms: float
    ) -> Dict[str, Any]:
        side = select_best_side(landmarks)
        s = LEFT_SHOULDER if side == "left" else RIGHT_SHOULDER
        e = LEFT_ELBOW if side == "left" else RIGHT_ELBOW
        w = LEFT_WRIST if side == "left" else RIGHT_WRIST
        h = LEFT_HIP if side == "left" else RIGHT_HIP
        k = LEFT_KNEE if side == "left" else RIGHT_KNEE
        a = LEFT_ANKLE if side == "left" else RIGHT_ANKLE
        head = landmarks[NOSE]

        self.active_flags.clear()

        # Check visibility
        needed = [s, e, w, h] if self.exercise != "squat" else [h, k, a]
        if any(landmarks[i].visibility < self.min_visibility for i in needed):
            self.feedback_message = "Align full body in camera view"
            return self._build_result(0.0)

        main_angle = 180.0
        depth_achieved = False

        if self.exercise == "push_up":
            main_angle = calculate_angle(landmarks[s], landmarks[e], landmarks[w])
            in_line, line_angle, line_flag = check_body_line(
                landmarks[s], landmarks[h], landmarks[a]
            )
            if not in_line:
                self.active_flags.append(line_flag)

            head_down = is_head_below_elbow(head, landmarks[e])
            # Proper push-up: elbow flexion <= 90 deg AND head goes below/level with elbow
            depth_achieved = (main_angle <= 90.0) and head_down

            if not head_down and main_angle < 110.0:
                self.active_flags.append("head_not_below_elbow")

            self._step_cycle(
                angle=main_angle,
                down_threshold=90.0,
                up_threshold=160.0,
                depth_achieved=depth_achieved,
                timestamp_ms=timestamp_ms,
            )

        elif self.exercise == "squat":
            main_angle = calculate_angle(landmarks[h], landmarks[k], landmarks[a])
            hip_down = is_hip_below_knee(landmarks[h], landmarks[k])
            depth_achieved = (main_angle <= 100.0) and hip_down

            self._step_cycle(
                angle=main_angle,
                down_threshold=100.0,
                up_threshold=160.0,
                depth_achieved=depth_achieved,
                timestamp_ms=timestamp_ms,
            )

        elif self.exercise == "pull_up":
            main_angle = calculate_angle(landmarks[s], landmarks[e], landmarks[w])
            chin_up = is_chin_above_hands(head, landmarks[w])
            depth_achieved = (main_angle <= 75.0) and chin_up

            self._step_cycle(
                angle=main_angle,
                down_threshold=75.0,
                up_threshold=150.0,
                depth_achieved=depth_achieved,
                timestamp_ms=timestamp_ms,
                invert=True,  # ascending to top contraction
            )

        elif self.exercise == "dip":
            main_angle = calculate_angle(landmarks[s], landmarks[e], landmarks[w])
            shoulder_down = is_head_below_elbow(landmarks[s], landmarks[e])
            depth_achieved = (main_angle <= 90.0) and shoulder_down

            self._step_cycle(
                angle=main_angle,
                down_threshold=90.0,
                up_threshold=155.0,
                depth_achieved=depth_achieved,
                timestamp_ms=timestamp_ms,
            )

        elif self.exercise == "sit_up":
            main_angle = calculate_angle(landmarks[s], landmarks[h], landmarks[k])
            depth_achieved = main_angle <= 70.0

            self._step_cycle(
                angle=main_angle,
                down_threshold=70.0,
                up_threshold=110.0,
                depth_achieved=depth_achieved,
                timestamp_ms=timestamp_ms,
                invert=True,
            )

        self._update_feedback(main_angle, depth_achieved)
        return self._build_result(main_angle)

    def _step_cycle(
        self,
        angle: float,
        down_threshold: float,
        up_threshold: float,
        depth_achieved: bool,
        timestamp_ms: float,
        invert: bool = False,
    ):
        if not invert:
            # Standard pushup/squat: down is lower angle, up is higher angle
            if self.phase == "up":
                if angle < up_threshold - 10.0:
                    self.rep_start_time_ms = timestamp_ms
                    if depth_achieved:
                        self.phase = "bottom"
                        self.bottom_reached = True
                    else:
                        self.phase = "descending"
                        self.bottom_reached = False
            elif self.phase == "descending":
                if depth_achieved:
                    self.phase = "bottom"
                    self.bottom_reached = True
                elif angle >= up_threshold - 5.0:
                    self.partial_reps += 1
                    self.phase = "up"
            elif self.phase == "bottom":
                if angle > down_threshold + 10.0:
                    self.phase = "ascending"
                    if angle >= up_threshold:
                        duration = timestamp_ms - self.rep_start_time_ms
                        self.last_rep_duration_ms = duration
                        if self.bottom_reached and duration >= 400.0:
                            self.reps += 1
                        else:
                            self.partial_reps += 1
                        self.last_rep_end_time_ms = timestamp_ms
                        self.phase = "up"
                        self.bottom_reached = False
            elif self.phase == "ascending":
                if angle >= up_threshold:
                    duration = timestamp_ms - self.rep_start_time_ms
                    self.last_rep_duration_ms = duration
                    if self.bottom_reached and duration >= 400.0:
                        self.reps += 1
                    else:
                        self.partial_reps += 1
                    self.last_rep_end_time_ms = timestamp_ms
                    self.phase = "up"
                    self.bottom_reached = False
        else:
            # Pull-up / sit-up: contraction is lower angle, start/lockout is higher angle
            if self.phase == "up":
                if angle < up_threshold - 10.0:
                    self.rep_start_time_ms = timestamp_ms
                    if depth_achieved:
                        self.phase = "bottom"
                        self.bottom_reached = True
                    else:
                        self.phase = "ascending"
                        self.bottom_reached = False
            elif self.phase == "ascending":
                if depth_achieved:
                    self.phase = "bottom"
                    self.bottom_reached = True
                elif angle >= up_threshold:
                    self.partial_reps += 1
                    self.phase = "up"
            elif self.phase == "bottom":
                if angle > down_threshold + 10.0:
                    self.phase = "descending"
                    if angle >= up_threshold:
                        duration = timestamp_ms - self.rep_start_time_ms
                        self.last_rep_duration_ms = duration
                        if self.bottom_reached and duration >= 400.0:
                            self.reps += 1
                        else:
                            self.partial_reps += 1
                        self.last_rep_end_time_ms = timestamp_ms
                        self.phase = "up"
                        self.bottom_reached = False
            elif self.phase == "descending":
                if angle >= up_threshold:
                    duration = timestamp_ms - self.rep_start_time_ms
                    self.last_rep_duration_ms = duration
                    if self.bottom_reached and duration >= 400.0:
                        self.reps += 1
                    else:
                        self.partial_reps += 1
                    self.last_rep_end_time_ms = timestamp_ms
                    self.phase = "up"
                    self.bottom_reached = False

    def _update_feedback(self, angle: float, depth_achieved: bool):
        if "likely_hip_sag" in self.active_flags:
            self.feedback_message = "Keep body straight: brace core!"
        elif "likely_hip_pike" in self.active_flags:
            self.feedback_message = "Hips too high: maintain straight line!"
        elif "head_not_below_elbow" in self.active_flags:
            self.feedback_message = "Go lower: head must descend below elbows!"
        elif self.phase == "bottom" or depth_achieved:
            self.feedback_message = "Full depth reached! Push up to lockout."
        elif self.phase == "descending":
            self.feedback_message = "Lowering: descend until head clears elbow."
        elif self.phase == "ascending":
            self.feedback_message = "Ascending: push through to full extension."
        else:
            self.feedback_message = "Form locked & ready."

    def _build_result(self, angle: float) -> Dict[str, Any]:
        return {
            "exercise": self.exercise,
            "reps": self.reps,
            "partial_reps": self.partial_reps,
            "phase": self.phase,
            "angle": round(angle, 1),
            "bottom_reached": self.bottom_reached,
            "flags": list(self.active_flags),
            "feedback": self.feedback_message,
        }
