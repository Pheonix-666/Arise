'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { DisciplineId, Drill } from '../domain/types';
import { DRILLS } from '../domain/catalog';
import { MartialDisclaimer } from './MartialDisclaimer';
import { DisciplineSelector } from './DisciplineSelector';
import { DrillCard } from './DrillCard';
import { GuidedDrillModal } from './GuidedDrillModal';
import { Swords, Award } from 'lucide-react';

export const MartialView: React.FC = () => {
  const router = useRouter();
  const martialLevels = useStore((s) => s.martial.martialLevels);
  const martialSessions = useStore((s) => s.martial.martialSessions);
  const selectedDiscipline = useStore((s) => s.martial.selectedDiscipline);
  const setSelectedDiscipline = useStore((s) => s.martial.setSelectedDiscipline);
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

  const handleEngageDrill = (drill: Drill) => {
    if (drill.type === 'camera') {
      // Directs to camera optical tracking
      router.push(`/missions/camera?exerciseId=push_up&martialDrill=${drill.id}`);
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

    setToastMessage(`Logged drill session! +${res.effectiveXp} XP earned.`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="w-full max-w-lg mx-auto pb-24 px-4 pt-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-cyan-400 font-bold flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5" />
            Combat Arts Protocol
          </div>
          <h2 className="text-xl font-black text-slate-100 tracking-wide uppercase mt-0.5">
            Martial Training
          </h2>
        </div>
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700/80 font-mono text-xs text-amber-300">
          <Award className="w-3.5 h-3.5" />
          {martialSessions.length} Drills
        </div>
      </div>

      <MartialDisclaimer />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="mb-4 p-3 rounded-xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-200 text-xs font-semibold animate-fade-in text-center">
          {toastMessage}
        </div>
      )}

      {/* Discipline Selector */}
      <DisciplineSelector
        selected={selectedDiscipline}
        onSelect={setSelectedDiscipline}
        levels={martialLevels}
        sessionCounts={sessionCounts}
      />

      {/* Drill List */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
          Available Drills (Level {currentLevel})
        </div>
        {drills.map((drill) => (
          <DrillCard
            key={drill.id}
            drill={drill}
            userLevel={currentLevel}
            onEngage={handleEngageDrill}
          />
        ))}
      </div>

      {/* Guided Drill Modal */}
      <GuidedDrillModal
        drill={activeGuidedDrill}
        onClose={() => setActiveGuidedDrill(null)}
        onComplete={handleCompleteGuided}
      />
    </div>
  );
};
