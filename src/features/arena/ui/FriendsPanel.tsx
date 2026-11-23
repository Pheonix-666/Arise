'use client';

import React, { useState } from 'react';
import { Friendship } from '@/features/social/contracts';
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
      setStatusMsg(`Request sent to ${hunterInput.trim()}!`);
      setHunterInput('');
    } catch {
      setStatusMsg('Failed to send request. Check hunter name.');
    } finally {
      setLoading(false);
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  return (
    <div className="space-y-4">
      {/* Add Hunter Input */}
      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={hunterInput}
          onChange={(e) => setHunterInput(e.target.value)}
          placeholder="Hunter codename..."
          className="flex-1 px-3 py-2.5 bg-black/60 border border-slate-700/80 rounded-xl text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400"
          required
        />
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1.5 px-4 min-h-[44px] bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold rounded-xl border border-cyan-500/30 text-xs transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Add
        </button>
      </form>

      {statusMsg && (
        <div className="text-[11px] font-mono text-cyan-300 bg-cyan-950/60 p-2 rounded-lg border border-cyan-500/30 text-center">
          {statusMsg}
        </div>
      )}

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <div className="p-3 bg-amber-950/30 border border-amber-500/30 rounded-xl space-y-2">
          <div className="text-[10px] uppercase font-mono font-bold tracking-wider text-amber-300">
            Pending Hunter Invocations ({pendingRequests.length})
          </div>
          {pendingRequests.map((req) => (
            <div key={req.id} className="flex items-center justify-between text-xs text-slate-200">
              <span className="font-semibold">{req.friendProfile?.hunterName || 'Hunter'}</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => onRespond(req.id, true)}
                  className="p-1.5 rounded-lg bg-emerald-950 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-900"
                  title="Accept"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onRespond(req.id, false)}
                  className="p-1.5 rounded-lg bg-rose-950 text-rose-300 border border-rose-500/40 hover:bg-rose-900"
                  title="Decline"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Friends Roster */}
      <div className="space-y-2">
        <div className="text-[11px] uppercase font-mono font-bold tracking-wider text-slate-400 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          Hunter Guild Allies ({friends.length})
        </div>

        {friends.length === 0 ? (
          <div className="text-center p-4 bg-void-darker/40 border border-slate-800 rounded-xl text-xs text-slate-400 font-mono">
            No hunter allies connected yet. Invite friends by codename above.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            {friends.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between p-3 bg-slate-900/60 border border-slate-800 rounded-xl"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-100">
                      {f.friendProfile?.hunterName || 'Ally'}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Level {f.friendProfile?.level || 1} • Rank {f.friendProfile?.rank || 'E'}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  Allied
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
