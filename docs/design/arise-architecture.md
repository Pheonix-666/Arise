# ARISE System Architecture Design

> Evaluated with the `system-design` reasoning framework (`requirements-scoping`, `back-of-the-envelope`, `data-storage`, `consistency-coordination`, `resilience-failure`, `service-decomposition`).

---

## 1. Scope & Non-Functional Requirements

* **Functional Core:**
  1. Personalized Workout & Custom Routine Planner (`/missions`, `/missions/raid`, `/missions/protocols`)
  2. On-Device Optical Pose Tracking for bodyweight & martial movements (`/missions/camera`, `python/`)
  3. Martial Arts Skill Progression & Weekly Planner (`/martial`)
  4. To-Do, Habits, Monthly Calendar Planner & Integrated Training Links (`/daily`)
  5. Multi-Category Social Arena Challenges, Friendly Bets & Ranked Leaderboards (`/arena`)
* **Non-Functional Targets:**
  * **Zero server latency for core logging:** Local-first PWA (`localStorage` + Zustand) works 100% offline.
  * **On-device biometric privacy:** Zero raw camera video frames leave the client (`MediaPipe Tasks Vision` WASM runs locally).
  * **Progression integrity:** Single progression pipeline (`awardProgress()` in `src/engine/progress.ts`) + plausibility/cadence gates on client and Postgres triggers.
* **Out of Scope (Current Phase):** Live multi-party WebRTC video streaming, server-side pose inference.

---

## 2. Back-of-the-Envelope Scale Baseline

Assuming **100K MAU / 30K DAU** (early growth target):
* **Camera Pose Inference:** 100% client-side (~15 FPS = 0 server compute QPS).
* **Workout / Quest Writes:** Avg ~4 sessions/tasks per DAU/day $\approx 120\text{K}$ state mutations/day $\rightarrow$ ~`1.4 avg QPS`, ~`4–6 peak QPS` if synced.
* **Ranked Leaderboard Reads:** With `idx_challenge_entries_leaderboard` (`challenge_id, reps DESC, duration_seconds ASC`), indexed reads stay sub-10ms on a single Postgres instance until write QPS exceeds ~`1k+` on a hot global challenge.

---

## 3. Layered Module Architecture

```
src/app/ (Next.js App Router — thin route shells)
  ├── src/sections/ (Legacy views: home, daily, missions, profile, monarch)
  └── src/features/ (Vertical Feature Slices: domain -> state -> data -> ui)
        ├── contracts.ts  (UI-free exports ONLY: types, selectors, slices, ports)
        └── index.ts      (UI components & hooks ONLY)
              │
              ▼
src/store/ (Decomposed Root Store)
  ├── useStore.ts     (Composition root + persist deep-merge & partialize)
  ├── coreDomain.ts   (Pure helpers: resolveProgramById, calculateStreaks, shadow gen)
  ├── migrations.ts   (Versioned schema migrations v1..v10)
  ├── questSlice.ts   (Quests, planner dates, integrated task links)
  └── fitnessSlice.ts (Sessions, PRs, customPrograms, workout state)
              │
              ▼
src/engine/progress.ts (Single source of truth for XP, Level, Rank & Verification 1.0x/0.6x)
```

---

## 4. Key Architectural Decisions & Trade-Offs

| Decision | Solves | Worsens | Change it when… |
| :--- | :--- | :--- | :--- |
| **Feature-sliced `contracts.ts` vs `index.ts` boundary** | Prevents UI-to-store import cycles and isolates pure domain tests from React/DOM | Small boilerplate to re-export symbols in `contracts.ts` | Never remove; promote to workspace monorepo packages if team > 5 devs |
| **Decomposed `useStore` (`coreDomain` + `questSlice` + `fitnessSlice` + `migrations`) with custom `merge`** | Eliminates 1,131-line God Store and prevents shallow JSON rehydration from wiping nested slice actions (`social`, `martial`, `camera`) | Slightly more files in `src/store/` | Split into separate Zustand stores or IndexedDB when persisted state exceeds ~2–3 MB per user |
| **Client-side MediaPipe + Postgres `trg_validate_challenge_entry` cadence trigger** | Zero video bandwidth/privacy risk while blocking impossible rep rates (`> 3.0 reps/s`) server-side | Determined attackers with raw API tokens could spoof landmark payloads without signed video proofs | Add challenge proof hashing / short signed clip verification when cash prizes or pro leagues launch |
| **Persistent `localAdapters` (`localStorage`) behind `ChallengeRepository` port with Supabase fallback** | Offline Arena demos, challenges, and entries survive page reloads seamlessly | Offline edits aren't auto-reconciled against remote DB on reconnect | Add an IndexedDB outbox queue with idempotency keys when online/offline conflict resolution is needed |

---

## 5. Weakest Point (What Breaks First)

* **Global Challenge Sync & Offline Conflict Resolution:** Currently, `localAdapters` persists offline challenges/entries locally, and `supabaseAdapters` falls back per-call to local storage when offline, **without a persistent offline write-outbox**. As multi-device usage grows, actions performed offline won't automatically replay to Supabase upon reconnection; the immediate next move when scaling online multiplayer is adding an idempotent mutation queue (`client_mutation_id`) synced on `window.online`.
