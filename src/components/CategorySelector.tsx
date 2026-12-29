'use client';

import { motion } from 'framer-motion';
import { Check, Flame, Sparkles } from 'lucide-react';
import { CATEGORIES, CATEGORY_PRESETS } from '@/data/categories';
import { CategoryId } from '@/types/game';

interface CategorySelectorProps {
  selectedCategories: CategoryId[];
  onChange: (next: CategoryId[]) => void;
  categoryCounts: Record<CategoryId, { total: number; unseen: number; truths: number; dares: number }>;
  totalUnseenSelected: number;
  disabled?: boolean;
  compact?: boolean;
}

export function CategorySelector({
  selectedCategories,
  onChange,
  categoryCounts,
  totalUnseenSelected,
  disabled = false,
  compact = false,
}: CategorySelectorProps) {
  const selectedSet = new Set(selectedCategories);

  const toggleCategory = (id: CategoryId) => {
    if (disabled) return;
    if (selectedSet.has(id)) {
      // Always keep at least 1 category selected
      if (selectedCategories.length <= 1) return;
      onChange(selectedCategories.filter((c) => c !== id));
    } else {
      onChange([...selectedCategories, id]);
    }
  };

  const applyPreset = (cats: CategoryId[]) => {
    if (disabled) return;
    onChange(cats);
  };

  return (
    <div className="space-y-4">
      {/* Header + Live Unseen Counter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
            Pick Your Mood Categories
          </h2>
          <p className="text-xs text-zinc-400 sm:text-sm">
            Mix 1 to all 10 categories — synced live with your partner.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#FF2E7E]/40 bg-[#FF2E7E]/15 px-3.5 py-1.5 text-xs font-bold text-pink-200 shadow-[0_0_20px_rgba(255,46,126,0.2)] sm:text-sm">
          <Sparkles className="h-4 w-4 text-[#FF2E7E]" />
          <span>{totalUnseenSelected} Unseen Prompts Ready</span>
        </div>
      </div>

      {/* Quick Preset Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORY_PRESETS.map((preset) => {
          const isExact =
            preset.categories.length === selectedCategories.length &&
            preset.categories.every((c) => selectedSet.has(c));

          return (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              onClick={() => applyPreset(preset.categories)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                isExact
                  ? 'border-[#FF2E7E] bg-[#FF2E7E]/25 text-white shadow-[0_0_16px_rgba(255,46,126,0.3)]'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:bg-white/[0.08]'
              } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
            >
              <span>{preset.emoji}</span>
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>

      {/* 10-Category Interactive Grid */}
      <div
        className={`grid gap-2.5 sm:gap-3 ${
          compact
            ? 'grid-cols-2 sm:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-3'
        }`}
      >
        {CATEGORIES.map((cat) => {
          const isSelected = selectedSet.has(cat.id);
          const countInfo = categoryCounts[cat.id] ?? { total: 0, unseen: 0, truths: 0, dares: 0 };

          return (
            <motion.button
              key={cat.id}
              type="button"
              whileTap={disabled ? undefined : { scale: 0.98 }}
              disabled={disabled}
              onClick={() => toggleCategory(cat.id)}
              className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all duration-200 ${
                isSelected
                  ? `border-[#FF2E7E]/65 bg-gradient-to-br ${cat.accentGradient} shadow-[0_0_24px_rgba(255,46,126,0.16)]`
                  : 'border-white/[0.08] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
              } ${disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/35 text-xl ring-1 ring-white/10">
                    {cat.emoji}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white">{cat.label}</span>
                      {cat.isAdult && (
                        <span className="inline-flex items-center gap-0.5 rounded-md border border-orange-400/40 bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-orange-200">
                          <Flame className="h-2.5 w-2.5" />
                          18+
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-zinc-400">{cat.vibe}</p>
                  </div>
                </div>

                <div
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                    isSelected
                      ? 'border-[#FF2E7E] bg-[#FF2E7E] text-white'
                      : 'border-white/20 bg-black/25 text-transparent'
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                </div>
              </div>

              {!compact && (
                <p className="mt-2.5 text-xs leading-relaxed text-zinc-300/85">
                  {cat.description}
                </p>
              )}

              <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-400">
                <span>
                  {countInfo.truths}T · {countInfo.dares}D unseen
                </span>
                <span className={isSelected ? 'font-semibold text-pink-200' : ''}>
                  {countInfo.unseen}/{countInfo.total}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {disabled && (
        <p className="text-center text-xs text-zinc-400">
          Only the Room Host can change categories — updates appear live for both of you.
        </p>
      )}
    </div>
  );
}
