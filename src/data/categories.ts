import { CategoryId, CategoryMeta } from '@/types/game';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'long_distance',
    label: 'Long Distance',
    emoji: '🌙',
    vibe: 'Video-call & longing',
    description: 'Voice notes, screen-gazing dares & late-night miss-you truths.',
    defaultSpice: 2,
    accentGradient: 'from-indigo-500/30 via-violet-500/20 to-fuchsia-500/20',
    badgeColor: 'text-indigo-300 border-indigo-400/30 bg-indigo-500/15',
  },
  {
    id: 'love_romance',
    label: 'Love & Romance',
    emoji: '💖',
    vibe: 'Heartfelt & mushy',
    description: 'Cute confessions, soft moments & couple-bonding warmth.',
    defaultSpice: 1,
    accentGradient: 'from-pink-500/30 via-rose-500/20 to-fuchsia-500/15',
    badgeColor: 'text-pink-300 border-pink-400/30 bg-pink-500/15',
  },
  {
    id: 'flirty_teasing',
    label: 'Flirty & Teasing',
    emoji: '😉',
    vibe: 'Blush-worthy tension',
    description: 'Playful teasing, naughty compliments & butterflies.',
    defaultSpice: 2,
    accentGradient: 'from-fuchsia-500/30 via-pink-500/20 to-rose-500/20',
    badgeColor: 'text-fuchsia-300 border-fuchsia-400/30 bg-fuchsia-500/15',
  },
  {
    id: 'bold',
    label: 'Bold',
    emoji: '⚡',
    vibe: 'Unfiltered & gutsy',
    description: 'Zero-filter truths & daring challenges that raise the pulse.',
    defaultSpice: 2,
    accentGradient: 'from-amber-500/30 via-orange-500/20 to-rose-500/20',
    badgeColor: 'text-amber-300 border-amber-400/30 bg-amber-500/15',
  },
  {
    id: 'spicy_18',
    label: '18+ / Extra Spicy',
    emoji: '🔥',
    vibe: 'Steamy & intimate',
    description: 'Properly bold adult truths & sizzling phone/video/in-person dares.',
    defaultSpice: 3,
    accentGradient: 'from-red-500/35 via-orange-500/25 to-pink-600/25',
    badgeColor: 'text-orange-200 border-orange-400/40 bg-orange-500/20',
    isAdult: true,
  },
  {
    id: 'shopping_dates',
    label: 'Shopping & Dates',
    emoji: '🛍️',
    vibe: 'Outfits & date wishes',
    description: 'Dream dates, gifting fantasies, cute fits & spending roasts.',
    defaultSpice: 1,
    accentGradient: 'from-rose-400/25 via-fuchsia-500/15 to-purple-500/15',
    badgeColor: 'text-rose-200 border-rose-400/30 bg-rose-500/15',
  },
  {
    id: 'present',
    label: 'Present',
    emoji: '✨',
    vibe: 'Right here, right now',
    description: 'Current moods, instant live dares & what you crave tonight.',
    defaultSpice: 1,
    accentGradient: 'from-cyan-500/25 via-violet-500/20 to-fuchsia-500/15',
    badgeColor: 'text-cyan-200 border-cyan-400/30 bg-cyan-500/15',
  },
  {
    id: 'past',
    label: 'Past',
    emoji: '🕰️',
    vibe: 'Memories & secrets',
    description: 'First impressions, old crushes, untold stories & cute nostalgia.',
    defaultSpice: 2,
    accentGradient: 'from-violet-500/30 via-purple-500/20 to-indigo-500/15',
    badgeColor: 'text-violet-200 border-violet-400/30 bg-violet-500/15',
  },
  {
    id: 'future',
    label: 'Future',
    emoji: '🚀',
    vibe: 'Dreams & "what ifs"',
    description: 'Trips, marriage vibes, bucket lists & our life ahead.',
    defaultSpice: 1,
    accentGradient: 'from-purple-500/30 via-indigo-500/20 to-pink-500/15',
    badgeColor: 'text-purple-200 border-purple-400/30 bg-purple-500/15',
  },
  {
    id: 'deep_talks',
    label: '2 AM Deep Talks',
    emoji: '🌌',
    vibe: 'Late-night vulnerable',
    description: 'Soft 2 AM confessions, emotional honesty & soul-level prompts.',
    defaultSpice: 1,
    accentGradient: 'from-slate-500/30 via-indigo-500/25 to-violet-600/20',
    badgeColor: 'text-sky-200 border-sky-400/30 bg-sky-500/15',
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>
);

export interface CategoryPreset {
  id: string;
  label: string;
  emoji: string;
  categories: CategoryId[];
}

export const CATEGORY_PRESETS: CategoryPreset[] = [
  {
    id: 'romantic',
    label: 'Romantic Mix',
    emoji: '💖',
    categories: ['love_romance', 'long_distance', 'future', 'deep_talks'],
  },
  {
    id: 'full_masti',
    label: 'Full Masti',
    emoji: '🎉',
    categories: ['flirty_teasing', 'bold', 'shopping_dates', 'present', 'past'],
  },
  {
    id: 'extra_spicy',
    label: 'Extra Spicy 18+',
    emoji: '🔥',
    categories: ['spicy_18', 'flirty_teasing', 'bold', 'long_distance'],
  },
  {
    id: 'all',
    label: 'Select All',
    emoji: '✨',
    categories: CATEGORIES.map((c) => c.id),
  },
];

export const AVATAR_OPTIONS = [
  '😈', '😇', '🦊', '🐱', '🐼', '🦋', '🌙', '🔥', '💋', '🍓', '👑', '💫',
];

export const QUICK_REACTIONS = ['🔥', '😳', '❤️', '😂', '😈'];
