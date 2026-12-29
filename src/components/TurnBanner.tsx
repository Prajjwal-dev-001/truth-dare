'use client';

import { motion } from 'framer-motion';
import { Lock, Sparkles, Clock } from 'lucide-react';
import { Player } from '@/types/game';

interface TurnBannerProps {
  isMyTurn: boolean;
  activePlayer: Player | null;
  roundNumber: number;
  hasActivePrompt: boolean;
  soloMode: boolean;
}

export function TurnBanner({
  isMyTurn,
  activePlayer,
  roundNumber,
  hasActivePrompt,
  soloMode,
}: TurnBannerProps) {
  return (
    <motion.div
      key={`${isMyTurn ? 'me' : 'other'}-${hasActivePrompt ? 'card' : 'pick'}-${roundNumber}`}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className={`relative overflow-hidden rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 transition-all ${
        isMyTurn
          ? 'border-[#FF2E7E]/50 bg-gradient-to-r from-[#FF2E7E]/20 via-[#D946EF]/15 to-[#8B5CF6]/20 neon-aura'
          : 'border-white/10 bg-white/[0.03] backdrop-blur-xl'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`relative flex h-11 w-11 items-center justify-center rounded-full text-2xl ${
              isMyTurn
                ? 'bg-[#FF2E7E]/25 ring-2 ring-[#FF2E7E]'
                : 'bg-white/[0.06] ring-1 ring-white/15'
            }`}
          >
            {activePlayer?.avatar ?? '💫'}
            {isMyTurn && (
              <span className="absolute -right-0.5 -bottom-0.5 flex h-3.5 w-3.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF2E7E] opacity-75" />
                <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-[#FF2E7E] ring-2 ring-[#07070B]" />
              </span>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              {isMyTurn ? (
                <Sparkles className="h-4 w-4 text-[#FF2E7E]" />
              ) : (
                <Lock className="h-4 w-4 text-zinc-400" />
              )}
              <p
                className={`text-sm font-extrabold tracking-wide uppercase sm:text-base ${
                  isMyTurn
                    ? 'bg-gradient-to-r from-white via-pink-200 to-[#FF2E7E] bg-clip-text text-transparent'
                    : 'text-zinc-200'
                }`}
              >
                {isMyTurn
                  ? hasActivePrompt
                    ? "YOUR TURN — Complete & Pass Next!"
                    : "IT'S YOUR TURN! Choose Truth or Dare"
                  : hasActivePrompt
                    ? `${activePlayer?.name ?? 'Partner'} is doing their turn...`
                    : `Waiting for ${activePlayer?.name ?? 'Partner'}'s move...`}
              </p>
            </div>
            <p className="mt-0.5 text-xs text-zinc-400">
              {isMyTurn
                ? hasActivePrompt
                  ? 'Kar diya? Neeche "Completed — Next Turn" dabao!'
                  : 'Apni pasand ka card pick karo — zero repeats guaranteed.'
                : hasActivePrompt
                  ? 'React karo ya live chat mein tease karo!'
                  : 'Truth & Dare buttons are locked until it is your turn.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {soloMode && (
            <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
              Solo Preview
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs font-semibold text-zinc-300">
            <Clock className="h-3.5 w-3.5 text-[#D946EF]" />
            Round {roundNumber}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
