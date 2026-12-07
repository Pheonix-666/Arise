'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore, resolveProgramById } from '@/store/useStore';
import { EXERCISE_BY_ID } from '@/data/exercises';
import { RecommendedWorkoutCard } from '@/features/training';
import { Swords, Play, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import ShadowBanner from './ShadowBanner';
import SummaryModal from './SummaryModal';

export default function ActiveGate() {
  const router = useRouter();
  const {
    fitnessProfile,
    customPrograms,
    startWorkout,
    advanceProgramDay,
    pendingSummary,
    setPendingSummary,
  } = useStore();

  const activeProgram = resolveProgramById(fitnessProfile.activeProgramId, customPrograms);

  const currentDay = activeProgram
    ? activeProgram.days[fitnessProfile.currentProgramDayIndex % activeProgram.days.length]
    : null;

  const [activeTab, setActiveTab] = useState<'program' | 'recommended'>(
    activeProgram ? 'program' : 'recommended'
  );
  const [showAllEncounters, setShowAllEncounters] = useState(false);

  const handleStartWorkout = (programId?: string, dayName?: string) => {
    startWorkout(programId, dayName);
    router.push('/missions/raid');
  };

  const displayedEncounters = currentDay
    ? showAllEncounters
      ? currentDay.exercises
      : currentDay.exercises.slice(0, 3)
    : [];

  return (
    <div style={{ width: '100%' }}>
      {/* Mode Selector Toggle */}
      <div className="flex rounded-lg p-1 bg-black/60 border border-white/10 mb-4">
        <button
          type="button"
          onClick={() => setActiveTab('program')}
          className={`flex-1 py-2 text-xs font-mono font-bold rounded flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'program'
              ? 'bg-[var(--cyan-primary)] text-black shadow-[0_0_12px_rgba(0,242,255,0.4)]'
              : 'text-gray-400 hover:text-white'
          }`}
          style={{ minHeight: 40 }}
        >
          <Swords size={14} />
          <span>ASSIGNED GATE</span>
          {activeProgram && !currentDay?.isRestDay && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('recommended')}
          className={`flex-1 py-2 text-xs font-mono font-bold rounded flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'recommended'
              ? 'bg-[var(--cyan-primary)] text-black shadow-[0_0_12px_rgba(0,242,255,0.4)]'
              : 'text-gray-400 hover:text-white'
          }`}
          style={{ minHeight: 40 }}
        >
          <Sparkles size={14} />
          <span>AI TACTICAL RAID</span>
        </button>
      </div>

      {/* Program Gate Mode */}
      {activeTab === 'program' && (
        <div className="cyber-panel cyber-panel-corner gate-box" style={{ marginBottom: '16px' }}>
          {activeProgram && currentDay && !currentDay.isRestDay ? (
            <div>
              <div className="gate-box-header">
                <span style={{ color: 'var(--cyan-primary)', fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Swords size={16} /> [ DETECTED GATE: {activeProgram.tier.toUpperCase()}-TIER ]
                </span>
                <span className="threat-tag">
                  THREAT: {activeProgram.difficulty.toUpperCase()}
                </span>
              </div>

              <h2 className="gate-title">{activeProgram.name}</h2>
              <div className="gate-day-subtitle">
                Week {fitnessProfile.currentProgramWeek} • {currentDay.name}
              </div>

              {/* Scheduled Boss Raids */}
              <div className="raids-preview-box">
                <div style={{ color: 'var(--text-muted)', fontWeight: 700, marginBottom: '6px', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>GATE ENCOUNTERS ({currentDay.exercises.length}):</span>
                  {currentDay.exercises.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllEncounters(!showAllEncounters)}
                      className="text-[var(--cyan-primary)] hover:underline flex items-center gap-1"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.7rem' }}
                    >
                      {showAllEncounters ? (
                        <>Show less <ChevronUp size={12} /></>
                      ) : (
                        <>+{currentDay.exercises.length - 3} more <ChevronDown size={12} /></>
                      )}
                    </button>
                  )}
                </div>
                <div className="raids-grid">
                  {displayedEncounters.map((item, idx) => {
                    const ex = EXERCISE_BY_ID[item.exerciseId];
                    return (
                      <div key={idx} className="raid-item">
                        <span style={{ color: '#fff' }}>• {ex?.name || item.exerciseId}</span>
                        <span style={{ color: 'var(--cyan-primary)', fontWeight: 700 }}>
                          {item.sets} × {item.reps}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="gate-footer">
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Progress: </span>
                  <span style={{ color: '#fff', fontWeight: 700 }}>
                    {fitnessProfile.currentProgramDayIndex % activeProgram.daysPerWeek} / {activeProgram.daysPerWeek} Cleared
                  </span>
                </div>

                <button
                  onClick={() => handleStartWorkout(activeProgram.id, currentDay.name)}
                  className="btn-cyber-primary"
                >
                  <Play size={16} />
                  ENTER GATE
                </button>
              </div>
            </div>
          ) : activeProgram && currentDay && currentDay.isRestDay ? (
            <div>
              <div className="gate-box-header">
                <span style={{ color: 'var(--amber-gold)', fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                  [ RECOVERY PROTOCOL ACTIVE ]
                </span>
              </div>

              <h2 className="gate-title">{activeProgram.name}</h2>
              <div className="gate-day-subtitle" style={{ color: 'var(--text-dim)' }}>
                Week {fitnessProfile.currentProgramWeek} • Rest Day
              </div>
              <p className="gate-desc">
                Recovery protocol active. Cellular repair and stat consolidation required before the next gate raid.
              </p>

              <div className="gate-footer" style={{ marginTop: '20px' }}>
                <button
                  onClick={() => advanceProgramDay()}
                  className="btn-cyber-outline"
                >
                  SKIP REST DAY_
                </button>

                <button
                  onClick={() => handleStartWorkout(activeProgram.id, 'Freeform Protocol')}
                  className="btn-cyber-primary"
                >
                  TRAIN ANYWAY
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '30px 20px' }}>
              <h3 style={{ fontSize: '1.2rem', color: '#fff', marginBottom: '8px' }}>
                No Active Training Protocol Assigned
              </h3>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '16px' }}>
                Select a gate protocol from the catalog or switch to AI Tactical Raid above.
              </p>
              <div className="flex gap-2 justify-center flex-wrap">
                <Link
                  href="/missions/protocols"
                  className="btn-cyber-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  BROWSE PROTOCOLS_
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab('recommended')}
                  className="btn-cyber-outline"
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  TRY AI RAID_
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Recommended Gate Mode */}
      {activeTab === 'recommended' && (
        <RecommendedWorkoutCard />
      )}

      {/* Shadow Army Quick Banner */}
      <ShadowBanner />

      {/* Post-Raid Summary Modal */}
      {pendingSummary && (
        <SummaryModal
          data={pendingSummary}
          onClose={() => setPendingSummary(null)}
        />
      )}
    </div>
  );
}
