'use client';

import React, { useState } from 'react';
import { Friendship } from '../contracts';
import { UserPlus, Check, X, Users, UserCheck } from 'lucide-react';

interface FriendsPanelProps {
  friends: Friendship[];
  pendingRequests: Friendship[];
  onAddFriend: (hunterName: string) => Promise<void>;
  onRespond: (requestId: string, accept: boolean) => Promise<void>;
}

export const FriendsPanel: React.FC<FriendsPanelProps> = ({
  friends,
  pendingRequests,
  onAddFriend,
  onRespond,
}) => {
  const [hunterInput, setHunterInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hunterInput.trim() || loading) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      await onAddFriend(hunterInput.trim());
      setStatusMsg(`Request sent to ${hunterInput.trim()}`);
      setHunterInput('');
    } catch {
      setStatusMsg('Failed to send request. Check hunter name.');
    } finally {
      setLoading(false);
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  return (
    <div className="ar-form">
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          value={hunterInput}
          onChange={(e) => setHunterInput(e.target.value)}
          placeholder="Hunter codename..."
          className="ar-input"
          required
        />
        <button type="submit" disabled={loading} className="ar-issue-btn">
          <UserPlus size={14} />
          <span>Add</span>
        </button>
      </form>

      {statusMsg && <div className="ar-card-rules" style={{ color: '#00f2ff', textAlign: 'center' }}>{statusMsg}</div>}

      {pendingRequests.length > 0 && (
        <div className="ar-card">
          <div className="ar-section-label">Pending Requests ({pendingRequests.length})</div>
          {pendingRequests.map((req) => (
            <div key={req.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="ar-hunter-name">{req.friendProfile?.hunterName || 'Hunter'}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" onClick={() => onRespond(req.id, true)} className="ar-btn-ghost" title="Accept">
                  <Check size={14} />
                </button>
                <button type="button" onClick={() => onRespond(req.id, false)} className="ar-btn-ghost" title="Decline">
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="ar-section-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <Users size={14} />
        <span>Hunter Guild Allies ({friends.length})</span>
      </div>

      {friends.length === 0 ? (
        <div className="ar-card" style={{ textAlign: 'center' }}>
          <div className="ar-subtext">No allies connected yet. Invite friends by codename above.</div>
        </div>
      ) : (
        friends.map((f) => (
          <div key={f.id} className="ar-card" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="ar-shield-box">
                <UserCheck size={15} />
              </div>
              <div>
                <div className="ar-hunter-name">{f.friendProfile?.hunterName || 'Ally'}</div>
                <div className="ar-subtext">
                  Level {f.friendProfile?.level || 1} · Rank {f.friendProfile?.rank || 'E'}
                </div>
              </div>
            </div>
            <span className="ar-cat-pill">Allied</span>
          </div>
        ))
      )}
    </div>
  );
};
