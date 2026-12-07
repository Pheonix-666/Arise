'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { DisciplineId, Drill } from '../domain/types';
import { DRILLS } from '../domain/catalog';
import { evaluateMartialAchievements } from '../domain/progression';
import { MartialDisclaimer } from './MartialDisclaimer';
import { DisciplineSelector } from './DisciplineSelector';
import { DrillCard } from './DrillCard';
import { GuidedDrillModal } from './GuidedDrillModal';
import { Swords, Award, Calendar, Trophy } from 'lucide-react';
import './martial.css';

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const MartialView: React.FC = () => {
  const router = useRouter();
  const martialLevels = useStore((s) => s.martial.martialLevels);
  const martialSessions = useStore((s) => s.martial.martialSessions);
  const selectedDiscipline = useStore((s) => s.martial.selectedDiscipline);
  const weeklySchedule = useStore((s) => s.martial.weeklySchedule || ['Mon', 'Wed', 'Fri']);
  const setSelectedDiscipline = useStore((s) => s.martial.setSelectedDiscipline);
  const setWeeklySchedule = useStore((s) => s.martial.setWeeklySchedule);
  const recordMartialSession = useStore((s) => s.martial.recordMartialSession);

  const [activeGuidedDrill, setActiveGuidedDrill] = useState<Drill | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const sessionCounts: Record<DisciplineId, number> = {
    boxing: martialSessions.filter((s) => s.disciplineId === 'boxing').length,
    karate: martialSessions.filter((s) => s.disciplineId === 'karate').length,
    jujutsu: martialSessions.filter((s) => s.disciplineId === 'jujutsu').length,
    taekwondo: martialSessions.filter((s) => s.disciplineId === 'taekwondo').length,
  };

  const currentLevel = martialLevels[selectedDiscipline] || 1;
  const drills = DRILLS.filter((d) => d.disciplineId === selectedDiscipline);
  const unlockedBadges = evaluateMartialAchievements(martialSessions, martialLevels);

  const weekAgoMs = Date.now() - 7 * 86400000;
  const sessionsThisWeek = martialSessions.filter((s) => s.completedAt >= weekAgoMs).length;
  const weeklyTarget = Math.max(1, weeklySchedule.length);

  const toggleScheduleDay = (day: string) => {
    const exists = weeklySchedule.includes(day);
    const next = exists
      ? weeklySchedule.filter((d) => d !== day)
      : [...weeklySchedule, day];
    setWeeklySchedule(next);
  };

  const handleEngageDrill = (drill: Drill) => {
    if (drill.type === 'camera') {
      router.push(`/missions/camera?martialDrill=${drill.id}`);
    } else {
      setActiveGuidedDrill(drill);
    }
  };

  const handleCompleteGuided = (
    roundsCompleted: number,
    repsCompleted: number,
    durationSeconds: number
  ) => {
    if (!activeGuidedDrill) return;

    const res = recordMartialSession(
      {
        drillId: activeGuidedDrill.id,
        disciplineId: activeGuidedDrill.disciplineId,
        roundsCompleted,
        repsCompleted,
        durationSeconds,
        verification: 'manual',
        xpEarned: activeGuidedDrill.baseXp,
      },
      activeGuidedDrill.primaryStat
    );

    setToastMessage(`Logged drill session (+${res.effectiveXp} XP earned).`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="ma-container">
      <div className="ma-header">
        <div>
          <div className="ma-eyebrow">
            <Swords size={14} />
            <span>Combat Arts Protocol</span>
          </div>
          <h2 className="ma-title">Martial Training</h2>
        </div>
        <div className="ma-count-pill">
          <Award size={14} />
          <span>{martialSessions.length} Drills</span>
        </div>
      </div>

      <MartialDisclaimer />

      {toastMessage && <div className="ma-toast">{toastMessage}</div>}

      {/* Training Schedule Planner & Mastery Badges */}
      <div className="ma-panel">
        <div className="ma-panel-head">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={14} style={{ color: 'var(--cyan-primary)' }} />
            Weekly Practice Planner
          </span>
          <span className="ma-panel-meta">
            {sessionsThisWeek}/{weeklyTarget} sessions this week
          </span>
        </div>

        <div className="ma-days-row">
          {DAYS_OF_WEEK.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => toggleScheduleDay(day)}
              className={`ma-day-btn ${weeklySchedule.includes(day) ? 'is-active' : ''}`}
            >
              {day}
            </button>
          ))}
        </div>

        {unlockedBadges.length > 0 && (
          <div className="ma-badges-row">
            {unlockedBadges.map((b) => (
              <span key={b.id} className="ma-badge-chip" title={b.description}>
                <Trophy size={12} />
                <span>{b.title}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <DisciplineSelector
        selected={selectedDiscipline}
        onSelect={setSelectedDiscipline}
        levels={martialLevels}
        sessionCounts={sessionCounts}
      />

      <div className="ma-section-label">
        Available Drills (Level {currentLevel})
      </div>
      {drills.map((drill) => (
        <DrillCard
          key={drill.id}
          drill={drill}
          userLevel={currentLevel}
          completedCount={martialSessions.filter((s) => s.drillId === drill.id).length}
          onEngage={handleEngageDrill}
        />
      ))}

      <GuidedDrillModal
        drill={activeGuidedDrill}
        onClose={() => setActiveGuidedDrill(null)}
        onComplete={handleCompleteGuided}
      />
    </div>
  );
};
