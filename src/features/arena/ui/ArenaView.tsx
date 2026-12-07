'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { Challenge, FeedPost, calculateChallengeProgress } from '../contracts';
import { RecapModal, ShowcaseSheet } from '@/features/showcase';
import { ShowcaseEvent } from '@/features/showcase/contracts';
import { HunterProfileModal } from './HunterProfileModal';
import { HunterFeedPanel } from './HunterFeedPanel';
import { GuildsPanel } from './GuildsPanel';
import { CreateChallengeModal } from './CreateChallengeModal';
import { ChallengeLeaderboardModal } from './ChallengeLeaderboardModal';
import { Activity, BarChart2, Swords, Trophy, Users, Shield, Plus, Wifi, WifiOff, Bell, Gift, CheckCircle2 } from 'lucide-react';
import './arena.css';

export const ArenaView: React.FC = () => {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const hunterProfile = useStore((s) => s.social.hunterProfile);
  const friends = useStore((s) => s.social.friends);
  const pendingRequests = useStore((s) => s.social.pendingRequests);
  const challenges = useStore((s) => s.social.challenges);
  const leaderboards = useStore((s) => s.social.leaderboards);
  const feedPosts = useStore((s) => s.social.feedPosts);
  const guilds = useStore((s) => s.social.guilds);
  const followingIds = useStore((s) => s.social.followingIds);
  const streakDays = useStore((s) => s.fitnessProfile.currentStreak);
  const isOnline = useStore((s) => s.social.isOnline);

  const loadSocialData = useStore((s) => s.social.loadSocialData);
  const setHunterProfile = useStore((s) => s.social.setHunterProfile);
  const sendFriendRequest = useStore((s) => s.social.sendFriendRequest);
  const respondToFriendRequest = useStore((s) => s.social.respondToFriendRequest);
  const createChallenge = useStore((s) => s.social.createChallenge);
  const logChallengeProgress = useStore((s) => s.social.logChallengeProgress);
  const loadLeaderboard = useStore((s) => s.social.loadLeaderboard);
  const publishFeedPost = useStore((s) => s.social.publishFeedPost);
  const toggleRespect = useStore((s) => s.social.toggleRespect);
  const addFeedComment = useStore((s) => s.social.addFeedComment);
  const toggleFollowHunter = useStore((s) => s.social.toggleFollowHunter);
  const createGuild = useStore((s) => s.social.createGuild);
  const joinLeaveGuild = useStore((s) => s.social.joinLeaveGuild);
  const contributeGuildProgress = useStore((s) => s.social.contributeGuildProgress);

  const [activeTab, setActiveTab] = useState<'feed' | 'challenges' | 'guilds'>('feed');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [recapModalOpen, setRecapModalOpen] = useState(false);
  const [shareEvent, setShareEvent] = useState<ShowcaseEvent | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [viewingLbChallenge, setViewingLbChallenge] = useState<Challenge | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    loadSocialData();
  }, [loadSocialData]);

  const userId = hunterProfile?.id || user.uid || 'guest_user';
  const currentHunterName = hunterProfile?.hunterName || user.displayName || 'Hunter';

  const isCameraSupported = (ch: Challenge) =>
    ['push_up', 'squat', 'sit_up'].includes(ch.exercise) && (ch.mode === 'timed' || ch.mode === 'max');

  const handleStartChallenge = (ch: Challenge) => {
    if (isCameraSupported(ch)) {
      router.push(`/missions/camera?exerciseId=${ch.exercise}&challengeId=${ch.id}&ranked=true`);
    } else {
      const res = logChallengeProgress(ch.id, ch.exercise === 'push_up' ? 10 : 1);
      if (res.completedNow) {
        setNotice(`Challenge completed! +${res.xpEarned} XP awarded.`);
      } else {
        setNotice(`Progress updated (${res.newCount}/${ch.targetCount || 1}).`);
      }
      setTimeout(() => setNotice(null), 3000);
    }
  };

  const handleOpenLeaderboard = async (ch: Challenge) => {
    setViewingLbChallenge(ch);
    await loadLeaderboard(ch.id);
  };

  const incompleteActiveCount = challenges.filter((ch) => {
    const cur = ch.participantProgress?.[userId] ?? 0;
    return cur < (ch.targetCount ?? 1);
  }).length;

  return (
    <div className="ar-container">
      {/* Hunter Status Banner */}
      <div className="ar-banner">
        <div className="ar-banner-left">
          <div className="ar-shield-box">
            <Shield size={16} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="ar-hunter-name">{currentHunterName}</span>
              <span className="ar-rank-pill">{user.rank}-RANK</span>
            </div>
            <div className="ar-subtext">Challenge Arena &amp; Guild</div>
          </div>
        </div>

        <div className="ar-banner-actions">
          <button
            type="button"
            onClick={() => setRecapModalOpen(true)}
            className="ar-btn-ghost"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#00f2ff', borderColor: 'rgba(0,242,255,0.35)' }}
          >
            <BarChart2 size={14} />
            <span>Recap</span>
          </button>
          <button type="button" onClick={() => setProfileModalOpen(true)} className="ar-btn-ghost">
            Edit
          </button>
          <div
            className={`ar-net-badge ${isOnline ? 'is-online' : ''}`}
            title={isOnline ? 'Network Synchronized' : 'Offline Mode (Local Storage)'}
          >
            {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
          </div>
        </div>
      </div>

      {/* Arena SubNav Tabs */}
      <div className="ar-tabs ar-tabs-3">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className={`ar-tab ${activeTab === 'feed' ? 'is-active' : ''}`}
        >
          <Activity size={15} />
          <span>Feed ({feedPosts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('challenges')}
          className={`ar-tab ${activeTab === 'challenges' ? 'is-active' : ''}`}
        >
          <Swords size={15} />
          <span>Trials ({challenges.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('guilds')}
          className={`ar-tab ${activeTab === 'guilds' ? 'is-active' : ''}`}
        >
          <Users size={15} />
          <span>Guilds ({guilds.length})</span>
        </button>
      </div>

      {notice && (
        <div className="ar-reminder-bar" style={{ borderColor: 'rgba(0,242,255,0.4)', color: '#00f2ff', background: 'rgba(0,242,255,0.1)' }}>
          <span>{notice}</span>
        </div>
      )}

      {/* Accountability Reminder */}
      {activeTab === 'challenges' && incompleteActiveCount > 0 && (
        <div className="ar-reminder-bar">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Bell size={14} /> Accountability check: {incompleteActiveCount} active challenge{incompleteActiveCount > 1 ? 's' : ''} waiting today
          </span>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'feed' ? (
        <HunterFeedPanel
          posts={feedPosts}
          followingIds={followingIds}
          currentUserId={userId}
          currentHunterName={currentHunterName}
          currentHunterRank={user.rank}
          currentHunterLevel={user.level}
          currentStreakDays={streakDays}
          onPublishPost={publishFeedPost}
          onToggleRespect={toggleRespect}
          onAddComment={addFeedComment}
          onToggleFollow={toggleFollowHunter}
          onSharePost={(post: FeedPost) => {
            setShareEvent({
              id: `feed_${post.id}`,
              type: post.type === 'pr' ? 'pr' : 'weekClear',
              timestamp: new Date(post.createdAt).getTime() || Date.now(),
              date: post.createdAt.slice(0, 10),
              hunterName: post.authorName,
              rank: post.authorRank,
              level: post.authorLevel,
              verification: post.verification,
              streakDays: post.streakDays,
              xpEarned: post.xpEarned,
              payload:
                post.type === 'pr'
                  ? {
                      exerciseId: post.id,
                      exerciseName: post.title,
                      weight: 0,
                      reps: 1,
                      isBodyweight: true,
                    }
                  : {
                      weekNumber: 1,
                      programName: post.title,
                      totalXpEarned: post.xpEarned,
                    },
            });
          }}
        />
      ) : activeTab === 'challenges' ? (
        <>
          <div className="ar-section-row">
            <span className="ar-section-label">Active Trials &amp; Bets</span>
            <button type="button" onClick={() => setCreateModalOpen(true)} className="ar-issue-btn">
              <Plus size={14} />
              <span>Issue Challenge</span>
            </button>
          </div>

          {challenges.length === 0 ? (
            <div className="ar-card" style={{ textAlign: 'center', padding: 24 }}>
              <div className="ar-subtext">No active challenges yet. Issue a challenge to compete.</div>
            </div>
          ) : (
            challenges.map((ch) => {
              const myCount = ch.participantProgress?.[userId] ?? 0;
              const prog = calculateChallengeProgress(myCount, ch.targetCount);
              const cameraMode = isCameraSupported(ch);
              const daysLeft = Math.max(
                1,
                Math.ceil((new Date(ch.endsAt).getTime() - Date.now()) / 86400000)
              );

              return (
                <div key={ch.id} className="ar-card">
                  <div className="ar-card-head">
                    <div>
                      <span className="ar-cat-pill">
                        {(ch.category || 'fitness').toUpperCase()} · {ch.mode.toUpperCase()}
                      </span>
                      <h3 className="ar-card-title">
                        {ch.title || `${ch.exercise.replace('_', ' ')} Trial`}
                      </h3>
                    </div>
                    <span className="ar-subtext">{daysLeft}d left</span>
                  </div>

                  {ch.rules && <div className="ar-card-rules">{ch.rules}</div>}

                  {ch.stake && (
                    <div className="ar-stake-chip">
                      <Gift size={13} />
                      <span>Friendly bet: {ch.stake}</span>
                    </div>
                  )}

                  {ch.targetCount && (
                    <div className="ar-progress-box">
                      <div className="ar-progress-meta">
                        <span>Your progress</span>
                        <span>
                          {prog.current} / {prog.target} ({prog.percent}%)
                        </span>
                      </div>
                      <div className="ar-progress-track">
                        <div className="ar-progress-fill" style={{ width: `${prog.percent}%` }} />
                      </div>
                    </div>
                  )}

                  <div className="ar-card-footer">
                    <button type="button" onClick={() => handleOpenLeaderboard(ch)} className="ar-lb-btn">
                      <Trophy size={14} />
                      <span>Rankings</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartChallenge(ch)}
                      className="ar-action-btn"
                      style={prog.isCompleted ? { background: '#10b981' } : undefined}
                    >
                      {prog.isCompleted ? (
                        <>
                          <CheckCircle2 size={14} />
                          <span>Completed</span>
                        </>
                      ) : cameraMode ? (
                        <>
                          <Swords size={14} />
                          <span>Engage Optical</span>
                        </>
                      ) : (
                        <>
                          <Plus size={14} />
                          <span>{ch.exercise === 'push_up' ? '+10 Reps' : '+1 Progress'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </>
      ) : (
        <GuildsPanel
          guilds={guilds}
          friends={friends}
          pendingRequests={pendingRequests}
          onCreateGuild={createGuild}
          onJoinLeaveGuild={joinLeaveGuild}
          onContributeGuild={contributeGuildProgress}
          onAddFriend={sendFriendRequest}
          onRespondFriend={respondToFriendRequest}
        />
      )}

      <HunterProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        currentProfile={hunterProfile}
        defaultName={user.displayName}
        defaultLevel={user.level}
        defaultRank={user.rank}
        onSave={(newName) => {
          setHunterProfile({
            ...hunterProfile,
            id: user.uid,
            hunterName: newName,
            level: user.level,
            rank: user.rank,
            totalXp: user.xp,
          });
        }}
        onSaveDetails={(details) => {
          setHunterProfile({
            id: user.uid,
            hunterName: details.hunterName,
            level: user.level,
            rank: user.rank,
            totalXp: user.xp,
            specialty: details.specialty,
            bio: details.bio,
            isPublic: details.isPublic,
          });
        }}
      />

      <RecapModal isOpen={recapModalOpen} onClose={() => setRecapModalOpen(false)} />

      <ShowcaseSheet
        isOpen={Boolean(shareEvent)}
        onClose={() => setShareEvent(null)}
        event={shareEvent}
      />

      <CreateChallengeModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        creatorId={userId}
        onCreate={createChallenge}
      />

      {viewingLbChallenge && (
        <ChallengeLeaderboardModal
          isOpen={Boolean(viewingLbChallenge)}
          onClose={() => setViewingLbChallenge(null)}
          challengeTitle={viewingLbChallenge.title || `${viewingLbChallenge.exercise.replace('_', ' ').toUpperCase()} TRIAL`}
          entries={leaderboards[viewingLbChallenge.id] || []}
        />
      )}
    </div>
  );
};
