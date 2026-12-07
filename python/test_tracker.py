"""
Unit Tests for ARISE Bodyweight Rep Counter Engine.
Uses synthetic landmark fixtures to verify biomechanical rules and edge cases.
"""

import unittest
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
    check_body_line,
    is_head_below_elbow,
    is_hip_below_knee,
    is_chin_above_hands,
)
from rep_counter import BodyweightRepCounter


def create_base_landmarks():
    return [Landmark(x=0.5, y=0.5, z=0.0, visibility=0.9) for _ in range(33)]


class TestGeometry(unittest.TestCase):
    def test_calculate_angle_right_angle(self):
        a = Landmark(x=0.0, y=1.0)
        b = Landmark(x=0.0, y=0.0)
        c = Landmark(x=1.0, y=0.0)
        self.assertAlmostEqual(calculate_angle(a, b, c), 90.0, places=1)

    def test_calculate_angle_straight(self):
        a = Landmark(x=0.0, y=0.0)
        b = Landmark(x=0.5, y=0.0)
        c = Landmark(x=1.0, y=0.0)
        self.assertAlmostEqual(calculate_angle(a, b, c), 180.0, places=1)

    def test_is_head_below_elbow(self):
        # In image coords, higher Y is physically lower (closer to ground)
        head_below = Landmark(x=0.5, y=0.60)
        elbow = Landmark(x=0.5, y=0.50)
        head_above = Landmark(x=0.5, y=0.40)

        self.assertTrue(is_head_below_elbow(head_below, elbow))
        self.assertFalse(is_head_below_elbow(head_above, elbow))

    def test_body_line_check(self):
        shoulder = Landmark(x=0.2, y=0.5)
        hip_sag = Landmark(x=0.5, y=0.7)  # Sags down
        hip_straight = Landmark(x=0.5, y=0.5)
        ankle = Landmark(x=0.8, y=0.5)

        is_straight, _, _ = check_body_line(shoulder, hip_straight, ankle)
        self.assertTrue(is_straight)

        is_straight_sag, _, flag = check_body_line(shoulder, hip_sag, ankle)
        self.assertFalse(is_straight_sag)
        self.assertEqual(flag, "likely_hip_sag")


class TestBodyweightRepCounter(unittest.TestCase):
    def test_push_up_valid_rep_head_below_elbow(self):
        counter = BodyweightRepCounter(exercise="push_up")

        # 1. Start at plank / lockout (up, angle ~165)
        lm_up = create_base_landmarks()
        lm_up[NOSE] = Landmark(x=0.2, y=0.35)
        lm_up[LEFT_SHOULDER] = Landmark(x=0.3, y=0.35)
        lm_up[LEFT_ELBOW] = Landmark(x=0.3, y=0.50)
        lm_up[LEFT_WRIST] = Landmark(x=0.3, y=0.65)
        lm_up[LEFT_HIP] = Landmark(x=0.6, y=0.35)
        lm_up[LEFT_ANKLE] = Landmark(x=0.9, y=0.35)

        counter.process_frame(lm_up, timestamp_ms=0)
        self.assertEqual(counter.phase, "up")

        # 2. Descend to full depth: elbow bent <= 90 AND head goes below elbow
        lm_down = create_base_landmarks()
        lm_down[NOSE] = Landmark(x=0.2, y=0.62)       # Head y=0.62 (below elbow y=0.58)
        lm_down[LEFT_SHOULDER] = Landmark(x=0.3, y=0.60)
        lm_down[LEFT_ELBOW] = Landmark(x=0.42, y=0.58) # Elbow y=0.58
        lm_down[LEFT_WRIST] = Landmark(x=0.3, y=0.65)
        lm_down[LEFT_HIP] = Landmark(x=0.6, y=0.60)
        lm_down[LEFT_ANKLE] = Landmark(x=0.9, y=0.60)

        counter.process_frame(lm_down, timestamp_ms=500)
        self.assertEqual(counter.phase, "bottom")
        self.assertTrue(counter.bottom_reached)

        # 3. Return to lockout
        counter.process_frame(lm_up, timestamp_ms=1100)
        self.assertEqual(counter.reps, 1)
        self.assertEqual(counter.partial_reps, 0)

    def test_push_up_rejected_when_head_not_below_elbow(self):
        counter = BodyweightRepCounter(exercise="push_up")

        lm_up = create_base_landmarks()
        lm_up[NOSE] = Landmark(x=0.2, y=0.35)
        lm_up[LEFT_SHOULDER] = Landmark(x=0.3, y=0.35)
        lm_up[LEFT_ELBOW] = Landmark(x=0.3, y=0.50)
        lm_up[LEFT_WRIST] = Landmark(x=0.3, y=0.65)
        lm_up[LEFT_HIP] = Landmark(x=0.6, y=0.35)
        lm_up[LEFT_ANKLE] = Landmark(x=0.9, y=0.35)

        counter.process_frame(lm_up, timestamp_ms=0)

        # Partial depth: elbow bends, but head stays above elbow (y=0.45 < elbow y=0.55)
        lm_partial = create_base_landmarks()
        lm_partial[NOSE] = Landmark(x=0.2, y=0.45)        # Head not below elbow!
        lm_partial[LEFT_SHOULDER] = Landmark(x=0.3, y=0.48)
        lm_partial[LEFT_ELBOW] = Landmark(x=0.42, y=0.55)
        lm_partial[LEFT_WRIST] = Landmark(x=0.3, y=0.65)
        lm_partial[LEFT_HIP] = Landmark(x=0.6, y=0.48)
        lm_partial[LEFT_ANKLE] = Landmark(x=0.9, y=0.48)

        res = counter.process_frame(lm_partial, timestamp_ms=500)
        self.assertIn("head_not_below_elbow", res["flags"])
        self.assertFalse(counter.bottom_reached)

        # Return to top without hitting full depth
        counter.process_frame(lm_up, timestamp_ms=1000)
        self.assertEqual(counter.reps, 0)
        self.assertEqual(counter.partial_reps, 1)

    def test_squat_full_rep(self):
        counter = BodyweightRepCounter(exercise="squat")

        # 1. Standing upright
        lm_stand = create_base_landmarks()
        lm_stand[LEFT_HIP] = Landmark(x=0.5, y=0.4)
        lm_stand[LEFT_KNEE] = Landmark(x=0.5, y=0.65)
        lm_stand[LEFT_ANKLE] = Landmark(x=0.5, y=0.9)

        counter.process_frame(lm_stand, timestamp_ms=0)

        # 2. Deep squat (hip crease below knee)
        lm_squat = create_base_landmarks()
        lm_squat[LEFT_HIP] = Landmark(x=0.45, y=0.68)   # Hip drops below knee
        lm_squat[LEFT_KNEE] = Landmark(x=0.6, y=0.66)
        lm_squat[LEFT_ANKLE] = Landmark(x=0.5, y=0.9)

        counter.process_frame(lm_squat, timestamp_ms=600)
        self.assertEqual(counter.phase, "bottom")

        # 3. Return upright
        counter.process_frame(lm_stand, timestamp_ms=1200)
        self.assertEqual(counter.reps, 1)

    def test_pull_up_full_rep(self):
        counter = BodyweightRepCounter(exercise="pull_up")

        # 1. Dead hang (extended, angle ~170)
        lm_hang = create_base_landmarks()
        lm_hang[NOSE] = Landmark(x=0.5, y=0.45)
        lm_hang[LEFT_WRIST] = Landmark(x=0.5, y=0.2)
        lm_hang[LEFT_ELBOW] = Landmark(x=0.5, y=0.35)
        lm_hang[LEFT_SHOULDER] = Landmark(x=0.5, y=0.5)

        counter.process_frame(lm_hang, timestamp_ms=0)

        # 2. Pull up (chin above wrists: nose y=0.18 <= wrist y=0.20)
        lm_top = create_base_landmarks()
        lm_top[NOSE] = Landmark(x=0.5, y=0.18)
        lm_top[LEFT_WRIST] = Landmark(x=0.5, y=0.22)
        lm_top[LEFT_ELBOW] = Landmark(x=0.6, y=0.28)
        lm_top[LEFT_SHOULDER] = Landmark(x=0.5, y=0.25)

        counter.process_frame(lm_top, timestamp_ms=700)
        self.assertEqual(counter.phase, "bottom")

        # 3. Lower back down to hang
        counter.process_frame(lm_hang, timestamp_ms=1400)
        self.assertEqual(counter.reps, 1)

    def test_dip_full_rep(self):
        counter = BodyweightRepCounter(exercise="dip")

        # 1. Top support lockout (arms straight, angle ~165)
        lm_top = create_base_landmarks()
        lm_top[LEFT_SHOULDER] = Landmark(x=0.5, y=0.35)
        lm_top[LEFT_ELBOW] = Landmark(x=0.5, y=0.55)
        lm_top[LEFT_WRIST] = Landmark(x=0.5, y=0.75)

        counter.process_frame(lm_top, timestamp_ms=0)

        # 2. Dip down (shoulder drops level with/below elbow, angle ~85)
        lm_down = create_base_landmarks()
        lm_down[LEFT_SHOULDER] = Landmark(x=0.5, y=0.57) # Shoulder y=0.57 >= elbow y=0.55
        lm_down[LEFT_ELBOW] = Landmark(x=0.62, y=0.55)
        lm_down[LEFT_WRIST] = Landmark(x=0.5, y=0.75)

        counter.process_frame(lm_down, timestamp_ms=600)
        self.assertEqual(counter.phase, "bottom")

        # 3. Press back up to lockout
        counter.process_frame(lm_top, timestamp_ms=1200)
        self.assertEqual(counter.reps, 1)

    def test_sit_up_full_rep(self):
        counter = BodyweightRepCounter(exercise="sit_up")

        # 1. Lying flat on ground (extended, angle ~130)
        lm_down = create_base_landmarks()
        lm_down[LEFT_SHOULDER] = Landmark(x=0.2, y=0.8)
        lm_down[LEFT_HIP] = Landmark(x=0.5, y=0.8)
        lm_down[LEFT_KNEE] = Landmark(x=0.7, y=0.7)

        counter.process_frame(lm_down, timestamp_ms=0)

        # 2. Sit up (torso angle <= 70)
        lm_up = create_base_landmarks()
        lm_up[LEFT_SHOULDER] = Landmark(x=0.55, y=0.5)
        lm_up[LEFT_HIP] = Landmark(x=0.5, y=0.8)
        lm_up[LEFT_KNEE] = Landmark(x=0.7, y=0.7)

        counter.process_frame(lm_up, timestamp_ms=600)
        self.assertEqual(counter.phase, "bottom")

        # 3. Lower back down
        counter.process_frame(lm_down, timestamp_ms=1300)
        self.assertEqual(counter.reps, 1)


if __name__ == "__main__":
    unittest.main()
