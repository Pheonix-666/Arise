# 🌑 ARISE (일어나라) // Solo Leveling Hunter System

> A cutting-edge, gamified mobile web application built with **Next.js 15 (App Router)** and **TypeScript**, replicating the Solo Leveling Hunter System interface for fitness conditioning, gate clearing, daily quests, arena trials, and shadow army extraction.

---

## 🏗️ Project Architecture & Structure

```
LevelUp/
├── public/                 # Static assets, PWA manifest.json, and MediaPipe models
│   ├── mediapipe/          # On-device pose_landmarker_lite.task
│   └── manifest.json       # Mobile PWA web app manifest
├── python/                 # Dedicated Python Bodyweight Vision Tracker
│   ├── bodyweight_tracker.py # Real-time OpenCV + MediaPipe tracking & HUD
│   ├── geometry.py         # Biomechanical angles, smoothing, & line alignment
│   ├── rep_counter.py      # State machine with head-below-elbow depth gating
│   └── test_tracker.py     # 10/10 automated synthetic landmark unit tests
├── src/
│   ├── app/                # Next.js 15 App Router pages & layouts
│   │   ├── page.tsx        # / (Command Hub Dashboard)
│   │   ├── missions/       # /missions (Gates, Raids, Codex, Insights, Camera)
│   │   ├── daily/          # /daily (Daily Quests & Penalty Zone)
│   │   ├── arena/          # /arena (PvP Challenges, Friends, & Rankings)
│   │   ├── martial/        # /martial (Combat Arts & Cadence Drills)
│   │   ├── monarch/        # /monarch (Shadow Throne Room & Extraction)
│   │   └── profile/        # /profile (Status Window, Attributes, & Showcase)
│   ├── features/           # Modular Domain/Data/State/UI Features
│   │   ├── arena/          # PvP challenges, leaderboard modals, contracts & index
│   │   ├── camera/         # Optical camera tracking (WASM MediaPipe + Skeleton)
│   │   ├── martial/        # Martial arts disciplines, drills, & cadence
│   │   ├── showcase/       # Hunter achievement card generation & gallery
│   │   ├── social/         # Social contracts, Supabase/local adapters & sync
│   │   └── training/       # Exercise recommender, insights, heatmap & history
│   ├── sections/           # Dedicated Page-Level Section Views
│   ├── shared/ui/          # Reusable shared UI primitives (BottomSheet, Toast)
│   ├── engine/             # XP calculation & progression authority (awardProgress)
│   ├── store/              # Root Zustand store with persistent v3 migration
│   ├── types/              # Core Hunter System domain types
│   └── utils/              # Sound synthesis, quest logic, and XP engine
└── supabase/               # Supabase migrations & relational schema
```

---

## ⚡ Core Protocols & Features

### 1. 🏋️‍♂️ Protocol: Fitness & Gate Raids (`/missions`)
- **Hunter Attributes**: Live tracking of **STR**, **VIT**, **AGI**, and **SENSE** attributes with real-time level progress bars starting from clean baselines.
- **Detected Gates & AI Tactical Raids**: Choose between scheduled program days or algorithmic recommendations.
- **Combat Workout Console**: Live set logger, ghost PR indicators, rest timer countdown, and combo multipliers.
- **Optical Rep Counter (`/missions/camera`)**: Real-time on-device bodyweight movement tracking with head-below-elbow depth validation.

### 2. 📜 Protocol: Daily Quests (`/daily`)
- **Penalty Zone Warning System**: Daily mission interface modeled directly after the Solo Leveling System.
- **Objective Management**: Daily and one-time tasks across Body, Mind, Work, and Custom categories with daily streak multipliers.

### 3. ⚔️ Protocol: Arena & Social Trials (`/arena`)
- **Hunter Challenges**: Issue timed or repetition trials for push-ups, squats, and sit-ups.
- **Guild Allies & Network**: Add hunters by codename and compete on verified optical leaderboards.

### 4. 🥋 Protocol: Combat Arts (`/martial`)
- **Conditioning & Cadence**: Boxing, Karate, Jujutsu, and Taekwondo drills with audio cadence assistants.

### 5. 👑 Protocol: Shadow Monarch (`/monarch`)
- **Shadow Army Roster**: Extracted from gate raid PR breaches, limit breaks, and hunter level ascensions.
- **Interactive "ARISE" Extraction Ritual**: Channel mana into the void with synthesized sub-bass resonance.

---

## 📱 Mobile-First Architecture & Design

- **Ergonomic Bottom Navigation**: 5 high-value touch targets (`HOME`, `GATES`, `QUESTS`, `ARENA`, `STATUS`).
- **Cyber HUD Status Bar**: Level progress, rank badge, codename, and audio toggle. Auto-hides during active raids and camera sessions.
- **Futuristic Audio Engine**: Web Audio API procedural synthesizer for acoustic clicks, fanfares, and Arise resonance.
- **Dual Offline / Cloud Backend**: Operates 100% offline via localStorage adapters or syncs in real-time when Supabase is configured.

---

## 🚀 Getting Started

```bash
# Clone the repository
git clone https://github.com/Pheonix-666/Arise.git
cd Arise

# Install web dependencies
npm install

# Run the development server
npm run dev

# Run full test suite (94 tests)
npm test

# Build production bundle (17 static routes)
npm run build
```

### 📷 Dedicated Python Bodyweight Tracker

```bash
# Install vision dependencies
pip install -r python/requirements.txt

# Run push-up tracker with live webcam and HUD
python python/bodyweight_tracker.py --exercise push_up

# Run automated Python tests
python python/test_tracker.py
```
