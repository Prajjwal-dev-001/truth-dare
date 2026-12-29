'use client';

import { motion } from 'framer-motion';
import { Flame, Sparkles } from 'lucide-react';
import { CATEGORY_MAP } from '@/data/categories';
import { PromptItem } from '@/types/game';

interface PromptCardProps {
  prompt: PromptItem;
  chosenByName: string;
  chosenByAvatar: string;
  isMine: boolean;
}

export function PromptCard({
  prompt,
  chosenByName,
  chosenByAvatar,
  isMine,
}: PromptCardProps) {
  const category = CATEGORY_MAP[prompt.category];
  const isTruth = prompt.type === 'truth';

  return (
    <div className="perspective-1200 mx-auto w-full max-w-2xl">
      <motion.div
        key={prompt.id}
        initial={{ rotateY: 90, scale: 0.9, opacity: 0 }}
        animate={{ rotateY: 0, scale: 1, opacity: 1 }}
        transition={{ duration: 0.55, type: 'spring', stiffness: 120, damping: 16 }}
        className={`relative overflow-hidden rounded-3xl border p-6 sm:p-8 preserve-3d shadow-2xl ${
          isTruth
            ? 'border-[#8B5CF6]/55 bg-gradient-to-br from-[#17122B]/95 via-[#110E1F]/95 to-[#0E0D15]/95 shadow-[0_0_50px_rgba(139,92,246,0.28)]'
            : prompt.spiceLevel === 3
              ? 'border-[#FF5733]/60 bg-gradient-to-br from-[#2B1018]/95 via-[#1D0C16]/95 to-[#0E0D15]/95 shadow-[0_0_50px_rgba(255,46,126,0.32)]'
              : 'border-[#FF2E7E]/55 bg-gradient-to-br from-[#241022]/95 via-[#150D1C]/95 to-[#0E0D15]/95 shadow-[0_0_50px_rgba(255,46,126,0.25)]'
        }`}
      >
        {/* Soft ambient glow corner */}
        <div
          className={`pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full blur-3xl ${
            isTruth ? 'bg-[#8B5CF6]/25' : 'bg-[#FF2E7E]/25'
          }`}
        />
        <div
          className={`pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full blur-3xl ${
            isTruth ? 'bg-[#D946EF]/15' : 'bg-[#FF5733]/20'
          }`}
        />

        <div className="relative z-10 flex flex-col gap-5">
          {/* Top badges row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-widest uppercase ${
                  isTruth
                    ? 'bg-[#8B5CF6]/25 text-violet-200 ring-1 ring-[#8B5CF6]/50'
                    : 'bg-gradient-to-r from-[#FF2E7E] to-[#FF5733] text-white shadow-[0_0_16px_rgba(255,46,126,0.45)]'
                }`}
              >
                {isTruth ? 'TRUTH 💜' : 'DARE 🔥'}
              </span>

              {category && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${category.badgeColor}`}
                >
                  <span>{category.emoji}</span>
                  <span>{category.label}</span>
                </span>
              )}

              {prompt.isAIGenerated && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
                  <Sparkles className="h-3 w-3" />
                  Fresh AI
                </span>
              )}
            </div>

            {/* Spice meter */}
            <div
              className="flex items-center gap-1 rounded-full border border-white/10 bg-black/30 px-2.5 py-1"
              title={`Spice Level ${prompt.spiceLevel}/3`}
            >
              {[1, 2, 3].map((lvl) => (
                <Flame
                  key={lvl}
                  className={`h-3.5 w-3.5 transition-colors ${
                    lvl <= prompt.spiceLevel
                      ? prompt.spiceLevel === 3
                        ? 'fill-[#FF5733] text-[#FF5733]'
                        : 'fill-[#FF2E7E] text-[#FF2E7E]'
                      : 'text-zinc-600'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Actor label */}
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-zinc-300">
            <span className="text-base">{chosenByAvatar}</span>
            <span>
              {isMine ? 'You chose' : `${chosenByName} chose`}{' '}
              <span className={isTruth ? 'text-violet-300' : 'text-[#FF2E7E]'}>
                {isTruth ? 'TRUTH' : 'DARE'}
              </span>
            </span>
          </div>

          {/* Hinglish Prompt Text */}
          <div className="py-3 sm:py-5">
            <p className="text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl md:text-[26px]">
              “{prompt.text}”
            </p>
          </div>

          {/* Bottom ID tag */}
          <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-zinc-500">
            <span>Zero-Repeat Verified • Never shown again</span>
            <span className="font-mono uppercase">{prompt.id}</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
