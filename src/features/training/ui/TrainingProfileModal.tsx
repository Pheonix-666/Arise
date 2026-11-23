'use client';

import React, { useState, useEffect } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { useStore } from '@/store/useStore';
import { TrainingGoal, ExperienceLevel, EquipmentAccess, TrainingProfile } from '../domain/types';
import { Settings, Save, Minus, Plus } from 'lucide-react';

export interface TrainingProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GOALS: { value: TrainingGoal; label: string }[] = [
  { value: 'strength', label: 'STR (Power/1RM)' },
  { value: 'muscle', label: 'Hypertrophy (Mass)' },
  { value: 'endurance', label: 'Endurance (Stamina)' },
  { value: 'general', label: 'Balanced Protocol' },
];

const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: 'beginner', label: 'E-Rank (Beginner)' },
  { value: 'intermediate', label: 'C-Rank (Intermediate)' },
  { value: 'advanced', label: 'S-Rank (Advanced)' },
];

const EQUIPMENT_OPTIONS: { value: EquipmentAccess; label: string }[] = [
  { value: 'gym', label: 'Full Gym (Barbell + Machines)' },
  { value: 'home-dumbbells', label: 'Dumbbells & Bench' },
  { value: 'bodyweight', label: 'Calisthenics / Bodyweight' },
];

export default function TrainingProfileModal({ isOpen, onClose }: TrainingProfileModalProps) {
  const { trainingProfile, setTrainingProfile } = useStore();
  const [form, setForm] = useState<TrainingProfile>(trainingProfile);

  useEffect(() => {
    if (isOpen) setForm(trainingProfile);
  }, [isOpen, trainingProfile]);

  const handleSave = () => {
    setTrainingProfile(form);
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Settings size={16} className="text-[var(--cyan-primary,#00f2ff)]" />
          <span>TRAINING PROTOCOL PROFILE</span>
        </div>
      }
      ariaLabel="Configure training profile"
    >
      <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
        <div>
          <label className="block text-xs font-mono text-gray-400 mb-1">TARGET OBJECTIVE</label>
          <div className="grid grid-cols-2 gap-2">
            {GOALS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, goal: g.value }))}
                className={`p-2.5 rounded text-left text-xs font-mono border transition-all ${
                  form.goal === g.value
                    ? 'border-[var(--cyan-primary,#00f2ff)] bg-[rgba(0,242,255,0.15)] text-white'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'
                }`}
                style={{ minHeight: 44 }}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono text-gray-400 mb-1">EXPERIENCE TIER</label>
          <div className="grid grid-cols-3 gap-2">
            {EXPERIENCE_LEVELS.map((exp) => (
              <button
                key={exp.value}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, experience: exp.value }))}
                className={`p-2 rounded text-center text-xs font-mono border transition-all ${
                  form.experience === exp.value
                    ? 'border-[var(--cyan-primary,#00f2ff)] bg-[rgba(0,242,255,0.15)] text-white'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'
                }`}
                style={{ minHeight: 44 }}
              >
                {exp.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono text-gray-400 mb-1">AVAILABLE ARSENAL</label>
          <div className="space-y-1.5">
            {EQUIPMENT_OPTIONS.map((eq) => (
              <button
                key={eq.value}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, equipment: eq.value }))}
                className={`w-full p-2.5 rounded text-left text-xs font-mono border transition-all ${
                  form.equipment === eq.value
                    ? 'border-[var(--cyan-primary,#00f2ff)] bg-[rgba(0,242,255,0.15)] text-white'
                    : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'
                }`}
                style={{ minHeight: 44 }}
              >
                {eq.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded bg-white/5 border border-white/10">
            <label className="block text-xs font-mono text-gray-400 mb-2">DAYS / WEEK ({form.daysPerWeek})</label>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, daysPerWeek: Math.max(2, p.daysPerWeek - 1) }))}
                className="w-10 h-10 flex items-center justify-center rounded bg-white/10 text-white hover:bg-white/20 active:scale-95"
                aria-label="Decrease days"
              >
                <Minus size={14} />
              </button>
              <span className="font-mono text-base font-bold text-white">{form.daysPerWeek}</span>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, daysPerWeek: Math.min(6, p.daysPerWeek + 1) }))}
                className="w-10 h-10 flex items-center justify-center rounded bg-white/10 text-white hover:bg-white/20 active:scale-95"
                aria-label="Increase days"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div className="p-3 rounded bg-white/5 border border-white/10">
            <label className="block text-xs font-mono text-gray-400 mb-2">BUDGET ({form.sessionMinutes}m)</label>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, sessionMinutes: Math.max(20, p.sessionMinutes - 10) }))}
                className="w-10 h-10 flex items-center justify-center rounded bg-white/10 text-white hover:bg-white/20 active:scale-95"
                aria-label="Decrease minutes"
              >
                <Minus size={14} />
              </button>
              <span className="font-mono text-base font-bold text-white">{form.sessionMinutes}m</span>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, sessionMinutes: Math.min(90, p.sessionMinutes + 10) }))}
                className="w-10 h-10 flex items-center justify-center rounded bg-white/10 text-white hover:bg-white/20 active:scale-95"
                aria-label="Increase minutes"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="btn-cyber-primary w-full flex items-center justify-center gap-2 mt-4"
          style={{ minHeight: 48 }}
        >
          <Save size={16} />
          <span>APPLY HUNTER PROTOCOL</span>
        </button>
      </div>
    </BottomSheet>
  );
}
