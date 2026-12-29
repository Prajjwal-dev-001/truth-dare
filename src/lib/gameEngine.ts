import { CURATED_PROMPTS } from '@/data/prompts';
import { CategoryId, PromptItem, PromptType } from '@/types/game';

const SEEN_STORAGE_KEY = 'velvetdare_seen_prompt_ids_v1';
const PROFILE_STORAGE_KEY = 'velvetdare_player_profile_v1';
const AI_PROMPTS_STORAGE_KEY = 'velvetdare_ai_prompts_v1';

/**
 * Cryptographically-friendly Fisher-Yates shuffle (never mutates input array).
 */
export function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a clean 6-character room code formatted like LUV-84X.
 */
export function generateRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const alphanumeric = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let prefix = '';
  for (let i = 0; i < 3; i++) {
    prefix += letters[Math.floor(Math.random() * letters.length)];
  }
  let suffix = '';
  for (let i = 0; i < 3; i++) {
    suffix += alphanumeric[Math.floor(Math.random() * alphanumeric.length)];
  }
  return `${prefix}-${suffix}`;
}

export function normalizeRoomCode(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (cleaned.length <= 3) return cleaned;
  return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
}

/**
 * Player profile persistence (localStorage).
 */
export interface SavedProfile {
  id: string;
  name: string;
  avatar: string;
}

export function loadSavedProfile(): SavedProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedProfile>;
    if (parsed.id && parsed.name && parsed.avatar) {
      return { id: parsed.id, name: parsed.name, avatar: parsed.avatar };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: SavedProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function createPlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `p_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Seen prompt IDs persistence (Zero-Repeat Engine across sessions).
 */
export function loadSeenPromptIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SEEN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSeenPromptIds(ids: Iterable<string>): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(ids));
    window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // ignore storage quota errors
  }
}

export function clearSeenPromptIds(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SEEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Persisted AI-generated prompts so fresh prompts survive reloads too.
 */
export function loadStoredAiPrompts(): PromptItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(AI_PROMPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PromptItem[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredAiPrompts(prompts: PromptItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    // Cap at 300 cached AI prompts to stay well inside localStorage quota
    const trimmed = prompts.slice(-300);
    window.localStorage.setItem(AI_PROMPTS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
}

/**
 * Combines curated + AI-generated prompts, deduplicated by id.
 */
export function getAllPrompts(aiPrompts: PromptItem[] = []): PromptItem[] {
  const byId = new Map<string, PromptItem>();
  for (const p of CURATED_PROMPTS) {
    byId.set(p.id, p);
  }
  for (const p of aiPrompts) {
    if (p && p.id && !byId.has(p.id)) {
      byId.set(p.id, p);
    }
  }
  return Array.from(byId.values());
}

/**
 * Returns unseen prompts matching selected categories (and optional type).
 */
export function getUnseenPool(
  selectedCategories: CategoryId[],
  seenPromptIds: Iterable<string>,
  aiPrompts: PromptItem[] = [],
  type?: PromptType
): PromptItem[] {
  const seenSet = seenPromptIds instanceof Set ? seenPromptIds : new Set(seenPromptIds);
  const catSet = new Set(selectedCategories);

  return getAllPrompts(aiPrompts).filter((prompt) => {
    if (!catSet.has(prompt.category)) return false;
    if (type && prompt.type !== type) return false;
    if (seenSet.has(prompt.id)) return false;
    return true;
  });
}

/**
 * Counts unseen prompts per category for live lobby badges.
 */
export function getCategoryUnseenCounts(
  seenPromptIds: Iterable<string>,
  aiPrompts: PromptItem[] = []
): Record<CategoryId, { total: number; unseen: number; truths: number; dares: number }> {
  const seenSet = seenPromptIds instanceof Set ? seenPromptIds : new Set(seenPromptIds);
  const all = getAllPrompts(aiPrompts);

  const counts = {} as Record<
    CategoryId,
    { total: number; unseen: number; truths: number; dares: number }
  >;

  for (const prompt of all) {
    if (!counts[prompt.category]) {
      counts[prompt.category] = { total: 0, unseen: 0, truths: 0, dares: 0 };
    }
    const entry = counts[prompt.category];
    entry.total += 1;
    if (!seenSet.has(prompt.id)) {
      entry.unseen += 1;
      if (prompt.type === 'truth') entry.truths += 1;
      else entry.dares += 1;
    }
  }

  return counts;
}

/**
 * Draws a single guaranteed-unseen prompt using balanced category mixing + Fisher-Yates shuffle.
 */
export function drawNextPrompt(
  selectedCategories: CategoryId[],
  type: PromptType,
  seenPromptIds: Iterable<string>,
  aiPrompts: PromptItem[] = []
): { prompt: PromptItem | null; remainingOfType: number } {
  const pool = getUnseenPool(selectedCategories, seenPromptIds, aiPrompts, type);
  if (pool.length === 0) {
    return { prompt: null, remainingOfType: 0 };
  }

  // Group by category and shuffle each bucket so multi-category selection mixes evenly
  const buckets = new Map<CategoryId, PromptItem[]>();
  for (const item of pool) {
    const bucket = buckets.get(item.category) ?? [];
    bucket.push(item);
    buckets.set(item.category, bucket);
  }

  const shuffledBuckets = fisherYatesShuffle(Array.from(buckets.values())).map((b) =>
    fisherYatesShuffle(b)
  );

  // Interleave evenly across categories
  const mixed: PromptItem[] = [];
  let index = 0;
  let added = true;
  while (added) {
    added = false;
    for (const bucket of shuffledBuckets) {
      if (index < bucket.length) {
        mixed.push(bucket[index]);
        added = true;
      }
    }
    index += 1;
  }

  // Pick from top slice (first element of shuffled interleaved deck)
  const selected = mixed[0];
  return {
    prompt: selected,
    remainingOfType: pool.length - 1,
  };
}
