'use client';

import React, { useMemo, useState } from 'react';
import {
  FeedFilter,
  FeedPost,
  FeedPostType,
  filterFeedPosts,
} from '../contracts';
import { HunterRank } from '@/types';
import {
  Camera,
  CheckCircle2,
  ClipboardEdit,
  Flame,
  MessageSquare,
  Plus,
  Send,
  Share2,
  Zap,
} from 'lucide-react';

interface HunterFeedPanelProps {
  posts: FeedPost[];
  followingIds: string[];
  currentUserId: string;
  currentHunterName: string;
  currentHunterRank: HunterRank;
  currentHunterLevel: number;
  currentStreakDays: number;
  onPublishPost: (
    post: Omit<FeedPost, 'id' | 'respectCount' | 'respectedByMe' | 'comments' | 'createdAt'>
  ) => void;
  onToggleRespect: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onToggleFollow: (authorId: string) => void;
  onSharePost: (post: FeedPost) => void;
}

const POST_TYPES: { id: FeedPostType; label: string }[] = [
  { id: 'workout', label: 'Workout' },
  { id: 'pr', label: 'Personal Record' },
  { id: 'martial', label: 'Martial Arts' },
  { id: 'quest', label: 'Quest Clear' },
  { id: 'achievement', label: 'Achievement' },
];

export const HunterFeedPanel: React.FC<HunterFeedPanelProps> = ({
  posts,
  followingIds,
  currentUserId,
  currentHunterName,
  currentHunterRank,
  currentHunterLevel,
  currentStreakDays,
  onPublishPost,
  onToggleRespect,
  onAddComment,
  onToggleFollow,
  onSharePost,
}) => {
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [showComposer, setShowComposer] = useState(false);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Composer state
  const [postType, setPostType] = useState<FeedPostType>('workout');
  const [title, setTitle] = useState('');
  const [metricLabel, setMetricLabel] = useState('');
  const [summary, setSummary] = useState('');
  const [verification, setVerification] = useState<'camera' | 'manual'>('camera');

  const visiblePosts = useMemo(
    () => filterFeedPosts(posts, filter, followingIds),
    [posts, filter, followingIds]
  );

  const followingSet = useMemo(() => new Set(followingIds), [followingIds]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const baseXp = verification === 'camera' ? 140 : 85;
    onPublishPost({
      authorId: currentUserId,
      authorName: currentHunterName,
      authorRank: currentHunterRank,
      authorLevel: currentHunterLevel,
      type: postType,
      title: title.trim(),
      summary: summary.trim() || 'Session logged to the Hunter Network.',
      metricLabel: metricLabel.trim() || (verification === 'camera' ? 'Optical Tracked Set' : 'Logged Session'),
      xpEarned: baseXp,
      verification,
      streakDays: currentStreakDays > 0 ? currentStreakDays : undefined,
    });
    setTitle('');
    setMetricLabel('');
    setSummary('');
    setShowComposer(false);
  };

  const handleCommentSubmit = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;
    onAddComment(postId, text);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="ar-section-row">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(
            [
              { id: 'all', label: `All (${posts.length})` },
              { id: 'following', label: `Following` },
              { id: 'verified', label: `Camera Verified` },
            ] as { id: FeedFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`ar-follow-btn ${filter === f.id ? 'is-following' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowComposer((v) => !v)}
          className="ar-issue-btn"
          style={{ minHeight: 38 }}
        >
          <Plus size={14} />
          <span>{showComposer ? 'Close' : 'Post Log'}</span>
        </button>
      </div>

      {showComposer && (
        <form onSubmit={handlePublish} className="ar-card">
          <div className="ar-section-label">Share Real-World Progress</div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {POST_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPostType(t.id)}
                className={`ar-follow-btn ${postType === t.id ? 'is-following' : ''}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div>
            <label className="ar-label">Headline</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 40 Push-Ups PR or Shadowboxing 3 Rounds"
              className="ar-input"
              required
            />
          </div>

          <div>
            <label className="ar-label">Performance Metric</label>
            <input
              type="text"
              value={metricLabel}
              onChange={(e) => setMetricLabel(e.target.value)}
              placeholder="e.g. 40 reps · 94% confidence"
              className="ar-input"
            />
          </div>

          <div>
            <label className="ar-label">Notes</label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="How did the session feel?"
              className="ar-input"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              onClick={() => setVerification('camera')}
              className={`ar-tab ${verification === 'camera' ? 'is-active' : ''}`}
              style={{ fontSize: 11 }}
            >
              <Camera size={14} />
              <span>Camera (1.0× XP)</span>
            </button>
            <button
              type="button"
              onClick={() => setVerification('manual')}
              className={`ar-tab ${verification === 'manual' ? 'is-active' : ''}`}
              style={{ fontSize: 11 }}
            >
              <ClipboardEdit size={14} />
              <span>Manual (0.6× XP)</span>
            </button>
          </div>

          <button type="submit" className="ar-action-btn" style={{ justifyContent: 'center' }}>
            <Send size={14} />
            <span>Publish to Feed</span>
          </button>
        </form>
      )}

      {visiblePosts.length === 0 ? (
        <div className="ar-card" style={{ textAlign: 'center', padding: 24 }}>
          <div className="ar-subtext">
            {filter === 'following'
              ? 'Follow hunters in the feed to see their activity here.'
              : 'No matching feed posts yet.'}
          </div>
        </div>
      ) : (
        visiblePosts.map((post) => {
          const isMine = post.authorId === currentUserId;
          const isFollowing = followingSet.has(post.authorId);
          const isVerified = post.verification === 'camera';
          const commentsOpen = openCommentsId === post.id;

          return (
            <article key={post.id} className="ar-card">
              <div className="ar-card-head">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="ar-hunter-name">{post.authorName}</span>
                    <span className="ar-rank-pill">
                      {post.authorRank}-RANK · Lv.{post.authorLevel}
                    </span>
                    <span className="ar-cat-pill">{post.type}</span>
                  </div>
                </div>

                {!isMine && (
                  <button
                    type="button"
                    onClick={() => onToggleFollow(post.authorId)}
                    className={`ar-follow-btn ${isFollowing ? 'is-following' : ''}`}
                  >
                    {isFollowing ? 'Following' : '+ Follow'}
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span className={`ar-proof-badge ${isVerified ? 'is-verified' : 'is-manual'}`}>
                  {isVerified ? <CheckCircle2 size={12} /> : <ClipboardEdit size={12} />}
                  <span>
                    {isVerified ? 'Camera Verified · 1.0× XP' : 'Manual Log · 0.6× XP'}
                  </span>
                </span>

                {post.streakDays && post.streakDays > 0 && (
                  <span className="ar-subtext" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#fbbf24' }}>
                    <Flame size={12} />
                    {post.streakDays}d streak
                  </span>
                )}
              </div>

              <div>
                <h3 className="ar-card-title" style={{ marginTop: 0 }}>{post.title}</h3>
                <p className="ar-card-rules" style={{ marginTop: 4 }}>{post.summary}</p>
              </div>

              <div className="ar-feed-metric">
                <span>{post.metricLabel}</span>
                <span style={{ color: '#00f2ff', fontWeight: 700 }}>+{post.xpEarned} XP</span>
              </div>

              <div className="ar-feed-actions">
                <button
                  type="button"
                  onClick={() => onToggleRespect(post.id)}
                  className={`ar-respect-btn ${post.respectedByMe ? 'is-active' : ''}`}
                >
                  <Zap size={14} />
                  <span>Respect ({post.respectCount})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOpenCommentsId(commentsOpen ? null : post.id)}
                  className="ar-respect-btn"
                >
                  <MessageSquare size={14} />
                  <span>Comment ({post.comments.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSharePost(post)}
                  className="ar-respect-btn"
                  style={{ marginLeft: 'auto' }}
                >
                  <Share2 size={14} />
                  <span>Share Card</span>
                </button>
              </div>

              {commentsOpen && (
                <div className="ar-comment-list">
                  {post.comments.map((c) => (
                    <div key={c.id} className="ar-comment-item">
                      <strong style={{ color: '#00f2ff' }}>
                        {c.authorName} [{c.authorRank}]
                      </strong>{' '}
                      {c.text}
                    </div>
                  ))}
                  <form onSubmit={(e) => handleCommentSubmit(post.id, e)} className="ar-comment-row">
                    <input
                      type="text"
                      value={commentDrafts[post.id] || ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder="Drop encouragement or form note..."
                      className="ar-input"
                      style={{ flex: 1, padding: '8px 10px', fontSize: 12 }}
                    />
                    <button type="submit" className="ar-btn-ghost">
                      Send
                    </button>
                  </form>
                </div>
              )}
            </article>
          );
        })
      )}
    </div>
  );
};
