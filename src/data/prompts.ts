import { PROMPTS_PART_1 } from './promptsPart1';
import { PROMPTS_PART_2 } from './promptsPart2';
import { PromptItem } from '@/types/game';

export const CURATED_PROMPTS: PromptItem[] = [...PROMPTS_PART_1, ...PROMPTS_PART_2];

export const TOTAL_CURATED_PROMPTS = CURATED_PROMPTS.length;
