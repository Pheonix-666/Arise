'use client';

import React, { useState } from 'react';
import { useStore } from '@/store/useStore';
import { ShowcaseEvent } from '../domain/types';
import ShowcaseSheet from './ShowcaseSheet';
import {
  Trophy,
  Zap,
  Sparkles,
  ShieldCheck,
  Share2,
} from 'lucide-react';

const EVENT_TYPE_ICONS: Record<ShowcaseEvent['type'], React.ReactNode> = {
  levelUp: <Zap size={14} style={{ color: 'var(--cyan-primary)' }} />,
  rankUp: <Sparkles size={14} style={{ color: 'var(--amber-gold)' }} />,
  pr: <Trophy size={14} style={{ color: 'var(--amber-gold)' }} />,
  weekClear: <ShieldCheck size={14} style={{ color: 'var(--emerald-green)' }} />,
};

const EVENT_TYPE_LABELS: Record<ShowcaseEvent['type'], string> = {
  levelUp: 'LEVEL ASCENSION',
  rankUp: 'RANK PROMOTION',
  pr: 'LIMIT BROKEN',
  weekClear: 'GATE CLEARED',
};

export default function ShowcaseGallery() {
  const { showcaseEvents } = useStore();
  const [selectedEvent, setSelectedEvent] = useState<ShowcaseEvent | null>(null);

  const events = showcaseEvents || [];

  return (
    <div style={{ width: '100%', marginTop: '18px' }}>
      {/* Section Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: '10px',
          borderBottom: '1px solid var(--border-dim)',
          marginBottom: '12px',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.8rem',
            fontWeight: 800,
            color: 'var(--cyan-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Trophy size={14} /> [ ACHIEVEMENT ARCHIVES ]
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          {events.length} RECORDED
        </span>
      </div>

      {/* Events List */}
      {events.length === 0 ? (
        <div
          style={{
            padding: '24px 16px',
            background: 'rgba(0,0,0,0.4)',
            borderRadius: '6px',
            border: '1px solid var(--border-dim)',
            textAlign: 'center',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <Trophy size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 8px' }} />
          <div style={{ color: '#fff', fontSize: '0.86rem', fontWeight: 700 }}>
            NO ACHIEVEMENTS ARCHIVED YET
          </div>
          <div style={{ color: 'var(--text-dim)', fontSize: '0.72rem', marginTop: '4px' }}>
            Level up, promote ranks, shatter PRs, or clear gate weeks to record shareable achievement cards.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {events.map((evt) => (
            <div
              key={evt.id}
              className="cyber-panel"
              style={{
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                borderRadius: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div
                  style={{
                    padding: '8px',
                    borderRadius: '4px',
                    background: 'rgba(255,255,255,0.05)',
                    flexShrink: 0,
                  }}
                >
                  {EVENT_TYPE_ICONS[evt.type]}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.66rem',
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                      }}
                    >
                      {EVENT_TYPE_LABELS[evt.type]}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: 'var(--text-muted)' }}>
                      • {evt.date}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      color: '#fff',
                      marginTop: '2px',
                      wordBreak: 'break-word',
                    }}
                  >
                    {evt.type === 'levelUp'
                      ? `LEVEL ${(evt.payload as { level: number }).level}`
                      : evt.type === 'rankUp'
                      ? `RANK UP: ${(evt.payload as { newRank: string }).newRank}`
                      : evt.type === 'pr'
                      ? `PR: ${(evt.payload as { exerciseName: string }).exerciseName}`
                      : `GATE CLEARED: WEEK ${(evt.payload as { weekNumber: number }).weekNumber}`}
                  </div>
                </div>
              </div>

              {/* Re-generate / Share Trigger Button */}
              <button
                type="button"
                onClick={() => setSelectedEvent(evt)}
                className="quest-touch-btn"
                style={{
                  minHeight: '44px',
                  padding: '0 12px',
                  borderRadius: '4px',
                  background: 'rgba(0, 242, 255, 0.1)',
                  border: '1px solid var(--cyan-primary)',
                  color: 'var(--cyan-primary)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  gap: '6px',
                  flexShrink: 0,
                }}
                aria-label={`Share ${evt.type} achievement card`}
              >
                <Share2 size={14} />
                <span>SHARE</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Showcase Sheet Modal */}
      <ShowcaseSheet
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        event={selectedEvent}
      />
    </div>
  );
}
