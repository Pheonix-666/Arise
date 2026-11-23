# ARISE Hunter System — TODO & Verification Notes

This document lists assumptions made during rapid implementation, stubbed or deferred items, and unverified camera/biomechanical thresholds requiring field validation.

---

## 1. Biomechanical & Optical Tracking Thresholds (Field Tuning Needed)
- **Push-Up Elbow Angles (`90° down / 160° up`)**:
  - *Current rule*: Down phase requires elbow angle $\le 90^\circ$, return to lockout $\ge 160^\circ$.
  - *Risk*: Angles measured in 2D perspective depend on camera distance and rotation. If phone is at a 45° angle rather than strict lateral 90°, true flexion angle is foreshortened.
  - *Action*: In field testing with hunters, calibrate tolerance window to $\pm 10^\circ$ and test with varied floor surfaces.
- **Squat Knee Angles (`100° down / 160° up`)**:
  - *Current rule*: Bottom depth checked at knee angle $\le 100^\circ$ with hip-knee-ankle vector.
  - *Risk*: Hunters wearing loose or dark clothing against dark backgrounds may experience noisy ankle detection.
- **Sit-Up Torso Angles (`70° top / 110° bottom`)**:
  - *Current rule*: Contraction top $\le 70^\circ$, return down $\ge 110^\circ$.
  - *Risk*: Side profile view required; phone placed head-on will not compute lateral hip-torso angles.
- **Martial Boxing Punches & Taekwondo Kicks**:
  - *Punch cadence*: Uses elbow extension $\ge 140^\circ$ followed by flexion $< 100^\circ$ with 250ms cadence limit.
  - *Kick elevation*: Uses ankle $Y \le \text{hip } Y + 0.15$ with knee extension $\ge 120^\circ$. Requires testing under fast camera panning.

---

## 2. Assumptions Made During Rapid Mode
1. **Camera Feed Local Execution**:
   - MediaPipe Tasks Vision WASM runs strictly client-side (`runningMode: 'VIDEO'`). No video frames or images are transmitted to external servers.
2. **Dual-Mode Backend (Supabase + Local Fallback)**:
   - When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are not provided in `.env.local`, the app seamlessly operates 100% offline using `localAdapters` and `localStorage`.
3. **Competitive Entry Cadence Gate**:
   - Both client validator and Supabase SQL trigger enforce a physical limit of $\le 3.0\text{ reps/sec}$.
   - Non-camera (manual) challenge submissions or entries with tracking confidence $< 0.50$ are recorded as `unranked` so only optical verified entries populate the ranked leaderboard.
4. **XP Multiplication & Progression Invariance**:
   - Camera verified sets award $1.0\times$ XP multiplier.
   - Manual logged sets award $0.6\times$ XP multiplier.
   - All progression flows strictly through `src/engine/progress.ts awardProgress()`.

---

## 3. Deferred / Future Work
- [ ] Add sound effect audio toggle setting persistence across full reload.
- [ ] Implement WebRTC real-time 1v1 live dual-stream video for Arena battles.
- [ ] Add custom audio upload voice packs (e.g. Sung Jin-Woo anime voice cues for "ARISE").
- [ ] Automatic camera auto-framing using digital pan-and-zoom if user steps too close.
