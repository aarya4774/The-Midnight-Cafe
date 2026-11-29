import { useState } from 'react';
import { motion } from 'framer-motion';
import { Coffee, Sparkles, Lock, Cloud, MonitorSmartphone } from 'lucide-react';
import { backend } from '../../lib/backend';
import { soundManager } from '../../lib/audio/soundManager';
import type { AuthSession, UserProfile } from '../../types/cafe';

interface AuthGateProps {
  onAuthenticated: (session: AuthSession, profile: UserProfile) => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.unlockAndStart();
    soundManager.playClick();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await backend.signUp({
          email,
          password,
          displayName: displayName || 'Midnight Guest',
          city: city || 'Starlight City',
        });
        onAuthenticated(res.session, res.profile);
      } else {
        const res = await backend.signIn({ email, password });
        onAuthenticated(res.session, res.profile);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to enter the café.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative h-full w-full overflow-y-auto bg-[#090d1c] flex flex-col items-center justify-center p-4">
      {/* Animated Night Sky & Raindrop Atmosphere */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 50% 25%, rgba(242, 166, 90, 0.14), transparent 55%), radial-gradient(circle at 20% 80%, rgba(74, 108, 168, 0.16), transparent 48%)',
          }}
        />
        {Array.from({ length: 24 }).map((_, i) => (
          <div
            key={i}
            className="animate-window-rain absolute w-[1.5px] h-10 bg-gradient-to-b from-transparent via-[#9cc4f2]/35 to-transparent"
            style={{
              left: `${(i * 4.3) % 100}%`,
              animationDuration: `${1.8 + (i % 5) * 0.45}s`,
              animationDelay: `${(i * 0.27) % 2}s`,
            }}
          />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 w-full max-w-md cafe-panel rounded-xl p-6 sm:p-8"
      >
        {/* Cozy Hanging Sign Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#3a231a] border-2 border-[#c86d3b] mb-3 shadow-inner">
            <Coffee className="w-7 h-7 text-[#f2a65a]" />
          </div>
          <h1 className="font-pixel text-lg sm:text-xl tracking-wide text-[#f5e8da]">
            The Midnight Café
          </h1>
          <p className="font-hand text-xl text-[#f2a65a] mt-1">
            “Different cities. Same little café. Every night.”
          </p>
        </div>

        {/* Sign In / Sign Up Switch */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#160d0a] border border-[#543426] mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            className={`py-2 rounded-md text-xs font-pixel transition ${
              mode === 'signin'
                ? 'bg-[#c86d3b] text-[#1a100c]'
                : 'text-[#d9b99b] hover:text-[#f5e8da]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`py-2 rounded-md text-xs font-pixel transition ${
              mode === 'signup'
                ? 'bg-[#c86d3b] text-[#1a100c]'
                : 'text-[#d9b99b] hover:text-[#f5e8da]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Maya"
                  className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-sm text-[#f5e8da] focus:outline-none focus:border-[#e08e45]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Your City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Seattle"
                  className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-sm text-[#f5e8da] focus:outline-none focus:border-[#e08e45]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs text-[#d9b99b] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-sm text-[#f5e8da] focus:outline-none focus:border-[#e08e45]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#d9b99b] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-sm text-[#f5e8da] focus:outline-none focus:border-[#e08e45]"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-[#5e2328]/70 border border-[#e57c85]/50 px-3 py-2 text-xs text-[#ffd7db]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full cafe-btn-primary rounded-lg py-2.5 text-sm font-pixel flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Unlocking Door...' : mode === 'signup' ? 'Create Café Key' : 'Step Inside'}
          </button>
        </form>

        {/* Privacy + Backend Mode Badge */}
        <div className="mt-5 pt-4 border-t border-[#543426]/70 space-y-2 text-[11px] text-[#d9b99b]">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-[#f2a65a] shrink-0" />
            <span>Private two-person rooms only. No public discovery or open lobbies.</span>
          </div>
          <div className="flex items-center gap-2">
            {backend.mode === 'supabase' ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#7eb088] shrink-0" />
                <span className="text-[#a5d6af]">Connected to Supabase Realtime (cross-device multiplayer ready)</span>
              </>
            ) : (
              <>
                <MonitorSmartphone className="w-3.5 h-3.5 text-[#f2a65a] shrink-0" />
                <span>
                  Local Two-Tab Mode active (open a 2nd browser tab to test live duo play; add{' '}
                  <code className="text-[#f5e8da]">.env</code> Supabase keys for cross-device play).
                </span>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
