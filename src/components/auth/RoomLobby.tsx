import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { KeyRound, Plus, LogOut, DoorOpen, Lock, Copy, Check } from 'lucide-react';
import { backend } from '../../lib/backend';
import { soundManager } from '../../lib/audio/soundManager';
import type { Room, UserProfile } from '../../types/cafe';

interface RoomLobbyProps {
  user: UserProfile;
  initialInviteCode?: string;
  onEnterRoom: (room: Room) => void;
  onSignOut: () => void;
}

export function RoomLobby({ user, initialInviteCode = '', onEnterRoom, onSignOut }: RoomLobbyProps) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [newRoomName, setNewRoomName] = useState(`${user.displayName}'s Midnight Café`);
  const [joinCode, setJoinCode] = useState(initialInviteCode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    backend
      .listMyRooms(user.id)
      .then((list) => {
        if (mounted) setRooms(list);
      })
      .finally(() => {
        if (mounted) setLoadingRooms(false);
      });
    return () => {
      mounted = false;
    };
  }, [user.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.unlockAndStart();
    soundManager.playClick();
    setError(null);
    setBusy(true);
    try {
      const room = await backend.createPrivateRoom(user.id, newRoomName);
      soundManager.playChime();
      onEnterRoom(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create private café.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    soundManager.unlockAndStart();
    soundManager.playClick();
    setError(null);
    setBusy(true);
    try {
      const room = await backend.joinRoomByCode(user.id, joinCode);
      soundManager.playChime();
      onEnterRoom(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join café with that code.');
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async (room: Room) => {
    await navigator.clipboard.writeText(room.inviteCode);
    setCopiedId(room.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="relative h-full w-full overflow-y-auto bg-[#0b1021] flex flex-col items-center justify-center p-4 sm:p-6">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 30% 20%, rgba(224, 142, 69, 0.14), transparent 50%), radial-gradient(circle at 75% 75%, rgba(40, 62, 114, 0.25), transparent 55%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-3xl space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 cafe-panel rounded-xl px-5 py-4">
          <div>
            <p className="text-xs text-[#f2a65a] font-pixel">Welcome back, {user.displayName}</p>
            <h1 className="text-lg font-semibold text-[#f5e8da]">Choose or Open Your Private Café</h1>
            <p className="text-xs text-[#d9b99b]">{user.city} • Strictly private for two guests</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="cafe-btn rounded-lg px-3 py-2 text-xs flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-[#5e2328]/80 border border-[#e57c85]/60 px-4 py-3 text-sm text-[#ffd7db]">
            {error}
          </div>
        )}

        {/* Saved Private Cafés */}
        <div className="cafe-panel rounded-xl p-5">
          <h2 className="font-pixel text-xs text-[#f2a65a] uppercase tracking-wider mb-3 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5" />
            Your Saved Cafés
          </h2>
          {loadingRooms ? (
            <p className="text-sm text-[#d9b99b] py-3">Checking your café keys...</p>
          ) : rooms.length === 0 ? (
            <p className="text-sm text-[#d9b99b]/80 py-2">
              You haven’t stepped into a café yet. Create one below or enter your partner’s invitation code.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="rounded-xl bg-[#180f0b] border border-[#543426] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="font-semibold text-[#f5e8da]">{room.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-pixel px-2 py-0.5 rounded bg-[#2b1a14] text-[#f2a65a] border border-[#543426]">
                        {room.inviteCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyCode(room)}
                        className="text-xs text-[#d9b99b] hover:text-[#f5e8da] flex items-center gap-1"
                      >
                        {copiedId === room.id ? <Check className="w-3 h-3 text-[#7eb088]" /> : <Copy className="w-3 h-3" />}
                        {copiedId === room.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.unlockAndStart(room.cafeConfig.activeTrack);
                      soundManager.playChime();
                      onEnterRoom(room);
                    }}
                    className="cafe-btn-primary rounded-lg py-2 text-xs font-pixel flex items-center justify-center gap-1.5"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                    Enter Café
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create vs Join Two-Column Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form onSubmit={handleCreate} className="cafe-panel rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[#f2a65a]">
                <Plus className="w-4 h-4" />
                <h2 className="font-pixel text-xs uppercase">Create Private Café</h2>
              </div>
              <p className="text-xs text-[#d9b99b]">
                Open a brand new café for the two of you and share your secret invitation code.
              </p>
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Café Name</label>
                <input
                  type="text"
                  required
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-sm text-[#f5e8da] focus:outline-none focus:border-[#e08e45]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="cafe-btn-primary rounded-lg py-2.5 text-xs font-pixel disabled:opacity-60"
            >
              {busy ? 'Opening...' : 'Create & Enter'}
            </button>
          </form>

          <form onSubmit={handleJoin} className="cafe-panel rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[#f2a65a]">
                <KeyRound className="w-4 h-4" />
                <h2 className="font-pixel text-xs uppercase">Join Partner’s Café</h2>
              </div>
              <p className="text-xs text-[#d9b99b]">
                Have an invitation code from your partner? Enter it below to unlock the door.
              </p>
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Invitation Code</label>
                <input
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="CAFE-XXXX"
                  className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-sm font-pixel tracking-wider uppercase text-[#f5e8da] focus:outline-none focus:border-[#e08e45]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="cafe-btn rounded-lg py-2.5 text-xs font-pixel disabled:opacity-60"
            >
              {busy ? 'Checking Key...' : 'Join Private Café'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
