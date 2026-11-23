'use client';

import React, { useState } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { HunterProfile } from '@/features/social/contracts';
import { User, ShieldCheck } from 'lucide-react';

interface HunterProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: HunterProfile | null;
  defaultName: string;
  defaultLevel: number;
  defaultRank: string;
  onSave: (hunterName: string) => void;
}

export const HunterProfileModal: React.FC<HunterProfileModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  defaultName,
  defaultLevel,
  defaultRank,
  onSave,
}) => {
  const [name, setName] = useState(currentProfile?.hunterName || defaultName || 'Hunter');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim());
    onClose();
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="HUNTER IDENTIFICATION">
      <form onSubmit={handleSubmit} className="space-y-4 text-slate-200">
        <div className="flex items-center gap-3 p-3 bg-slate-900/80 border border-slate-700/60 rounded-xl">
          <div className="w-10 h-10 rounded-lg bg-cyan-950 flex items-center justify-center text-cyan-400 font-bold border border-cyan-500/40">
            <User className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs uppercase font-mono tracking-wider text-slate-400">
              Rank {defaultRank} Hunter
            </div>
            <div className="text-sm font-black text-slate-100">
              Level {defaultLevel}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">
            Codename / Hunter Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            className="w-full px-4 py-3 bg-black/70 border border-slate-700 rounded-xl text-slate-100 font-mono text-sm focus:outline-none focus:border-cyan-400"
            placeholder="e.g. ShadowMonarch"
            required
          />
        </div>

        <button
          type="submit"
          className="flex items-center justify-center gap-2 w-full min-h-[48px] px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl shadow-lg shadow-cyan-500/25 transition-all text-xs uppercase tracking-wider"
        >
          <ShieldCheck className="w-4 h-4" />
          Confirm Identification
        </button>
      </form>
    </BottomSheet>
  );
};
