'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore, DIFFICULTY_XP } from '@/store/useStore';
import { TaskDifficulty, QuestType, QuestCategory, Quest, QuestLinkedAction } from '@/types';
import { isQuestMissedYesterday, MAX_DAILY_XP_SLOTS } from '@/utils/questLogic';
import { ShowcaseSheet, ShareButton } from '@/features/showcase';
import type { ShowcaseEvent } from '@/features/showcase/contracts';
import MonthlyPlannerPanel from './MonthlyPlannerPanel';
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
  Sparkles,
  X,
  Calendar,
  Layers,
  Dumbbell,
  Brain,
  Briefcase,
  Star,
  Clock,
  ExternalLink,
} from 'lucide-react';

const CATEGORY_ICONS: Record<QuestCategory, React.ReactNode> = {
  Body: <Dumbbell size={11} />,
  Mind: <Brain size={11} />,
  Work: <Briefcase size={11} />,
  Custom: <Star size={11} />,
};

export default function QuestsView() {
  const router = useRouter();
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
  const [activeTab, setActiveTab] = useState<'daily' | 'one-time' | 'planner' | 'cleared' | 'all'>('daily');
  const [selectedCategory, setSelectedCategory] = useState<QuestCategory | 'ALL'>('ALL');

  // Modal State (unified for Create and Edit)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingQuestId, setEditingQuestId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDifficulty, setFormDifficulty] = useState<TaskDifficulty>('D');
  const [formType, setFormType] = useState<QuestType>('daily');
  const [formCategory, setFormCategory] = useState<QuestCategory>('Body');
  const [formScheduledDate, setFormScheduledDate] = useState('');
  const [formReminderTime, setFormReminderTime] = useState('');
  const [formLinkPreset, setFormLinkPreset] = useState<'none' | 'workout' | 'camera_pushup' | 'martial'>('none');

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
    if (activeTab === 'daily' && (q.type !== 'daily' || q.completed)) return false;
    if (activeTab === 'one-time' && (q.type !== 'one-time' || q.completed)) return false;
    if (activeTab === 'cleared' && !q.completed) return false;

    if (selectedCategory !== 'ALL' && q.category !== selectedCategory) return false;

    return true;
  });

  const slotsRemaining = Math.max(0, MAX_DAILY_XP_SLOTS - (questXpSlotsUsedToday || 0));

  // Open Create Modal
  const handleOpenCreateModal = (presetDate: string = '') => {
    setModalMode('create');
    setEditingQuestId(null);
    setFormTitle('');
    setFormDesc('');
    setFormDifficulty('D');
    setFormType(presetDate ? 'one-time' : activeTab === 'one-time' ? 'one-time' : 'daily');
    setFormCategory('Body');
    setFormScheduledDate(presetDate);
    setFormReminderTime('');
    setFormLinkPreset('none');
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
    setFormScheduledDate(quest.scheduledDate || '');
    setFormReminderTime(quest.reminderTime || '');
    if (!quest.linkedAction) setFormLinkPreset('none');
    else if (quest.linkedAction.type === 'martial') setFormLinkPreset('martial');
    else if (quest.linkedAction.targetId === 'camera_pushup') setFormLinkPreset('camera_pushup');
    else setFormLinkPreset('workout');
  };

  // Close Modal
  const handleCloseModal = () => {
    setModalMode(null);
    setEditingQuestId(null);
  };

  const resolveLinkedAction = (): QuestLinkedAction | undefined => {
    if (formLinkPreset === 'workout') return { type: 'workout', label: 'Start Gate Workout' };
    if (formLinkPreset === 'camera_pushup') return { type: 'workout', targetId: 'camera_pushup', label: 'Camera Push-Ups' };
    if (formLinkPreset === 'martial') return { type: 'martial', label: 'Practice Martial Drill' };
    return undefined;
  };

  // Submit Modal (Create or Edit)
  const handleSaveQuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const linkedAction = resolveLinkedAction();
    const extras = {
      scheduledDate: formScheduledDate || undefined,
      reminderTime: formReminderTime || undefined,
      linkedAction,
    };

    if (modalMode === 'create') {
      addQuest(formTitle, formDesc, formDifficulty, formType, formCategory, extras);
    } else if (modalMode === 'edit' && editingQuestId) {
      editQuest(editingQuestId, {
        title: formTitle,
        description: formDesc,
        difficulty: formDifficulty,
        type: formType,
        category: formCategory,
        ...extras,
      });
    }

    handleCloseModal();
  };

  const handleLaunchLinkedAction = (action: QuestLinkedAction) => {
    if (action.type === 'martial') {
      router.push('/martial');
    } else if (action.targetId === 'camera_pushup') {
      router.push('/missions/camera?exerciseId=push_up');
    } else {
      router.push('/missions');
    }
  };

  // Complete Quest with animation & level-up banner
  const handleCompleteQuest = (quest: Quest) => {
    const result = completeQuest(quest.id);
    if (!result) return;

    setFloatingXp({ questId: quest.id, amount: result.effectiveXp });
    setGlowingQuestId(quest.id);

    setTimeout(() => {
      setGlowingQuestId(null);
    }, 1100);

    setTimeout(() => {
      setFloatingXp(null);
    }, 1300);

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
      <div className="quest-banner" style={{ padding: '8px 12px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <ShieldAlert size={18} style={{ color: 'var(--crimson-accent)', flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 800, color: 'var(--crimson-accent)' }}>
            [ DAILY OBJECTIVES ]
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#ccc', marginLeft: '6px' }}>
            Incomplete daily goals trigger Penalty Zone at midnight.
          </span>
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
        <div className="subtab-bar" style={{ marginBottom: 0, flexWrap: 'wrap', gap: '4px' }}>
          <button
            onClick={() => setActiveTab('daily')}
            className={`subtab-btn ${activeTab === 'daily' ? 'active' : ''}`}
            style={{ minHeight: '38px', padding: '6px 12px', fontSize: '0.72rem' }}
          >
            DAILY ({dailyQuests.filter((q) => !q.completed).length})
          </button>
          <button
            onClick={() => setActiveTab('one-time')}
            className={`subtab-btn ${activeTab === 'one-time' ? 'active' : ''}`}
            style={{ minHeight: '38px', padding: '6px 12px', fontSize: '0.72rem' }}
          >
            ONE-TIME ({quests.filter((q) => q.type === 'one-time' && !q.completed).length})
          </button>
          <button
            onClick={() => setActiveTab('planner')}
            className={`subtab-btn ${activeTab === 'planner' ? 'active' : ''}`}
            style={{ minHeight: '38px', padding: '6px 12px', fontSize: '0.72rem' }}
          >
            PLANNER
          </button>
          <button
            onClick={() => setActiveTab('cleared')}
            className={`subtab-btn ${activeTab === 'cleared' ? 'active' : ''}`}
            style={{ minHeight: '38px', padding: '6px 12px', fontSize: '0.72rem' }}
          >
            CLEARED ({quests.filter((q) => q.completed).length})
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`subtab-btn ${activeTab === 'all' ? 'active' : ''}`}
            style={{ minHeight: '38px', padding: '6px 12px', fontSize: '0.72rem' }}
          >
            ALL ({quests.length})
          </button>
        </div>

        <button
          onClick={() => handleOpenCreateModal()}
          className="btn-cyber-primary"
          style={{ minHeight: '38px', padding: '6px 14px', fontSize: '0.75rem' }}
        >
          <Plus size={15} />
          + NEW QUEST
        </button>
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '12px' }}>
        {(['ALL', 'Body', 'Mind', 'Work', 'Custom'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className="quest-touch-btn"
            style={{
              padding: '6px 10px',
              borderRadius: '16px',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.7rem',
              fontWeight: 700,
              background: selectedCategory === cat ? 'rgba(0, 242, 255, 0.15)' : 'rgba(0, 0, 0, 0.4)',
              color: selectedCategory === cat ? 'var(--cyan-primary)' : 'var(--text-dim)',
              border: selectedCategory === cat ? '1px solid var(--cyan-primary)' : '1px solid var(--border-dim)',
              whiteSpace: 'nowrap',
              minHeight: '32px',
            }}
          >
            {cat !== 'ALL' && <span style={{ marginRight: '4px' }}>{CATEGORY_ICONS[cat]}</span>}
            {cat.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Quests List or Monthly Planner */}
      {activeTab === 'planner' ? (
        <MonthlyPlannerPanel
          quests={quests}
          onScheduleDate={(dateStr) => handleOpenCreateModal(dateStr)}
          onCompleteQuest={handleCompleteQuest}
        />
      ) : (
      <div>
        {visibleQuests.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', fontFamily: 'var(--font-mono)' }}>
            <ListTodo size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 10px' }} />
            <h3 style={{ color: '#fff', fontSize: '0.9rem' }}>NO QUESTS IN THIS VIEW</h3>
            <p style={{ color: 'var(--text-dim)', fontSize: '0.75rem', marginTop: '4px' }}>
              Create a new objective or adjust category filters above.
            </p>
          </div>
        ) : (
          visibleQuests.map((quest) => {
            const hasPenalty = isQuestMissedYesterday(quest);
            const isGlowing = glowingQuestId === quest.id;
            const isFloating = floatingXp?.questId === quest.id;
            const streakBonus = Math.min(25, (quest.streak || 0) * 5);

            const overallIndex = sortedQuests.findIndex((q) => q.id === quest.id);
            const canMoveUp = overallIndex > 0;
            const canMoveDown = overallIndex < sortedQuests.length - 1;

            return (
              <div
                key={quest.id}
                className={`cyber-panel ${quest.completed ? 'opacity-70 bg-emerald-950/10 border-emerald-500/20' : ''} ${
                  isGlowing ? 'quest-card-glow' : ''
                }`}
                style={{
                  position: 'relative',
                  marginBottom: '10px',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                {/* Floating XP Indicator on claim */}
                {isFloating && floatingXp && (
                  <div className="floating-xp-indicator">
                    +{floatingXp.amount} XP
                  </div>
                )}

                {/* Card Header: Tags & Metadata on Left, Actions & Reorder on Right */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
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
                        {quest.streak}D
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

                  {/* Reorder and Edit/Delete controls */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                    <button
                      onClick={() => reorderQuest(quest.id, 'up')}
                      disabled={!canMoveUp}
                      className="quest-touch-btn"
                      style={{ height: '32px', minHeight: '32px', width: '28px', minWidth: '28px', padding: 0, opacity: canMoveUp ? 0.8 : 0.2 }}
                      aria-label={`Move quest ${quest.title} up`}
                      title="Move up"
                    >
                      <ChevronUp size={15} />
                    </button>
                    <button
                      onClick={() => reorderQuest(quest.id, 'down')}
                      disabled={!canMoveDown}
                      className="quest-touch-btn"
                      style={{ height: '32px', minHeight: '32px', width: '28px', minWidth: '28px', padding: 0, opacity: canMoveDown ? 0.8 : 0.2 }}
                      aria-label={`Move quest ${quest.title} down`}
                      title="Move down"
                    >
                      <ChevronDown size={15} />
                    </button>

                    <button
                      onClick={() => handleOpenEditModal(quest)}
                      className="quest-touch-btn"
                      style={{ height: '32px', minHeight: '32px', width: '28px', minWidth: '28px', padding: 0, color: 'var(--cyan-primary)' }}
                      aria-label={`Edit quest ${quest.title}`}
                      title="Edit Quest"
                    >
                      <Edit3 size={13} />
                    </button>

                    <button
                      onClick={() => removeQuest(quest.id)}
                      className="quest-touch-btn"
                      style={{ height: '32px', minHeight: '32px', width: '28px', minWidth: '28px', padding: 0, color: 'var(--crimson-accent)' }}
                      aria-label={`Abandon quest ${quest.title}`}
                      title="Abandon Quest"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Card Body: Quest Title & Description */}
                <div>
                  <h4
                    style={{
                      fontSize: '0.96rem',
                      fontWeight: 700,
                      color: quest.completed ? 'var(--text-muted)' : '#fff',
                      textDecoration: quest.completed ? 'line-through' : 'none',
                      lineHeight: 1.35,
                    }}
                  >
                    {quest.title}
                  </h4>

                  {quest.description && (
                    <p
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.74rem',
                        color: 'var(--text-dim)',
                        marginTop: '3px',
                        lineHeight: 1.4,
                      }}
                    >
                      {quest.description}
                    </p>
                  )}

                  {(quest.scheduledDate || quest.reminderTime || quest.linkedAction) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      {quest.scheduledDate && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', padding: '2px 6px', borderRadius: 4, background: 'rgba(255,255,255,0.04)' }}>
                          <Calendar size={11} /> {quest.scheduledDate}
                        </span>
                      )}
                      {quest.reminderTime && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontFamily: 'var(--font-mono)', color: '#fcd34d', padding: '2px 6px', borderRadius: 4, background: 'rgba(251,191,36,0.08)' }}>
                          <Clock size={11} /> {quest.reminderTime}
                        </span>
                      )}
                      {quest.linkedAction && !quest.completed && (
                        <button
                          type="button"
                          onClick={() => handleLaunchLinkedAction(quest.linkedAction!)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--cyan-primary)', padding: '2px 8px', borderRadius: 4, background: 'rgba(0,242,255,0.1)', border: '1px solid rgba(0,242,255,0.3)', cursor: 'pointer' }}
                        >
                          <ExternalLink size={11} /> {quest.linkedAction.label}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer: Reward & Claim Button */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '6px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--cyan-primary)', fontWeight: 800 }}>
                    +{quest.xpReward} EXP
                    {quest.type === 'daily' && streakBonus > 0 && (
                      <span style={{ color: 'var(--amber-gold)', marginLeft: '4px', fontSize: '0.7rem' }}>
                        (+{streakBonus}% streak)
                      </span>
                    )}
                  </div>

                  {!quest.completed ? (
                    <button
                      onClick={() => handleCompleteQuest(quest)}
                      className="btn-cyber-primary"
                      style={{ minHeight: '38px', padding: '6px 16px', fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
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
                        gap: '5px',
                        padding: '4px 10px',
                        borderRadius: '4px',
                        background: 'rgba(16,185,129,0.12)',
                        color: 'var(--emerald-green)',
                        border: '1px solid rgba(16,185,129,0.3)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                      }}
                    >
                      <CheckCircle size={13} /> CLEARED
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
      )}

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
                      minHeight: '44px',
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
                      minHeight: '44px',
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
                        minHeight: '40px',
                      }}
                    >
                      <span style={{ marginRight: '3px' }}>{CATEGORY_ICONS[cat]}</span>
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Schedule, Reminder & Training Link */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', color: 'var(--text-dim)', marginBottom: 4, fontSize: '0.72rem' }}>
                    PLANNER DATE
                  </label>
                  <input
                    type="date"
                    value={formScheduledDate}
                    onChange={(e) => setFormScheduledDate(e.target.value)}
                    className="quest-sheet-input"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'var(--text-dim)', marginBottom: 4, fontSize: '0.72rem' }}>
                    REMINDER TIME
                  </label>
                  <input
                    type="time"
                    value={formReminderTime}
                    onChange={(e) => setFormReminderTime(e.target.value)}
                    className="quest-sheet-input"
                  />
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', color: 'var(--text-dim)', marginBottom: 4, fontSize: '0.72rem' }}>
                  LINK TRAINING ACTION (OPTIONAL)
                </label>
                <select
                  value={formLinkPreset}
                  onChange={(e) => setFormLinkPreset(e.target.value as 'none' | 'workout' | 'camera_pushup' | 'martial')}
                  className="quest-sheet-input"
                >
                  <option value="none">None (Standalone task)</option>
                  <option value="workout">Gate Workout (/missions)</option>
                  <option value="camera_pushup">Camera Push-Ups (/missions/camera)</option>
                  <option value="martial">Martial Arts Practice (/martial)</option>
                </select>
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
                        minHeight: '44px',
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
