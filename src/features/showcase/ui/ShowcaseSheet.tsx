'use client';

import React, { useState, useEffect } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { useStore } from '@/store/useStore';
import {
  ShowcaseEvent,
  CardTheme,
  CardFormat,
  CardPrivacyOptions,
  DEFAULT_CARD_PRIVACY,
} from '../domain/types';
import { buildCardData } from '../domain/buildCardData';
import { createCardObjectUrl, renderCardToBlob } from './cardRenderer';
import { shareOrDownloadCard, canShareFiles, ShareResult } from './shareCard';
import ShowcaseControls from './ShowcaseControls';
import { Sparkles, Share2, Download, Loader2 } from 'lucide-react';

export interface ShowcaseSheetProps {
  isOpen: boolean;
  onClose: () => void;
  event: ShowcaseEvent | null;
}

export default function ShowcaseSheet({
  isOpen,
  onClose,
  event,
}: ShowcaseSheetProps) {
  const { user, lastCardOptions, setCardOptions } = useStore();

  const [theme, setTheme] = useState<CardTheme>(lastCardOptions?.theme || 'cyan');
  const [format, setFormat] = useState<CardFormat>(lastCardOptions?.format || 'story');
  const [privacy, setPrivacy] = useState<CardPrivacyOptions>(
    lastCardOptions?.privacy || DEFAULT_CARD_PRIVACY
  );

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [hasFileShare, setHasFileShare] = useState(false);

  useEffect(() => {
    setHasFileShare(canShareFiles());
  }, []);

  const cardData = event ? buildCardData(event, user, { theme, format, privacy }) : null;

  // Render on-demand preview at reduced 0.5 scale
  useEffect(() => {
    if (!isOpen || !cardData) {
      setPreviewUrl(null);
      return;
    }

    let active = true;
    let revokeFn: (() => void) | null = null;
    setIsRendering(true);

    createCardObjectUrl(cardData, 0.5)
      .then(({ url, revoke }) => {
        if (!active) {
          revoke();
          return;
        }
        revokeFn = revoke;
        setPreviewUrl(url);
        setIsRendering(false);
      })
      .catch((err) => {
        console.error('Preview render error:', err);
        if (active) setIsRendering(false);
      });

    return () => {
      active = false;
      if (revokeFn) revokeFn();
    };
  }, [isOpen, theme, format, privacy, event, user]);

  const togglePrivacy = (key: keyof CardPrivacyOptions) => {
    const next = { ...privacy, [key]: !privacy[key] };
    setPrivacy(next);
    setCardOptions({ privacy: next });
  };

  const handleShare = async () => {
    if (!cardData) return;
    setIsSharing(true);
    setShareStatus(null);
    try {
      // Export at full 1.0 resolution
      const blob = await renderCardToBlob(cardData, 1.0);
      const res = await shareOrDownloadCard(blob, cardData.headline);
      if (res === ShareResult.SHARED) {
        setShareStatus('SHARED TO OS SHEET');
      } else if (res === ShareResult.DOWNLOADED) {
        setShareStatus('CARD SAVED TO DEVICE');
      }
    } catch (err) {
      console.error('Export error:', err);
      setShareStatus('EXPORT FAILED');
    } finally {
      setIsSharing(false);
    }
  };

  if (!event || !cardData) return null;

  const headerTitle = (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <Sparkles size={16} style={{ color: cardData.themeTokens.primary }} />
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 800, color: cardData.themeTokens.primary }}>
        [ SYSTEM SHOWCASE // SHARE CARD ]
      </span>
    </div>
  );

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={headerTitle}>
      {/* Scaled Preview Frame */}
      <div className="showcase-preview-frame">
        {isRendering && (
          <div className="showcase-loading-overlay">
            <Loader2 size={32} className="spinning-loader" style={{ color: cardData.themeTokens.primary }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: '#fff', marginTop: '8px' }}>
              RENDERING CARD...
            </span>
          </div>
        )}
        {previewUrl && (
          <img
            src={previewUrl}
            alt={cardData.altText}
            className="showcase-preview-img"
            style={{
              aspectRatio: format === 'story' ? '9 / 16' : '4 / 5',
              maxHeight: '42vh',
            }}
          />
        )}
      </div>

      {/* Labeled Customization Controls */}
      <ShowcaseControls
        theme={theme}
        format={format}
        privacy={privacy}
        themeTokens={cardData.themeTokens}
        onFormatChange={(fmt) => { setFormat(fmt); setCardOptions({ format: fmt }); }}
        onThemeChange={(th) => { setTheme(th); setCardOptions({ theme: th }); }}
        onTogglePrivacy={togglePrivacy}
      />

      {/* Sticky Share Footer */}
      <div className="showcase-sheet-footer">
        {shareStatus && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: cardData.themeTokens.primary, textAlign: 'center', marginBottom: '8px', fontWeight: 700 }}>
            {shareStatus}
          </div>
        )}
        <button
          onClick={handleShare}
          disabled={isSharing || isRendering}
          className="btn-cyber-primary"
          style={{ width: '100%', minHeight: '48px', fontSize: '0.86rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          {isSharing ? (
            <><Loader2 size={16} className="spinning-loader" /> GENERATING HIGH-RES CARD...</>
          ) : hasFileShare ? (
            <><Share2 size={16} /> SHARE CARD (PNG)</>
          ) : (
            <><Download size={16} /> DOWNLOAD CARD (PNG)</>
          )}
        </button>
      </div>
    </BottomSheet>
  );
}
