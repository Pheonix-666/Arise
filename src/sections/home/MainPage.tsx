'use client';

import React from 'react';
import { useStore } from '@/store/useStore';
import { PROGRAM_BY_ID } from '@/data/programs';
import { Activity, ListTodo, Swords, Crown, Shield } from 'lucide-react';
import SectionTile from './SectionTile';

export default function MainPage() {
  const { user, quests, fitnessProfile } = useStore();

  // 1. Profile Status
  const profileStatus = `Lv.${user.level} · ${user.rank}-Rank`;

  // 2. Daily Tasks Status
  const totalQuests = quests.length;
  const completedQuests = quests.filter((q) => q.completed).length;
  const dailyStatus = totalQuests === 0 ? 'No Active Quests' : `${completedQuests}/${totalQuests} Cleared`;

  // 3. Missions Status
  const activeProgram = fitnessProfile.activeProgramId
    ? PROGRAM_BY_ID[fitnessProfile.activeProgramId]
    : null;
  const currentDay = activeProgram
    ? activeProgram.days[fitnessProfile.currentProgramDayIndex % activeProgram.days.length]
    : null;
  const missionsStatus = activeProgram && currentDay
    ? `${activeProgram.tier}-Tier · ${currentDay.name}`
    : 'Select Gate';

  // 4. Premium Status
  const shadowCount = fitnessProfile.shadowRoster?.length || 0;
  const premiumStatus = `${shadowCount} Soldiers`;

  return (
    <div style={{ width: '100%', padding: '4px 0' }}>
      {/* System Hub Header */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 800, color: 'var(--cyan-primary)', letterSpacing: '1px' }}>
          <Shield size={13} /> [ SYSTEM ]
        </div>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#fff', marginTop: '2px', letterSpacing: '0.5px' }}>
          PLAYER STATUS
        </h1>
      </div>

      {/* 2x2 Hub Grid */}
      <div className="hub-grid" style={{ gap: '10px' }}>
        {/* Tile 1: STATUS WINDOW */}
        <SectionTile
          href="/profile"
          icon={<Activity size={20} />}
          tag="STATUS"
          title="STATUS WINDOW"
          status={profileStatus}
          accentClass="status-accent"
        />

        {/* Tile 2: QUEST LOG */}
        <SectionTile
          href="/daily"
          icon={<ListTodo size={20} />}
          tag="QUEST"
          title="QUEST LOG"
          status={dailyStatus}
          accentClass="daily-accent"
        />

        {/* Tile 3: DUNGEON GATES */}
        <SectionTile
          href="/missions"
          icon={<Swords size={20} />}
          tag="DUNGEON"
          title="DUNGEON GATES"
          status={missionsStatus}
          accentClass="missions-accent"
        />

        {/* Tile 4: SHADOW DOMAIN */}
        <SectionTile
          href="/premium"
          icon={<Crown size={20} />}
          tag="MONARCH"
          title="SHADOW DOMAIN"
          status={premiumStatus}
          accentClass="domain-accent"
        />
      </div>
    </div>
  );
}
