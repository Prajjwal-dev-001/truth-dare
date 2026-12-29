'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Flame,
  Heart,
  Lock,
  MessageCircleHeart,
  PlusCircle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AVATAR_OPTIONS } from '@/data/categories';
import { TOTAL_CURATED_PROMPTS } from '@/data/prompts';
import {
  createPlayerId,
  generateRoomCode,
  loadSavedProfile,
  normalizeRoomCode,
  saveProfile,
} from '@/lib/gameEngine';
import { getSupabaseConfigMessage } from '@/lib/supabase';

export default function LandingPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATAR_OPTIONS[0]);
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const configNotice = getSupabaseConfigMessage();

  useEffect(() => {
    const saved = loadSavedProfile();
    if (saved) {
      setName(saved.name);
      setAvatar(saved.avatar);
    }
  }, []);

  const ensureProfile = (): boolean => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Apna pyaara sa nickname likho (at least 2 letters).');
      return false;
    }
    const existing = loadSavedProfile();
    saveProfile({
      id: existing?.id ?? createPlayerId(),
      name: trimmed,
      avatar,
    });
    setError(null);
    return true;
  };

  const handleCreateRoom = () => {
    if (!ensureProfile()) return;
    setIsJoining(true);
    const code = generateRoomCode();
    router.push(`/room/${code}?host=1`);
  };

  const handleJoinRoom = (e: FormEvent) => {
    e.preventDefault();
    if (!ensureProfile()) return;
    const normalized = normalizeRoomCode(joinCode);
    if (normalized.replace('-', '').length < 4) {
      setError('Valid Room Code daalo (e.g. LUV-84X).');
      return;
    }
    setIsJoining(true);
    router.push(`/room/${normalized}`);
  };

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-10 sm:px-6 lg:py-14">
      {/* Decorative glowing orbs */}
      <div className="pointer-events-none fixed top-[-120px] left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#FF2E7E]/20 via-[#D946EF]/18 to-[#8B5CF6]/20 blur-[110px]" />

      <div className="relative z-10 mx-auto max-w-5xl">
        {/* Top brand bar */}
        <header className="mb-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF2E7E] via-[#D946EF] to-[#8B5CF6] shadow-[0_0_24px_rgba(255,46,126,0.45)]">
              <Heart className="h-5 w-5 fill-white text-white" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-white">
                Velvet<span className="text-[#FF2E7E]">Dare</span>
              </span>
              <p className="text-[10px] font-semibold tracking-widest uppercase text-zinc-400">
                Real-Time Couples Arena
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-pink-200 backdrop-blur-xl">
            <Sparkles className="h-3.5 w-3.5 text-[#FF2E7E]" />
            <span>{TOTAL_CURATED_PROMPTS}+ Hand-Crafted Hinglish Prompts</span>
          </div>
        </header>

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Hero Copy */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FF2E7E]/35 bg-[#FF2E7E]/12 px-3.5 py-1 text-xs font-bold text-pink-200">
              <Flame className="h-3.5 w-3.5 text-[#FF5733]" />
              <span>Made for Couples & Long Distance Nights</span>
            </div>

            <h1 className="text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[54px]">
              Truth, Dare &amp;{' '}
              <span className="bg-gradient-to-r from-[#FF2E7E] via-[#D946EF] to-[#8B5CF6] bg-clip-text text-transparent">
                Late-Night Sparks
              </span>{' '}
              in Hinglish.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Ek private room banao, link partner ko bhejo, aur khel shuru karo.
              Flirty se lekar properly <span className="font-semibold text-orange-300">18+ Extra Spicy</span>{' '}
              tak — guaranteed zero repeats, strict turn locks, aur always-open live chat ke saath.
            </p>

            {/* Feature pills */}
            <div className="grid grid-cols-2 gap-3 pt-1 sm:max-w-md">
              <div className="glass-panel flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
                <Zap className="h-4 w-4 shrink-0 text-[#FF2E7E]" />
                <span className="text-xs font-semibold text-zinc-200">Zero-Repeat Engine</span>
              </div>
              <div className="glass-panel flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
                <Lock className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
                <span className="text-xs font-semibold text-zinc-200">Strict Turn Locks</span>
              </div>
              <div className="glass-panel flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
                <MessageCircleHeart className="h-4 w-4 shrink-0 text-[#D946EF]" />
                <span className="text-xs font-semibold text-zinc-200">Always-Open Chat</span>
              </div>
              <div className="glass-panel flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
                <Flame className="h-4 w-4 shrink-0 text-[#FF5733]" />
                <span className="text-xs font-semibold text-zinc-200">10 Mood Categories</span>
              </div>
            </div>
          </motion.div>

          {/* Right Create / Join Card */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.48, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <div className="glass-panel-strong relative overflow-hidden rounded-3xl p-6 shadow-[0_0_60px_rgba(255,46,126,0.12)] sm:p-8">
              <div className="space-y-6">
                {/* Nickname */}
                <div>
                  <label
                    htmlFor="nickname"
                    className="mb-2 block text-xs font-bold tracking-wider uppercase text-zinc-300"
                  >
                    Your Nickname
                  </label>
                  <input
                    id="nickname"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g., Priya, Aarav, Jaanu..."
                    maxLength={24}
                    className="w-full rounded-2xl border border-white/12 bg-black/45 px-4 py-3 text-sm font-medium text-white placeholder-zinc-500 outline-none transition focus:border-[#FF2E7E] focus:ring-2 focus:ring-[#FF2E7E]/25"
                  />
                </div>

                {/* Avatar Picker */}
                <div>
                  <span className="mb-2 block text-xs font-bold tracking-wider uppercase text-zinc-300">
                    Pick Your Vibe Avatar
                  </span>
                  <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                    {AVATAR_OPTIONS.map((emo) => {
                      const active = avatar === emo;
                      return (
                        <button
                          key={emo}
                          type="button"
                          onClick={() => setAvatar(emo)}
                          className={`flex h-11 items-center justify-center rounded-2xl border text-xl transition ${
                            active
                              ? 'scale-105 border-[#FF2E7E] bg-[#FF2E7E]/25 shadow-[0_0_18px_rgba(255,46,126,0.35)]'
                              : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                          }`}
                        >
                          {emo}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200">
                    {error}
                  </div>
                )}

                {/* Primary Create Room Button */}
                <button
                  type="button"
                  disabled={isJoining}
                  onClick={handleCreateRoom}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF2E7E] via-[#D946EF] to-[#8B5CF6] px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_0_30px_rgba(255,46,126,0.4)] transition hover:scale-[1.01] hover:brightness-110 active:scale-[0.99] disabled:opacity-60 sm:text-base"
                >
                  <PlusCircle className="h-5 w-5" />
                  <span>Create Private Room</span>
                </button>

                {/* Divider */}
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-white/10" />
                  <span className="mx-3 text-[11px] font-bold tracking-wider uppercase text-zinc-500">
                    or join partner
                  </span>
                  <div className="flex-grow border-t border-white/10" />
                </div>

                {/* Join Room Form */}
                <form onSubmit={handleJoinRoom} className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(normalizeRoomCode(e.target.value));
                      if (error) setError(null);
                    }}
                    placeholder="LUV-84X"
                    maxLength={7}
                    className="flex-1 rounded-2xl border border-white/12 bg-black/45 px-4 py-3 text-center font-mono text-sm font-bold tracking-[0.2em] text-white uppercase placeholder-zinc-500 outline-none transition focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 sm:text-left"
                  />
                  <button
                    type="submit"
                    disabled={isJoining}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-6 py-3 text-sm font-bold text-white transition hover:border-[#8B5CF6]/60 hover:bg-[#8B5CF6]/25 disabled:opacity-60"
                  >
                    <span>Join</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>

            {configNotice && (
              <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-[11px] leading-relaxed text-amber-200/90">
                ⚡ {configNotice}
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </main>
  );
}
