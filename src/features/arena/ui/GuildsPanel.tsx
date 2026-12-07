'use client';

import React, { useMemo, useState } from 'react';
import {
  Friendship,
  Guild,
  calculateChallengeProgress,
  rankGuilds,
} from '../contracts';
import { FriendsPanel } from './FriendsPanel';
import { Award, CheckCircle2, Plus, Shield, Trophy, Users } from 'lucide-react';

interface GuildsPanelProps {
  guilds: Guild[];
  friends: Friendship[];
  pendingRequests: Friendship[];
  onCreateGuild: (
    data: Pick<Guild, 'name' | 'motto' | 'focus' | 'weeklyTargetSessions' | 'collectiveReward'>
  ) => void;
  onJoinLeaveGuild: (guildId: string) => void;
  onContributeGuild: (guildId: string) => { xpEarned: number; goalCompletedNow: boolean };
  onAddFriend: (hunterName: string) => Promise<void>;
  onRespondFriend: (requestId: string, accept: boolean) => Promise<void>;
}

export const GuildsPanel: React.FC<GuildsPanelProps> = ({
  guilds,
  friends,
  pendingRequests,
  onCreateGuild,
  onJoinLeaveGuild,
  onContributeGuild,
  onAddFriend,
  onRespondFriend,
}) => {
  const [subView, setSubView] = useState<'guilds' | 'allies'>('guilds');
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [motto, setMotto] = useState('');
  const [focus, setFocus] = useState<Guild['focus']>('hybrid');
  const [weeklyTargetSessions, setWeeklyTargetSessions] = useState(25);
  const [collectiveReward, setCollectiveReward] = useState('+250 Bonus Guild XP');
  const [notice, setNotice] = useState<string | null>(null);

  const rankedGuilds = useMemo(() => rankGuilds(guilds), [guilds]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateGuild({
      name: name.trim(),
      motto: motto.trim() || 'Consistent daily training together.',
      focus,
      weeklyTargetSessions: Math.max(5, Number(weeklyTargetSessions) || 25),
      collectiveReward: collectiveReward.trim() || '+250 Bonus Guild XP',
    });
    setName('');
    setMotto('');
    setShowCreate(false);
  };

  const handleContribute = (guild: Guild) => {
    const res = onContributeGuild(guild.id);
    if (res.goalCompletedNow) {
      setNotice(`${guild.name} cleared weekly goal! +${res.xpEarned} XP claimed.`);
    } else {
      setNotice(`Logged +1 session for ${guild.name}.`);
    }
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="ar-section-row">
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            onClick={() => setSubView('guilds')}
            className={`ar-follow-btn ${subView === 'guilds' ? 'is-following' : ''}`}
          >
            Guilds &amp; Leaderboards ({guilds.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('allies')}
            className={`ar-follow-btn ${subView === 'allies' ? 'is-following' : ''}`}
          >
            Allies ({friends.length})
          </button>
        </div>

        {subView === 'guilds' && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="ar-issue-btn"
            style={{ minHeight: 38 }}
          >
            <Plus size={14} />
            <span>{showCreate ? 'Close' : 'New Guild'}</span>
          </button>
        )}
      </div>

      {notice && (
        <div
          className="ar-reminder-bar"
          style={{ borderColor: 'rgba(52,211,153,0.45)', color: '#34d399', background: 'rgba(16,185,129,0.12)' }}
        >
          <span>{notice}</span>
        </div>
      )}

      {subView === 'allies' ? (
        <FriendsPanel
          friends={friends}
          pendingRequests={pendingRequests}
          onAddFriend={onAddFriend}
          onRespond={onRespondFriend}
        />
      ) : (
        <>
          {showCreate && (
            <form onSubmit={handleCreate} className="ar-card">
              <div className="ar-section-label">Found a Community Guild</div>
              <div>
                <label className="ar-label">Guild Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dawn Runners Collective"
                  className="ar-input"
                  required
                />
              </div>
              <div>
                <label className="ar-label">Motto</label>
                <input
                  type="text"
                  value={motto}
                  onChange={(e) => setMotto(e.target.value)}
                  placeholder="What drives this squad?"
                  className="ar-input"
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label className="ar-label">Primary Focus</label>
                  <select
                    value={focus}
                    onChange={(e) => setFocus(e.target.value as Guild['focus'])}
                    className="ar-input"
                  >
                    <option value="hybrid">Hybrid</option>
                    <option value="calisthenics">Calisthenics</option>
                    <option value="strength">Strength</option>
                    <option value="martial">Martial Arts</option>
                  </select>
                </div>
                <div>
                  <label className="ar-label">Weekly Sessions Goal</label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={weeklyTargetSessions}
                    onChange={(e) => setWeeklyTargetSessions(Number(e.target.value))}
                    className="ar-input"
                  />
                </div>
              </div>
              <div>
                <label className="ar-label">Collective Reward</label>
                <input
                  type="text"
                  value={collectiveReward}
                  onChange={(e) => setCollectiveReward(e.target.value)}
                  className="ar-input"
                />
              </div>
              <button type="submit" className="ar-action-btn" style={{ justifyContent: 'center' }}>
                <Shield size={14} />
                <span>Create Guild</span>
              </button>
            </form>
          )}

          {rankedGuilds.map((guild, index) => {
            const prog = calculateChallengeProgress(guild.weeklyProgress, guild.weeklyTargetSessions);
            return (
              <div key={guild.id} className="ar-card">
                <div className="ar-card-head">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span className="ar-guild-rank">#{index + 1}</span>
                      <span className="ar-cat-pill">{guild.focus}</span>
                      <span className="ar-subtext" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Users size={12} /> {guild.memberCount} members
                      </span>
                    </div>
                    <h3 className="ar-card-title">{guild.name}</h3>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div className="ar-subtext" style={{ color: '#00f2ff', fontWeight: 700 }}>
                      {guild.totalXp.toLocaleString()} XP
                    </div>
                  </div>
                </div>

                <div className="ar-card-rules">{guild.motto}</div>

                <div className="ar-progress-box">
                  <div className="ar-progress-meta">
                    <span>Weekly Group Challenge</span>
                    <span>
                      {prog.current} / {prog.target} sessions ({prog.percent}%)
                    </span>
                  </div>
                  <div className="ar-progress-track">
                    <div className="ar-progress-fill" style={{ width: `${prog.percent}%` }} />
                  </div>
                </div>

                <div className="ar-guild-reward">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Award size={13} color="#00f2ff" /> Reward: {guild.collectiveReward}
                  </span>
                </div>

                <div className="ar-card-footer">
                  <button
                    type="button"
                    onClick={() => onJoinLeaveGuild(guild.id)}
                    className={`ar-btn-ghost ${guild.joinedByMe ? 'is-joined' : ''}`}
                  >
                    {guild.joinedByMe ? 'Joined Guild' : 'Join Guild'}
                  </button>

                  {guild.joinedByMe ? (
                    <button
                      type="button"
                      onClick={() => handleContribute(guild)}
                      className="ar-action-btn"
                      style={prog.isCompleted ? { background: '#10b981' } : undefined}
                    >
                      {prog.isCompleted ? (
                        <>
                          <CheckCircle2 size={14} />
                          <span>Goal Cleared (+1)</span>
                        </>
                      ) : (
                        <>
                          <Trophy size={14} />
                          <span>Log +1 Session</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="ar-subtext">Join to contribute sessions</span>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
};
