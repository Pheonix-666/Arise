# 📷 ARISE Bodyweight Optical Vision Tracker (Python)

A real-time, on-device bodyweight calisthenics camera tracking engine powered by **MediaPipe Tasks Vision** and **OpenCV**, designed exclusively for pure bodyweight movements (no gym weights or machines).

---

## ⚡ Biomechanical Tracking Rules

### 1. 🤸‍♂️ Push-Ups (`push_up`)
- **Body Alignment (Plank Line)**: Validates straight spine line between Shoulder, Hip, and Ankle ($155^\circ - 195^\circ$). Flags `likely_hip_sag` if core dips or `likely_hip_pike` if hips are elevated.
- **Head Below Elbow Depth**: Real-time vertical depth tracking. In image coordinates, the head/nose must descend level with or below the elbow ($y_{\text{head}} \ge y_{\text{elbow}} - 0.02$) along with elbow flexion $\le 90^\circ$. If arms bend but head stays elevated, the rep is rejected as a partial.
- **Lockout**: Return to full arm extension $\ge 160^\circ$.

### 2. 🦵 Squats (`squat`)
- **Depth**: Hip crease must descend level with or below the knee joint ($y_{\text{hip}} \ge y_{\text{knee}} - 0.02$, knee angle $\le 100^\circ$).
- **Lockout**: Full standing upright extension $\ge 160^\circ$.

### 3. 🧗‍♂️ Pull-Ups (`pull_up`)
- **Chin Over Bar**: Chin/nose rises above wrist/hand grip level ($y_{\text{chin}} \le y_{\text{wrist}} + 0.02$, elbow angle $\le 75^\circ$).
- **Dead Hang**: Full arm extension $\ge 150^\circ$.

### 4. ⚡ Dips (`dip`)
- **Depth**: Shoulder drops to or below elbow height ($y_{\text{shoulder}} \ge y_{\text{elbow}} - 0.02$, elbow angle $\le 90^\circ$).
- **Lockout**: Full triceps lockout $\ge 155^\circ$.

### 5. 🧘 Sit-Ups (`sit_up`)
- **Contraction**: Torso flexion reaches $\le 70^\circ$.
- **Extension**: Return to floor $\ge 110^\circ$.

---

## 🚀 Quickstart

### 1. Install Dependencies
```bash
pip install -r python/requirements.txt
```

### 2. Run Live Webcam Tracker
```bash
# Push-up tracker (default)
python python/bodyweight_tracker.py --exercise push_up

# Squat tracker
python python/bodyweight_tracker.py --exercise squat

# Pull-up tracker
python python/bodyweight_tracker.py --exercise pull_up

# Dips tracker
python python/bodyweight_tracker.py --exercise dip
```

### 3. Key Controls
- **`q` or `ESC`**: Finish workout and print summary report.
- **`r`**: Reset rep counter to zero.

### 4. Run Automated Test Suite
```bash
python python/test_tracker.py
```
