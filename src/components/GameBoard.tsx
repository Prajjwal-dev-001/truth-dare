'use client';

import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Flame,
  Lock,
  SlidersHorizontal,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { CATEGORY_MAP, QUICK_REACTIONS } from '@/data/categories';
import { CategoryId, Player, PromptItem, PromptType } from '@/types/game';
import { TurnBanner } from './TurnBanner';
import { PromptCard } from './PromptCard';

interface GameBoardProps {
  currentPlayer: Player;
  players: Player[];
  selectedCategories: CategoryId[];
  currentTurnPlayerId: string | null;
  activePrompt: PromptItem | null;
  activePromptChosenBy: string | null;
  roundNumber: number;
  soloMode: boolean;
  unseenTruths: number;
  unseenDares: number;
  isGeneratingAI: boolean;
  onPickType: (type: PromptType) => void;
  onCompleteTurn: () => void;
  onSendReaction: (emoji: string) => void;
  onOpenCategoriesModal: () => void;
}

export function GameBoard({
  currentPlayer,
  players,
  selectedCategories,
  currentTurnPlayerId,
  activePrompt,
  activePromptChosenBy,
  roundNumber,
  soloMode,
  unseenTruths,
  unseenDares,
  isGeneratingAI,
  onPickType,
  onCompleteTurn,
  onSendReaction,
  onOpenCategoriesModal,
}: GameBoardProps) {
  const activePlayer =
    players.find((p) => p.id === currentTurnPlayerId) ?? currentPlayer;

  const isMyTurn = soloMode || currentTurnPlayerId === currentPlayer.id;
  const chosenByPlayer =
    players.find((p) => p.id === activePromptChosenBy) ?? activePlayer;
  const isPromptMine = activePromptChosenBy === currentPlayer.id;

  return (
    <div className="flex flex-1 flex-col gap-5 sm:gap-6">
      {/* Turn Indicator Banner */}
      <TurnBanner
        isMyTurn={isMyTurn}
        activePlayer={activePlayer}
        roundNumber={roundNumber}
        hasActivePrompt={Boolean(activePrompt)}
        soloMode={soloMode}
      />

      {/* Selected Categories Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedCategories.map((catId) => {
            const cat = CATEGORY_MAP[catId];
            if (!cat) return null;
            return (
              <span
                key={cat.id}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${cat.badgeColor}`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </span>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenCategoriesModal}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-[#FF2E7E]/50 hover:bg-[#FF2E7E]/15 hover:text-white"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF2E7E]" />
          <span>Switch Categories</span>
        </button>
      </div>

      {/* Main Arena Stage */}
      <div className="flex flex-1 flex-col items-center justify-center py-4 sm:py-6">
        {isGeneratingAI && !activePrompt && (
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold text-emerald-200">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Generating fresh non-repeating Hinglish prompts...
          </div>
        )}

        {activePrompt ? (
          <div className="w-full space-y-6">
            <PromptCard
              prompt={activePrompt}
              chosenByName={chosenByPlayer?.name ?? 'Partner'}
              chosenByAvatar={chosenByPlayer?.avatar ?? '💫'}
              isMine={isPromptMine}
            />

            {/* Post-reveal actions */}
            <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-3">
              {isMyTurn ? (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onCompleteTurn}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF2E7E] via-[#D946EF] to-[#8B5CF6] px-7 py-3.5 text-sm font-extrabold text-white shadow-[0_0_28px_rgba(255,46,126,0.4)] transition hover:brightness-110 sm:text-base"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Completed — Next Turn</span>
                </motion.button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-xs font-semibold text-zinc-300">
                  <Lock className="h-4 w-4 text-zinc-400" />
                  <span>Waiting for {activePlayer?.name ?? 'Partner'} to finish...</span>
                </div>
              )}

              {/* Quick Send Reaction strip */}
              <div className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-black/35 px-2.5 py-1.5">
                <span className="px-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                  React
                </span>
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onSendReaction(emoji)}
                    className="rounded-xl p-1.5 text-lg transition hover:scale-125 hover:bg-white/10 active:scale-95"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Choice Stage: TRUTH or DARE */
          <div className="w-full max-w-2xl space-y-6 text-center">
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#FF2E7E]">
                {isMyTurn ? 'Make Your Choice' : 'Turn Locked'}
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {isMyTurn
                  ? 'Truth… ya phir Dare?'
                  : `${activePlayer?.name ?? 'Partner'} is choosing...`}
              </h2>
              <p className="text-xs text-zinc-400 sm:text-sm">
                {unseenTruths} Truths · {unseenDares} Dares unseen remaining in selected pool
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              {/* TRUTH Button */}
              <motion.button
                type="button"
                disabled={!isMyTurn}
                whileHover={isMyTurn ? { scale: 1.03, y: -3 } : undefined}
                whileTap={isMyTurn ? { scale: 0.97 } : undefined}
                onClick={() => onPickType('truth')}
                title={!isMyTurn ? 'Wait for your turn' : 'Pick a Truth'}
                className={`group relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-3xl border px-6 py-10 transition-all sm:py-12 ${
                  isMyTurn
                    ? 'cursor-pointer border-[#8B5CF6]/60 bg-gradient-to-br from-[#8B5CF6]/30 via-[#5B21B6]/20 to-[#0E0D15] shadow-[0_0_40px_rgba(139,92,246,0.28)] hover:border-[#A78BFA] hover:shadow-[0_0_55px_rgba(139,92,246,0.45)]'
                    : 'cursor-not-allowed border-white/[0.08] bg-white/[0.02] opacity-45 grayscale-[35%]'
                }`}
              >
                {!isMyTurn && (
                  <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-zinc-300 ring-1 ring-white/15">
                    <Lock className="h-3 w-3" />
                    Locked
                  </span>
                )}
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#8B5CF6]/25 ring-1 ring-[#8B5CF6]/50 transition group-hover:scale-110">
                  <Sparkles className="h-8 w-8 text-violet-200" />
                </div>
                <span className="text-2xl font-black tracking-wider text-white sm:text-3xl">
                  TRUTH
                </span>
                <span className="text-xs font-medium text-violet-200/80">
                  Sach bol, zero filter ✨
                </span>
              </motion.button>

              {/* DARE Button */}
              <motion.button
                type="button"
                disabled={!isMyTurn}
                whileHover={isMyTurn ? { scale: 1.03, y: -3 } : undefined}
                whileTap={isMyTurn ? { scale: 0.97 } : undefined}
                onClick={() => onPickType('dare')}
                title={!isMyTurn ? 'Wait for your turn' : 'Pick a Dare'}
                className={`group relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-3xl border px-6 py-10 transition-all sm:py-12 ${
                  isMyTurn
                    ? 'cursor-pointer border-[#FF2E7E]/65 bg-gradient-to-br from-[#FF2E7E]/32 via-[#FF5733]/20 to-[#0E0D15] shadow-[0_0_40px_rgba(255,46,126,0.3)] hover:border-[#FF5C9A] hover:shadow-[0_0_55px_rgba(255,46,126,0.48)]'
                    : 'cursor-not-allowed border-white/[0.08] bg-white/[0.02] opacity-45 grayscale-[35%]'
                }`}
              >
                {!isMyTurn && (
                  <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-zinc-300 ring-1 ring-white/15">
                    <Lock className="h-3 w-3" />
                    Locked
                  </span>
                )}
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF2E7E]/35 to-[#FF5733]/35 ring-1 ring-[#FF2E7E]/55 transition group-hover:scale-110">
                  <Flame className="h-8 w-8 text-pink-100" />
                </div>
                <span className="text-2xl font-black tracking-wider text-white sm:text-3xl">
                  DARE
                </span>
                <span className="text-xs font-medium text-pink-200/80">
                  Himmat hai toh karke dikha 🔥
                </span>
              </motion.button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
