'use client';

import React, { useState } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { HunterProfile } from '../contracts';
import { User, ShieldCheck } from 'lucide-react';

interface HunterProfileDetails {
  hunterName: string;
  specialty: string;
  bio: string;
  isPublic: boolean;
}

interface HunterProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: HunterProfile | null;
  defaultName: string;
  defaultLevel: number;
  defaultRank: string;
  onSave: (hunterName: string) => void;
  onSaveDetails?: (details: HunterProfileDetails) => void;
}

export const HunterProfileModal: React.FC<HunterProfileModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  defaultName,
  defaultLevel,
  defaultRank,
  onSave,
  onSaveDetails,
}) => {
  const [name, setName] = useState(currentProfile?.hunterName || defaultName || 'Hunter');
  const [specialty, setSpecialty] = useState(
    currentProfile?.specialty || 'Hybrid Athlete · Calisthenics & Boxing'
  );
  const [bio, setBio] = useState(
    currentProfile?.bio || 'Training consistently with optical verification.'
  );
  const [isPublic, setIsPublic] = useState(currentProfile?.isPublic ?? true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cleanName = name.trim();
    onSave(cleanName);
    if (onSaveDetails) {
      onSaveDetails({
        hunterName: cleanName,
        specialty: specialty.trim(),
        bio: bio.trim(),
        isPublic,
      });
    }
    onClose();
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="HUNTER PROFILE">
      <form onSubmit={handleSubmit} className="ar-form">
        <div className="ar-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <div className="ar-shield-box">
            <User size={16} />
          </div>
          <div>
            <div className="ar-subtext">Rank {defaultRank} Hunter</div>
            <div className="ar-hunter-name">Level {defaultLevel}</div>
          </div>
        </div>

        <div>
          <label className="ar-label">Codename / Hunter Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            className="ar-input"
            placeholder="e.g. ShadowMonarch"
            required
          />
        </div>

        <div>
          <label className="ar-label">Athletic Specialty</label>
          <input
            type="text"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            maxLength={48}
            className="ar-input"
            placeholder="e.g. Calisthenics & Boxing"
          />
        </div>

        <div>
          <label className="ar-label">Public Bio / Motto</label>
          <input
            type="text"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={120}
            className="ar-input"
            placeholder="What are you building toward?"
          />
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 12px',
            borderRadius: 10,
            background: '#030508',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            cursor: 'pointer',
          }}
        >
          <span className="ar-subtext" style={{ color: '#e2e8f0' }}>
            Public Hunter Profile &amp; Verification Badge
          </span>
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
          />
        </label>

        <button
          type="submit"
          className="ar-action-btn"
          style={{ width: '100%', minHeight: 48, justifyContent: 'center' }}
        >
          <ShieldCheck size={16} />
          <span>Save Profile</span>
        </button>
      </form>
    </BottomSheet>
  );
};
