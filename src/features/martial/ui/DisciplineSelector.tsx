'use client';

import React from 'react';
import { DisciplineId } from '../domain/types';
import { DISCIPLINES } from '../domain/catalog';

interface DisciplineSelectorProps {
  selected: DisciplineId;
  onSelect: (id: DisciplineId) => void;
  levels: Record<DisciplineId, number>;
  sessionCounts: Record<DisciplineId, number>;
}

export const DisciplineSelector: React.FC<DisciplineSelectorProps> = ({
  selected,
  onSelect,
  levels,
  sessionCounts,
}) => {
  const ids: DisciplineId[] = ['boxing', 'karate', 'jujutsu', 'taekwondo'];

  return (
    <div className="ma-disc-grid">
      {ids.map((id) => {
        const disc = DISCIPLINES[id];
        const isSelected = selected === id;
        const level = levels[id] || 1;
        const sessions = sessionCounts[id] || 0;
        const progressInLevel = (sessions % 3) / 3;

        return (
          <button
            type="button"
            key={id}
            onClick={() => onSelect(id)}
            className={`ma-disc-card ${isSelected ? 'is-selected' : ''}`}
          >
            <div className="ma-disc-top">
              <span className="ma-disc-name">{disc.name}</span>
              <span className="ma-disc-lvl">L{level}</span>
            </div>
            <div className="ma-disc-tag">{disc.tagline}</div>

            <div className="ma-progress-track">
              <div
                className="ma-progress-fill"
                style={{ width: `${Math.round(progressInLevel * 100)}%` }}
              />
            </div>
            <div className="ma-disc-next">
              {sessions % 3}/3 sessions to L{Math.min(5, level + 1)}
            </div>
          </button>
        );
      })}
    </div>
  );
};
