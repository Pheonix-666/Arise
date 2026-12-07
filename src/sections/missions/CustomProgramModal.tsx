'use client';

import React, { useState } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { EXERCISES } from '@/data/exercises';
import { Program, ProgramExercise, ProgramTier, Stat } from '@/types';
import { Plus, Trash2 } from 'lucide-react';

interface CustomProgramModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (program: Omit<Program, 'id' | 'isCustom'>) => void;
}

export default function CustomProgramModal({ isOpen, onClose, onSave }: CustomProgramModalProps) {
  const [name, setName] = useState('');
  const [tier, setTier] = useState<ProgramTier>('Dungeon');
  const [daysPerWeek, setDaysPerWeek] = useState(3);
  const [filterMode, setFilterMode] = useState<'all' | 'bodyweight' | 'gym'>('all');
  const [selectedId, setSelectedId] = useState(EXERCISES[0]?.id || 'push_up');
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState('10');
  const [planned, setPlanned] = useState<ProgramExercise[]>([]);

  const visibleExercises = EXERCISES.filter((ex) => {
    if (filterMode === 'bodyweight') return ex.equipment === 'Bodyweight' || ex.equipment === 'None';
    if (filterMode === 'gym') return ex.equipment !== 'Bodyweight' && ex.equipment !== 'None';
    return true;
  });

  const handleAddExercise = () => {
    if (!selectedId) return;
    setPlanned((prev) => [...prev, { exerciseId: selectedId, sets: Math.max(1, sets), reps: reps || '10', restSeconds: 90 }]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || planned.length === 0) return;
    const stats = Array.from(
      new Set(
        planned.flatMap((p) => {
          const ex = EXERCISES.find((x) => x.id === p.exerciseId);
          return ex ? (Object.keys(ex.statWeighting) as Stat[]) : [];
        })
      )
    );
    const days = Array.from({ length: daysPerWeek }, (_, idx) => ({
      name: `Day ${idx + 1} — Custom Routine`,
      exercises: planned,
    }));

    onSave({
      name: name.trim(),
      tier,
      difficulty: tier === 'Goblin' ? 'Beginner' : tier === 'Dungeon' ? 'Intermediate' : 'Advanced',
      daysPerWeek,
      description: `Custom ${filterMode === 'bodyweight' ? 'home bodyweight' : 'gym & strength'} routine (${planned.length} exercises).`,
      primaryStats: stats.length > 0 ? stats : ['STR', 'VIT'],
      days,
    });
    setName('');
    setPlanned([]);
    onClose();
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="CUSTOM WORKOUT PLANNER">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12, color: '#e2e8f0' }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', marginBottom: 4 }}>
            ROUTINE NAME
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Home Calisthenics Push"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 8, background: '#030508', border: '1px solid var(--border-dim)', color: '#fff' }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', marginBottom: 4 }}>
              TIER
            </label>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value as ProgramTier)}
              style={{ width: '100%', padding: '10px', borderRadius: 8, background: '#030508', border: '1px solid var(--border-dim)', color: '#fff' }}
            >
              <option value="Goblin">Goblin (Beginner)</option>
              <option value="Dungeon">Dungeon (Intermediate)</option>
              <option value="Gate">Gate (Advanced)</option>
              <option value="Raid">Raid (Elite)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', marginBottom: 4 }}>
              DAYS / WEEK
            </label>
            <select
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(Number(e.target.value))}
              style={{ width: '100%', padding: '10px', borderRadius: 8, background: '#030508', border: '1px solid var(--border-dim)', color: '#fff' }}
            >
              {[2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>{d} days / week</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['all', 'gym', 'bodyweight'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setFilterMode(m);
                  const first = EXERCISES.find((ex) =>
                    m === 'bodyweight'
                      ? ex.equipment === 'Bodyweight' || ex.equipment === 'None'
                      : m === 'gym'
                        ? ex.equipment !== 'Bodyweight' && ex.equipment !== 'None'
                        : true
                  );
                  if (first) setSelectedId(first.id);
                }}
                style={{
                  flex: 1,
                  minHeight: 36,
                  borderRadius: 8,
                  border: filterMode === m ? '1px solid var(--cyan-primary)' : '1px solid rgba(255,255,255,0.1)',
                  background: filterMode === m ? 'rgba(0,242,255,0.14)' : 'transparent',
                  color: filterMode === m ? 'var(--cyan-primary)' : 'var(--text-dim)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {m === 'all' ? 'All' : m === 'gym' ? 'Gym' : 'Home / BW'}
              </button>
            ))}
          </div>

          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            style={{ width: '100%', padding: '10px', borderRadius: 8, background: '#030508', border: '1px solid var(--border-dim)', color: '#fff' }}
          >
            {visibleExercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.muscleGroup} · {ex.equipment})
              </option>
            ))}
          </select>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'center' }}>
            <input
              type="number"
              min={1}
              max={10}
              value={sets}
              onChange={(e) => setSets(Number(e.target.value))}
              placeholder="Sets"
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: '#030508', border: '1px solid var(--border-dim)', color: '#fff' }}
            />
            <input
              type="text"
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              placeholder="Reps (e.g. 10)"
              style={{ width: '100%', padding: '8px 10px', borderRadius: 8, background: '#030508', border: '1px solid var(--border-dim)', color: '#fff' }}
            />
            <button
              type="button"
              onClick={handleAddExercise}
              style={{ minHeight: 44, padding: '0 14px', borderRadius: 8, background: 'rgba(0,242,255,0.16)', border: '1px solid var(--cyan-primary)', color: 'var(--cyan-primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}
            >
              <Plus size={15} /> Add
            </button>
          </div>

          {planned.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
              {planned.map((item, idx) => {
                const ex = EXERCISES.find((e) => e.id === item.exerciseId);
                return (
                  <div key={`${item.exerciseId}-${idx}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', borderRadius: 6, background: '#030508', fontSize: 12 }}>
                    <span>{ex?.name || item.exerciseId} — {item.sets} × {item.reps}</span>
                    <button
                      type="button"
                      onClick={() => setPlanned((prev) => prev.filter((_, i) => i !== idx))}
                      style={{ background: 'none', border: 'none', color: '#fb7185', cursor: 'pointer', padding: 4 }}
                      aria-label="Remove exercise"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!name.trim() || planned.length === 0}
          className="btn-cyber-primary"
          style={{ width: '100%', minHeight: 48, opacity: !name.trim() || planned.length === 0 ? 0.5 : 1 }}
        >
          Save & Activate Routine
        </button>
      </form>
    </BottomSheet>
  );
}
