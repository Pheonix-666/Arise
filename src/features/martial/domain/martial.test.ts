import { describe, it, expect } from 'vitest';
import { DISCIPLINES, DRILLS } from './catalog';
import {
  calculateDisciplineLevel,
  canAccessDrill,
  calculateDrillRewards,
  evaluateMartialAchievements,
} from './progression';
import { createBoxingPunchCounter, createTaekwondoKickCounter } from './cameraDrillCounter';
import { Landmark, POSE_LANDMARKS } from '@/features/camera/contracts';

describe('Martial Arts Domain Catalog', () => {
  it('contains all 4 disciplines', () => {
    expect(Object.keys(DISCIPLINES)).toEqual(['boxing', 'karate', 'jujutsu', 'taekwondo']);
  });

  it('contains drills for all 5 levels per discipline', () => {
    ['boxing', 'karate', 'jujutsu', 'taekwondo'].forEach((d) => {
      const disciplineDrills = DRILLS.filter((drill) => drill.disciplineId === d);
      expect(disciplineDrills.length).toBeGreaterThanOrEqual(5);
      const levels = disciplineDrills.map((drill) => drill.level);
      expect(levels).toContain(1);
      expect(levels).toContain(5);
    });
  });
});

describe('Martial Arts Progression Logic', () => {
  it('calculates discipline level based on 3 sessions per level, capped at 5', () => {
    expect(calculateDisciplineLevel(0)).toBe(1);
    expect(calculateDisciplineLevel(2)).toBe(1);
    expect(calculateDisciplineLevel(3)).toBe(2);
    expect(calculateDisciplineLevel(6)).toBe(3);
    expect(calculateDisciplineLevel(12)).toBe(5);
    expect(calculateDisciplineLevel(50)).toBe(5);
  });

  it('determines drill access correctly based on level', () => {
    const l1Drill = DRILLS.find((d) => d.level === 1)!;
    const l3Drill = DRILLS.find((d) => d.level === 3)!;

    expect(canAccessDrill(l1Drill, 1)).toBe(true);
    expect(canAccessDrill(l3Drill, 2)).toBe(false);
    expect(canAccessDrill(l3Drill, 3)).toBe(true);
  });

  it('calculates rewards with correct verification multipliers', () => {
    const drill = DRILLS[0];
    const cameraRewards = calculateDrillRewards(drill, drill.rounds, 'camera');
    const manualRewards = calculateDrillRewards(drill, drill.rounds, 'manual');

    expect(cameraRewards.totalXp).toBe(drill.baseXp);
    expect(manualRewards.totalXp).toBe(Math.round(drill.baseXp * 0.6));
  });

  it('unlocks achievements based on session history', () => {
    const achievements = evaluateMartialAchievements(
      [
        { id: '1', drillId: 'b1', disciplineId: 'boxing', completedAt: 1, roundsCompleted: 3, repsCompleted: 30, durationSeconds: 60, verification: 'camera', xpEarned: 80 },
        { id: '2', drillId: 'b2', disciplineId: 'boxing', completedAt: 2, roundsCompleted: 3, repsCompleted: 30, durationSeconds: 60, verification: 'camera', xpEarned: 80 },
        { id: '3', drillId: 'b3', disciplineId: 'boxing', completedAt: 3, roundsCompleted: 3, repsCompleted: 30, durationSeconds: 60, verification: 'camera', xpEarned: 80 },
        { id: '4', drillId: 'k1', disciplineId: 'karate', completedAt: 4, roundsCompleted: 3, repsCompleted: 30, durationSeconds: 60, verification: 'manual', xpEarned: 50 },
        { id: '5', drillId: 'j1', disciplineId: 'jujutsu', completedAt: 5, roundsCompleted: 3, repsCompleted: 30, durationSeconds: 60, verification: 'manual', xpEarned: 50 },
        { id: '6', drillId: 't1', disciplineId: 'taekwondo', completedAt: 6, roundsCompleted: 3, repsCompleted: 30, durationSeconds: 60, verification: 'camera', xpEarned: 80 },
      ],
      { boxing: 2, karate: 1, jujutsu: 1, taekwondo: 2 }
    );

    const ids = achievements.map((a) => a.id);
    expect(ids).toContain('iron_fist');
    expect(ids).toContain('wind_walker');
    expect(ids).toContain('grandmaster');
  });
});

describe('Camera Martial Strike Counters', () => {
  it('counts punch cycle (extension past 140 deg, then retraction below 100 deg)', () => {
    const counter = createBoxingPunchCounter();
    const lms: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));

    // Extended punch: shoulder (0.3, 0.3), elbow (0.5, 0.3), wrist (0.7, 0.3) -> 180 deg
    lms[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.3, y: 0.3, visibility: 0.9 };
    lms[POSE_LANDMARKS.LEFT_ELBOW] = { x: 0.5, y: 0.3, visibility: 0.9 };
    lms[POSE_LANDMARKS.LEFT_WRIST] = { x: 0.7, y: 0.3, visibility: 0.9 };

    counter.processFrame(lms, 0);

    // Retracted arm: elbow 90 deg: shoulder (0.3, 0.3), elbow (0.5, 0.3), wrist (0.5, 0.1)
    lms[POSE_LANDMARKS.LEFT_WRIST] = { x: 0.5, y: 0.1, visibility: 0.9 };
    const res = counter.processFrame(lms, 300);

    expect(res.strikes).toBe(1);
  });
});
