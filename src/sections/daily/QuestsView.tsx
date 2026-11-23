'use client';

import React, { useState, useEffect } from 'react';
import { useStore, DIFFICULTY_XP } from '@/store/useStore';
import { TaskDifficulty, QuestType, QuestCategory, Quest } from '@/types';
import { isQuestMissedYesterday, MAX_DAILY_XP_SLOTS } from '@/utils/questLogic';
import { ShowcaseSheet, ShareButton } from '@/features/showcase';
import type { ShowcaseEvent } from '@/features/showcase/contracts';
import {
  ListTodo,
  Plus,
  CheckCircle,
  Trash2,
  ShieldAlert,
  ChevronUp,
  ChevronDown,
  Edit3,
  Flame,
  Award,
  Sparkles,
  X,
  Calendar,
  Layers,
  Dumbbell,
  Brain,
  Briefcase,
  Star,
  Share2,
} from 'lucide-react';

const CATEGORY_ICONS: Record<QuestCategory, React.ReactNode> = {
  Body: <Dumbbell size={12} />,
  Mind: <Brain size={12} />,
  Work: <Briefcase size={12} />,
  Custom: <Star size={12} />,
};

export default function QuestsView() {
  const {
    quests,
    questXpSlotsUsedToday,
    addQuest,
    editQuest,
    completeQuest,
    removeQuest,
    reorderQuest,
    checkDailyReset,
  } = useStore();

  // 1. Daily Reset lifecycle: check on mount and on visibilitychange / focus
  useEffect(() => {
    checkDailyReset();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDailyReset();
      }
    };
    const handleFocus = () => {
      checkDailyReset();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [checkDailyReset]);

  // Tab & Category Filters
  const [activeTab, setActiveTab] = useState<'daily' | 'one-time' | 'cleared' | 'all'>('daily');
  const [selectedCategory, setSelectedCategory] = useState<QuestCategory | 'ALL'>('ALL');

  // Modal State (unified for Create and Edit)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingQuestId, setEditingQuestId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDifficulty, setFormDifficulty] = useState<TaskDifficulty>('D');
  const [formType, setFormType] = useState<QuestType>('daily');
  const [formCategory, setFormCategory] = useState<QuestCategory>('Body');

  // Animation States
  const [floatingXp, setFloatingXp] = useState<{ questId: string; amount: number } | null>(null);
  const [glowingQuestId, setGlowingQuestId] = useState<string | null>(null);
  const [levelUpNotice, setLevelUpNotice] = useState<{
    level: number;
    rank: string;
    showcaseEvent?: ShowcaseEvent;
  } | null>(null);
  const [showcaseModalEvent, setShowcaseModalEvent] = useState<ShowcaseEvent | null>(null);

  // Auto-dismiss level up toast after 6s
  useEffect(() => {
    if (!levelUpNotice) return;
    const timer = setTimeout(() => {
      setLevelUpNotice(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [levelUpNotice]);

  // Sort quests by their assigned order
  const sortedQuests = [...quests].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // Progress metrics for today's daily quests
  const dailyQuests = quests.filter((q) => q.type === 'daily');
  const completedDailyCount = dailyQuests.filter((q) => q.completed).length;
  const totalDailyCount = dailyQuests.length;
  const progressRatio = totalDailyCount > 0 ? completedDailyCount / totalDailyCount : 0;
  const progressPercent = Math.round(progressRatio * 100);

  // Circular progress ring calculation (r = 34, C = 2 * PI * 34 ≈ 213.63)
  const ringRadius = 34;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = circumference - progressRatio * circumference;

  // Filtered Quests
  const visibleQuests = sortedQuests.filter((q) => {
    // Tab filter
    if (activeTab === 'daily' && (q.type !== 'daily' || q.completed)) return false;
    if (activeTab === 'one-time' && (q.type !== 'one-time' || q.completed)) return false;
    if (activeTab === 'cleared' && !q.completed) return false;

    // Category filter
    if (selectedCategory !== 'ALL' && q.category !== selectedCategory) return false;

    return true;
  });

  const slotsRemaining = Math.max(0, MAX_DAILY_XP_SLOTS - (questXpSlotsUsedToday || 0));

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setModalMode('create');
    setEditingQuestId(null);
    setFormTitle('');
    setFormDesc('');
    setFormDifficulty('D');
    setFormType(activeTab === 'one-time' ? 'one-time' : 'daily');
    setFormCategory('Body');
  };

  // Open Edit Modal
  const handleOpenEditModal = (quest: Quest) => {
    setModalMode('edit');
    setEditingQuestId(quest.id);
    setFormTitle(quest.title);
    setFormDesc(quest.description || '');
    setFormDifficulty(quest.difficulty);
    setFormType(quest.type || 'daily');
    setFormCategory(quest.category || 'Custom');
  };

  // Close Modal
  const handleCloseModal = () => {
    setModalMode(null);
    setEditingQuestId(null);
  };

  // Submit Modal (Create or Edit)
  const handleSaveQuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (modalMode === 'create') {
      addQuest(formTitle, formDesc, formDifficulty, formType, formCategory);
    } else if (modalMode === 'edit' && editingQuestId) {
      editQuest(editingQuestId, {
        title: formTitle,
        description: formDesc,
        difficulty: formDifficulty,
        type: formType,
        category: formCategory,
      });
    }

    handleCloseModal();
  };

  // Complete Quest with animation & level-up banner
  const handleCompleteQuest = (quest: Quest) => {
    const result = completeQuest(quest.id);
    if (!result) return;

    // Trigger floating +XP and card glow
    setFloatingXp({ questId: quest.id, amount: result.effectiveXp });
    setGlowingQuestId(quest.id);

    setTimeout(() => {
      setGlowingQuestId(null);
    }, 1100);

    setTimeout(() => {
      setFloatingXp(null);
    }, 1300);

    // Surface level up banner
    if (result.leveledUp) {
      setLevelUpNotice({
        level: result.newLevel,
        rank: result.newRank,
        showcaseEvent: result.showcaseEvent ?? undefined,
      });
    }
  };

  return (
    <div className="quests-view-container">
      {/* Level-Up Banner / Toast */}
      {levelUpNotice && (
        <div className="level-up-toast" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={24} style={{ color: 'var(--amber-gold)', flexShrink: 0 }} />
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 800, color: 'var(--amber-gold)', letterSpacing: '1px' }}>
                [ SYSTEM AWAKENING // LEVEL UP! ]
              </div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#fff' }}>
                ADVANCED TO LEVEL {levelUpNotice.level} ({levelUpNotice.rank}-RANK)
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {levelUpNotice.showcaseEvent && (
              <ShareButton
                onClick={() => {
                  setShowcaseModalEvent(levelUpNotice.showcaseEvent || null);
                }}
              />
            )}
            <button
              onClick={() => setLevelUpNotice(null)}
              className="quest-touch-btn"
              style={{ color: '#fff', minWidth: '44px', minHeight: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              aria-label="Close level up notification"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* System Warning Header Banner */}
      <div className="quest-banner" style={{ padding: '10px 14px', marginBottom: '10px' }}>
        <div style={{ padding: '6px', borderRadius: '4px', background: 'rgba(255,0,51,0.15)', color: 'var(--crimson-accent)', flexShrink: 0 }}>
          <ShieldAlert size={22} />
        </div>
        <div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 800, color: 'var(--crimson-accent)', letterSpacing: '1px' }}>
            [ DAILY QUEST: PREPARATION TO BECOME STRONG ]
          </span>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: '#fff', marginTop: '2px', fontWeight: 600 }}>
            WARNING: Incomplete daily objectives trigger the Penalty Zone.
          </p>
        </div>
      </div>

      {/* Daily Progress & XP Slots Panel */}
      <div className="quest-progress-panel" style={{ padding: '12px 14px', marginBottom: '12px' }}>
        <div
          className="quest-ring-container"
          role="progressbar"
          aria-valuenow={completedDailyCount}
          aria-valuemin={0}
          aria-valuemax={totalDailyCount}
          aria-label={`Daily Quests Progress: ${completedDailyCount} of ${totalDailyCount} completed (${progressPercent}%)`}
        >
          <svg className="quest-ring-svg" viewBox="0 0 80 80">
            <circle
              className="quest-ring-bg"
              cx="40"
              cy="40"
              r={ringRadius}
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              className="quest-ring-fill"
              cx="40"
              cy="40"
              r={ringRadius}
              strokeWidth="6"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>
          <div className="quest-ring-label">
            <span className="quest-ring-val">{progressPercent}%</span>
            <span className="quest-ring-sub">DONE</span>
          </div>
        </div>

        <div className="quest-progress-info">
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--cyan-primary)', fontWeight: 800, letterSpacing: '0.5px' }}>
            [ DAILY PROGRESS ]
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fff', marginTop: '2px' }}>
            {completedDailyCount} / {totalDailyCount} CLEARED
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
            <span style={{ color: 'var(--text-dim)' }}>
              XP SLOTS: <strong style={{ color: 'var(--cyan-primary)' }}>{slotsRemaining}/5</strong>
            </span>
            <span style={{ color: 'var(--amber-gold)', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 700 }}>
              <Flame size={12} /> +5%/D STREAK
            </span>
          </div>
        </div>
      </div>

      {/* Tab Bar & Action Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <div className="subtab-bar" style={{ marginBottom: 0, flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveTab('daily')}
            className={`subtab-btn ${activeTab === 'daily' ? 'active' : ''}`}
            style={{ minHeight: '44px', padding: '10px 14px' }}
          >
            DAILY ({dailyQuests.filter((q) => !q.completed).length})
          </button>
          <button
            onClick={() => setActiveTab('one-time')}
            className={`subtab-btn ${activeTab === 'one-time' ? 'active' : ''}`}
            style={{ minHeight: '44px', padding: '10px 14px' }}
          >
            ONE-TIME ({quests.filter((q) => q.type === 'one-time' && !q.completed).length})
          </button>
          <button
            onClick={() => setActiveTab('cleared')}
            className={`subtab-btn ${activeTab === 'cleared' ? 'active' : ''}`}
            style={{ minHeight: '44px', padding: '10px 14px' }}
          >
            CLEARED ({quests.filter((q) => q.completed).length})
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`subtab-btn ${activeTab === 'all' ? 'active' : ''}`}
            style={{ minHeight: '44px', padding: '10px 14px' }}
          >
            ALL ({quests.length})
          </button>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="btn-cyber-primary"
          style={{ minHeight: '44px', padding: '10px 16px' }}
        >
          <Plus size={16} />
          + NEW QUEST
        </button>
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '10px' }}>
        {(['ALL', 'Body', 'Mind', 'Work', 'Custom'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className="quest-touch-btn"
            style={{
              padding: '6px 12px',
              borderRadius: '20px',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem',
              fontWeight: 700,
              background: selectedCategory === cat ? 'rgba(0, 242, 255, 0.15)' : 'rgba(0, 0, 0, 0.4)',
              color: selectedCategory === cat ? 'var(--cyan-primary)' : 'var(--text-dim)',
              border: selectedCategory === cat ? '1px solid var(--cyan-primary)' : '1px solid var(--border-dim)',
              whiteSpace: 'nowrap',
            }}
          >
            {cat !== 'ALL' && <span style={{ marginRight: '4px' }}>{CATEGORY_ICONS[cat]}</span>}
            {cat.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Quests List */}
      <div>
        {visibleQuests.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', fontFamily: 'var(--font-mono)' }}>
            <ListTodo size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 12px' }} />
            <h3 style={{ color: '#fff', fontSize: '0.95rem' }}>NO QUESTS IN THIS VIEW</h3>
            <p style={{ color: 'var(--text-dim)', fontSize: '0.75rem', marginTop: '4px' }}>
              Initialize a new system objective or switch category filters.
            </p>
          </div>
        ) : (
          visibleQuests.map((quest) => {
            const hasPenalty = isQuestMissedYesterday(quest);
            const isGlowing = glowingQuestId === quest.id;
            const isFloating = floatingXp?.questId === quest.id;
            const streakBonus = Math.min(25, (quest.streak || 0) * 5);

            // Reorder boundary checks
            const overallIndex = sortedQuests.findIndex((q) => q.id === quest.id);
            const canMoveUp = overallIndex > 0;
            const canMoveDown = overallIndex < sortedQuests.length - 1;

            return (
              <div
                key={quest.id}
                className={`cyber-panel quest-item-card ${quest.completed ? 'cleared' : ''} ${
                  isGlowing ? 'quest-card-glow' : ''
                }`}
                style={{ position: 'relative', marginBottom: '10px' }}
              >
                {/* Floating XP Indicator on claim */}
                {isFloating && floatingXp && (
                  <div className="floating-xp-indicator">
                    +{floatingXp.amount} XP
                  </div>
                )}

                {/* Main Card Content */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1, minWidth: 0 }}>
                  {/* Up / Down Reorder Buttons (Touch targets >= 44x44px) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flexShrink: 0 }}>
                    <button
                      onClick={() => reorderQuest(quest.id, 'up')}
                      disabled={!canMoveUp}
                      className="quest-touch-btn"
                      style={{ height: '22px', minHeight: '22px', width: '32px', minWidth: '32px', padding: 0 }}
                      aria-label={`Move quest ${quest.title} up`}
                      title="Move up"
                    >
                      <ChevronUp size={16} />
                    </button>
                    <button
                      onClick={() => reorderQuest(quest.id, 'down')}
                      disabled={!canMoveDown}
                      className="quest-touch-btn"
                      style={{ height: '22px', minHeight: '22px', width: '32px', minWidth: '32px', padding: 0 }}
                      aria-label={`Move quest ${quest.title} down`}
                      title="Move down"
                    >
                      <ChevronDown size={16} />
                    </button>
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    {/* Tags / Badges Row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      <span className={`rank-badge rank-${quest.difficulty}`}>
                        {quest.difficulty}-RANK
                      </span>

                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          background: quest.type === 'daily' ? 'rgba(0, 242, 255, 0.12)' : 'rgba(139, 92, 246, 0.12)',
                          color: quest.type === 'daily' ? 'var(--cyan-primary)' : 'var(--purple-secondary)',
                          border: quest.type === 'daily' ? '1px solid rgba(0, 242, 255, 0.3)' : '1px solid rgba(139, 92, 246, 0.3)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.66rem',
                          fontWeight: 700,
                        }}
                      >
                        {quest.type === 'daily' ? <Calendar size={10} /> : <Layers size={10} />}
                        {quest.type === 'daily' ? 'DAILY' : 'ONE-TIME'}
                      </span>

                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: 'var(--text-dim)',
                          border: '1px solid var(--border-dim)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.66rem',
                          fontWeight: 600,
                        }}
                      >
                        {CATEGORY_ICONS[quest.category || 'Custom']}
                        {(quest.category || 'Custom').toUpperCase()}
                      </span>

                      {/* Daily Streak Indicator */}
                      {quest.type === 'daily' && (quest.streak || 0) > 0 && (
                        <span className="streak-tag">
                          <Flame size={11} />
                          {quest.streak}D STREAK
                        </span>
                      )}

                      {/* Penalty Tag */}
                      {hasPenalty && (
                        <span className="penalty-tag">
                          <ShieldAlert size={11} />
                          PENALTY
                        </span>
                      )}
                    </div>

                    {/* Quest Title & Description */}
                    <h4
                      style={{
                        fontSize: '0.98rem',
                        fontWeight: 700,
                        color: quest.completed ? 'var(--text-muted)' : '#fff',
                        textDecoration: quest.completed ? 'line-through' : 'none',
                        wordBreak: 'break-word',
                      }}
                    >
                      {quest.title}
                    </h4>

                    {quest.description && (
                      <p
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.76rem',
                          color: 'var(--text-dim)',
                          marginTop: '4px',
                          wordBreak: 'break-word',
                        }}
                      >
                        {quest.description}
                      </p>
                    )}

                    {/* Rewards Line */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.72rem',
                          color: 'var(--cyan-primary)',
                          fontWeight: 800,
                        }}
                      >
                        REWARD: +{quest.xpReward} EXP
                        {quest.type === 'daily' && streakBonus > 0 && (
                          <span style={{ color: 'var(--amber-gold)', marginLeft: '4px' }}>
                            (+{streakBonus}% STREAK)
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Actions: Claim / Cleared + Edit + Delete (all >= 44x44px touch targets) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  {!quest.completed ? (
                    <button
                      onClick={() => handleCompleteQuest(quest)}
                      className="btn-cyber-primary"
                      style={{ minHeight: '44px', padding: '8px 14px', fontSize: '0.74rem' }}
                      aria-label={`Claim reward for quest ${quest.title}`}
                    >
                      <CheckCircle size={14} />
                      CLAIM
                    </button>
                  ) : (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 12px',
                        borderRadius: '4px',
                        background: 'rgba(16,185,129,0.12)',
                        color: 'var(--emerald-green)',
                        border: '1px solid rgba(16,185,129,0.3)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        minHeight: '44px',
                      }}
                    >
                      <CheckCircle size={14} /> CLEARED
                    </span>
                  )}

                  {/* Edit Button */}
                  <button
                    onClick={() => handleOpenEditModal(quest)}
                    className="quest-touch-btn"
                    style={{ color: 'var(--cyan-primary)' }}
                    aria-label={`Edit quest ${quest.title}`}
                    title="Edit Quest"
                  >
                    <Edit3 size={15} />
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => removeQuest(quest.id)}
                    className="quest-touch-btn"
                    style={{ color: 'var(--crimson-accent)' }}
                    aria-label={`Abandon quest ${quest.title}`}
                    title="Abandon Quest"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Unified Create / Edit Bottom-Sheet Modal */}
      {modalMode && (
        <div className="quest-bottom-sheet-overlay" onClick={handleCloseModal}>
          <div
            className="quest-bottom-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quest-modal-title"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid var(--border-dim)' }}>
              <span id="quest-modal-title" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 800, color: 'var(--purple-secondary)', letterSpacing: '0.5px' }}>
                {modalMode === 'create' ? '[ NEW QUEST ]' : '[ EDIT QUEST ]'}
              </span>
              <button
                onClick={handleCloseModal}
                className="quest-touch-btn"
                style={{ color: 'var(--text-dim)' }}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveQuest} style={{ marginTop: '16px', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
              {/* Title */}
              <div style={{ marginBottom: '14px' }}>
                <label htmlFor="quest-form-title" style={{ display: 'block', color: 'var(--text-dim)', marginBottom: '6px', fontSize: '0.74rem' }}>
                  QUEST TITLE *
                </label>
                <input
                  id="quest-form-title"
                  type="text"
                  required
                  placeholder="e.g. 100 Squats, Read 20 pages, Complete PR..."
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="quest-sheet-input"
                />
              </div>

              {/* Description */}
              <div style={{ marginBottom: '14px' }}>
                <label htmlFor="quest-form-desc" style={{ display: 'block', color: 'var(--text-dim)', marginBottom: '6px', fontSize: '0.74rem' }}>
                  DESCRIPTION (OPTIONAL)
                </label>
                <textarea
                  id="quest-form-desc"
                  rows={2}
                  placeholder="Specific requirements, standards, or guidelines..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="quest-sheet-textarea"
                />
              </div>

              {/* Quest Type (Daily vs One-time) */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', color: 'var(--text-dim)', marginBottom: '6px', fontSize: '0.74rem' }}>
                  OBJECTIVE TYPE
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setFormType('daily')}
                    className="quest-touch-btn"
                    style={{
                      borderRadius: '6px',
                      background: formType === 'daily' ? 'rgba(0, 242, 255, 0.15)' : 'rgba(0, 0, 0, 0.5)',
                      border: formType === 'daily' ? '1px solid var(--cyan-primary)' : '1px solid var(--border-dim)',
                      color: formType === 'daily' ? 'var(--cyan-primary)' : 'var(--text-dim)',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                    }}
                  >
                    <Calendar size={14} style={{ marginRight: '6px' }} />
                    DAILY OBJECTIVE
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType('one-time')}
                    className="quest-touch-btn"
                    style={{
                      borderRadius: '6px',
                      background: formType === 'one-time' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(0, 0, 0, 0.5)',
                      border: formType === 'one-time' ? '1px solid var(--purple-secondary)' : '1px solid var(--border-dim)',
                      color: formType === 'one-time' ? 'var(--purple-secondary)' : 'var(--text-dim)',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                    }}
                  >
                    <Layers size={14} style={{ marginRight: '6px' }} />
                    ONE-TIME TASK
                  </button>
                </div>
              </div>

              {/* Quest Category */}
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', color: 'var(--text-dim)', marginBottom: '6px', fontSize: '0.74rem' }}>
                  DOMAIN CATEGORY
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                  {(['Body', 'Mind', 'Work', 'Custom'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFormCategory(cat)}
                      className="quest-touch-btn"
                      style={{
                        padding: '8px 4px',
                        borderRadius: '6px',
                        background: formCategory === cat ? 'rgba(0, 242, 255, 0.15)' : 'rgba(0, 0, 0, 0.5)',
                        border: formCategory === cat ? '1px solid var(--cyan-primary)' : '1px solid var(--border-dim)',
                        color: formCategory === cat ? 'var(--cyan-primary)' : 'var(--text-dim)',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ marginRight: '3px' }}>{CATEGORY_ICONS[cat]}</span>
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty & XP */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', color: 'var(--text-dim)', marginBottom: '6px', fontSize: '0.74rem' }}>
                  DIFFICULTY RANK & EXP PAYOUT
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {(['E', 'D', 'C', 'B', 'A', 'S'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setFormDifficulty(diff)}
                      className="quest-touch-btn"
                      style={{
                        padding: '10px 4px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px',
                        background: formDifficulty === diff ? 'rgba(0, 242, 255, 0.15)' : 'rgba(0, 0, 0, 0.5)',
                        border: formDifficulty === diff ? '1px solid var(--cyan-primary)' : '1px solid var(--border-dim)',
                        color: formDifficulty === diff ? 'var(--cyan-primary)' : 'var(--text-dim)',
                      }}
                    >
                      <span style={{ fontWeight: 800, fontSize: '0.86rem' }}>{diff}-RANK</span>
                      <span style={{ fontSize: '0.64rem', opacity: 0.8, marginTop: '2px' }}>
                        +{DIFFICULTY_XP[diff]} EXP
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Form Action Buttons (touch height >= 44px) */}
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn-cyber-outline"
                  style={{ flex: 1, minHeight: '44px' }}
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="btn-cyber-primary"
                  style={{ flex: 2, minHeight: '44px' }}
                >
                  {modalMode === 'create' ? 'CREATE QUEST' : 'SAVE QUEST'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Showcase Card Sheet */}
      <ShowcaseSheet
        isOpen={Boolean(showcaseModalEvent)}
        onClose={() => setShowcaseModalEvent(null)}
        event={showcaseModalEvent}
      />
    </div>
  );
}
