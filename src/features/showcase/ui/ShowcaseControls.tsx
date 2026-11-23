'use client';

import React from 'react';
import {
  CardTheme,
  CardFormat,
  CardPrivacyOptions,
  ThemeTokens,
} from '../domain/types';
import {
  Smartphone,
  Square,
  Eye,
  EyeOff,
  Check,
  Info,
} from 'lucide-react';

export interface ShowcaseControlsProps {
  theme: CardTheme;
  format: CardFormat;
  privacy: CardPrivacyOptions;
  themeTokens: ThemeTokens;
  onFormatChange: (format: CardFormat) => void;
  onThemeChange: (theme: CardTheme) => void;
  onTogglePrivacy: (key: keyof CardPrivacyOptions) => void;
}

export default function ShowcaseControls({
  theme,
  format,
  privacy,
  themeTokens,
  onFormatChange,
  onThemeChange,
  onTogglePrivacy,
}: ShowcaseControlsProps) {
  return (
    <div className="showcase-controls-section">
      {/* Format Selector */}
      <div style={{ marginBottom: '12px' }}>
        <label className="showcase-control-label">CARD FORMAT</label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <button
            type="button"
            onClick={() => onFormatChange('story')}
            className="quest-touch-btn"
            style={{
              borderRadius: '6px',
              background: format === 'story' ? 'rgba(0, 242, 255, 0.15)' : 'rgba(0,0,0,0.5)',
              border: format === 'story' ? `1px solid ${themeTokens.primary}` : '1px solid var(--border-dim)',
              color: format === 'story' ? themeTokens.primary : 'var(--text-dim)',
              fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700, gap: '6px',
            }}
            aria-pressed={format === 'story'}
          >
            <Smartphone size={14} /> STORY (9:16)
          </button>
          <button
            type="button"
            onClick={() => onFormatChange('post')}
            className="quest-touch-btn"
            style={{
              borderRadius: '6px',
              background: format === 'post' ? 'rgba(0, 242, 255, 0.15)' : 'rgba(0,0,0,0.5)',
              border: format === 'post' ? `1px solid ${themeTokens.primary}` : '1px solid var(--border-dim)',
              color: format === 'post' ? themeTokens.primary : 'var(--text-dim)',
              fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700, gap: '6px',
            }}
            aria-pressed={format === 'post'}
          >
            <Square size={14} /> POST (4:5)
          </button>
        </div>
      </div>

      {/* Theme Selector */}
      <div style={{ marginBottom: '12px' }}>
        <label className="showcase-control-label">SYSTEM THEME</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
          {(['cyan', 'violet', 'crimson'] as const).map((t) => {
            const active = theme === t;
            const color = t === 'cyan' ? '#00f2ff' : t === 'violet' ? '#8b5cf6' : '#ff0033';
            return (
              <button
                key={t}
                type="button"
                onClick={() => onThemeChange(t)}
                className="quest-touch-btn"
                style={{
                  borderRadius: '6px',
                  background: active ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0,0,0,0.5)',
                  border: active ? `2px solid ${color}` : '1px solid var(--border-dim)',
                  color: active ? '#fff' : 'var(--text-dim)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700, gap: '6px',
                }}
                aria-pressed={active}
              >
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
                {t.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Privacy Toggles (defaults hide name and date) */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
          <label className="showcase-control-label" style={{ marginBottom: 0 }}>PRIVACY CONTROLS</label>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--text-muted)' }}>
            Name & Date hidden by default
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <button
            type="button"
            onClick={() => onTogglePrivacy('showName')}
            className="showcase-toggle-btn"
            style={{ borderColor: privacy.showName ? themeTokens.primary : 'var(--border-dim)' }}
            aria-pressed={privacy.showName}
          >
            {privacy.showName ? <Eye size={14} style={{ color: themeTokens.primary }} /> : <EyeOff size={14} style={{ color: 'var(--text-muted)' }} />}
            <span>SHOW NAME</span>
          </button>
          <button
            type="button"
            onClick={() => onTogglePrivacy('showDate')}
            className="showcase-toggle-btn"
            style={{ borderColor: privacy.showDate ? themeTokens.primary : 'var(--border-dim)' }}
            aria-pressed={privacy.showDate}
          >
            {privacy.showDate ? <Eye size={14} style={{ color: themeTokens.primary }} /> : <EyeOff size={14} style={{ color: 'var(--text-muted)' }} />}
            <span>SHOW DATE</span>
          </button>
          <button
            type="button"
            onClick={() => onTogglePrivacy('showLevelRank')}
            className="showcase-toggle-btn"
            style={{ borderColor: privacy.showLevelRank ? themeTokens.primary : 'var(--border-dim)' }}
            aria-pressed={privacy.showLevelRank}
          >
            {privacy.showLevelRank ? <Check size={14} style={{ color: themeTokens.primary }} /> : <EyeOff size={14} style={{ color: 'var(--text-muted)' }} />}
            <span>RANK & LEVEL</span>
          </button>
          <button
            type="button"
            onClick={() => onTogglePrivacy('showStats')}
            className="showcase-toggle-btn"
            style={{ borderColor: privacy.showStats ? themeTokens.primary : 'var(--border-dim)' }}
            aria-pressed={privacy.showStats}
          >
            {privacy.showStats ? <Check size={14} style={{ color: themeTokens.primary }} /> : <EyeOff size={14} style={{ color: 'var(--text-muted)' }} />}
            <span>EXP & STATS</span>
          </button>
        </div>
      </div>

      {/* Honest Platform Notice */}
      <div className="showcase-platform-note">
        <Info size={14} style={{ color: themeTokens.primary, flexShrink: 0 }} />
        <div>
          Web apps cannot post directly to Instagram Stories. Tapping Share triggers your device&apos;s native OS share sheet (Instagram, Messages, Photos) or saves the PNG.
        </div>
      </div>
    </div>
  );
}
