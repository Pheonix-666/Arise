"""
ARISE - Bodyweight Biomechanics Geometry
Pure mathematical functions for angle calculation, body line straightness, and depth validation.
"""

import math
from typing import NamedTuple, List, Optional, Tuple


class Landmark(NamedTuple):
    x: float
    y: float
    z: float = 0.0
    visibility: float = 1.0


# MediaPipe Pose Landmark Indices
NOSE = 0
LEFT_SHOULDER = 11
RIGHT_SHOULDER = 12
LEFT_ELBOW = 13
RIGHT_ELBOW = 14
LEFT_WRIST = 15
RIGHT_WRIST = 16
LEFT_HIP = 23
RIGHT_HIP = 24
LEFT_KNEE = 25
RIGHT_KNEE = 26
LEFT_ANKLE = 27
RIGHT_ANKLE = 28


def calculate_angle(a: Landmark, b: Landmark, c: Landmark) -> float:
    """
    Computes 2D angle in degrees at vertex b formed by points a-b-c.
    Returns value in range [0, 180].
    """
    radians = math.atan2(c.y - b.y, c.x - b.x) - math.atan2(a.y - b.y, a.x - b.x)
    angle = abs(radians * 180.0 / math.pi)
    if angle > 180.0:
        angle = 360.0 - angle
    return angle


def select_best_side(landmarks: List[Landmark]) -> str:
    """Selects side ('left' or 'right') with higher total visibility."""
    left_vis = (
        landmarks[LEFT_SHOULDER].visibility
        + landmarks[LEFT_ELBOW].visibility
        + landmarks[LEFT_HIP].visibility
    )
    right_vis = (
        landmarks[RIGHT_SHOULDER].visibility
        + landmarks[RIGHT_ELBOW].visibility
        + landmarks[RIGHT_HIP].visibility
    )
    return "left" if left_vis >= right_vis else "right"


def check_body_line(
    shoulder: Landmark, hip: Landmark, ankle: Landmark
) -> Tuple[bool, float, str]:
    """
    Validates plank/body alignment line (shoulder -> hip -> ankle).
    Returns (is_in_line, angle, flag_name).
    """
    angle = calculate_angle(shoulder, hip, ankle)
    if angle < 155.0:
        return False, angle, "likely_hip_sag"
    if angle > 195.0:
        return False, angle, "likely_hip_pike"
    return True, angle, "aligned"


def is_head_below_elbow(head: Landmark, elbow: Landmark, tolerance: float = 0.02) -> bool:
    """
    In camera coordinates (Y = 0 top, Y = 1 bottom), a lower physical position has greater Y.
    Head is below elbow when head.y >= elbow.y - tolerance.
    """
    return head.y >= (elbow.y - tolerance)


def is_hip_below_knee(hip: Landmark, knee: Landmark, tolerance: float = 0.02) -> bool:
    """In camera coordinates, hip crease is below knee when hip.y >= knee.y - tolerance."""
    return hip.y >= (knee.y - tolerance)


def is_chin_above_hands(chin: Landmark, hands: Landmark, tolerance: float = 0.02) -> bool:
    """In camera coordinates, chin is physically above hands when chin.y <= hands.y + tolerance."""
    return chin.y <= (hands.y + tolerance)


def smooth_landmarks(
    prev: List[Landmark], current: List[Landmark], alpha: float = 0.45
) -> List[Landmark]:
    """Applies exponential moving average smoothing across landmark frames."""
    if not prev or len(prev) != len(current):
        return current
    smoothed = []
    for p, c in zip(prev, current):
        smoothed.append(
            Landmark(
                x=alpha * c.x + (1.0 - alpha) * p.x,
                y=alpha * c.y + (1.0 - alpha) * p.y,
                z=alpha * c.z + (1.0 - alpha) * p.z,
                visibility=c.visibility,
            )
        )
    return smoothed


SKELETON_CONNECTIONS = [
    (LEFT_SHOULDER, RIGHT_SHOULDER),
    (LEFT_SHOULDER, LEFT_ELBOW),
    (LEFT_ELBOW, LEFT_WRIST),
    (RIGHT_SHOULDER, RIGHT_ELBOW),
    (RIGHT_ELBOW, RIGHT_WRIST),
    (LEFT_SHOULDER, LEFT_HIP),
    (RIGHT_SHOULDER, RIGHT_HIP),
    (LEFT_HIP, RIGHT_HIP),
    (LEFT_HIP, LEFT_KNEE),
    (LEFT_KNEE, LEFT_ANKLE),
    (RIGHT_HIP, RIGHT_KNEE),
    (RIGHT_KNEE, RIGHT_ANKLE),
]
