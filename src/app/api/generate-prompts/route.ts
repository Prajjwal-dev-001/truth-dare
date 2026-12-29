import { NextRequest, NextResponse } from 'next/server';
import { CATEGORY_MAP } from '@/data/categories';
import { CategoryId, PromptItem, PromptType, SpiceLevel } from '@/types/game';

interface GenerateRequestBody {
  categories?: CategoryId[];
  type?: PromptType;
  recentPrompts?: string[];
  count?: number;
}

interface RawGeneratedPrompt {
  text?: string;
  category?: string;
  spiceLevel?: number;
}

function buildSystemPrompt(
  categories: CategoryId[],
  type: PromptType,
  count: number,
  recentPrompts: string[]
): string {
  const categoryDescriptions = categories
    .map((id) => {
      const meta = CATEGORY_MAP[id];
      return meta ? `- "${id}" (${meta.label}: ${meta.description})` : `- "${id}"`;
    })
    .join('\n');

  const avoidBlock =
    recentPrompts.length > 0
      ? `\nDO NOT repeat or closely paraphrase any of these already-used prompts:\n${recentPrompts
          .slice(-25)
          .map((t, i) => `${i + 1}. ${t}`)
          .join('\n')}`
      : '';

  const typeLabel = type === 'truth' ? 'TRUTH (confession/question)' : 'DARE (fun/bold action, video-call & couple friendly)';

  return `You are a witty, romantic, bold Indian couple's party game writer creating natural **Hinglish** (Roman-script Hindi + English mix, like real young Indian couples text each other) Truth & Dare prompts.

Generate EXACTLY ${count} brand-new, non-repeating ${typeLabel} prompts distributed across these selected categories:
${categoryDescriptions}

Rules:
1. Language: Natural, conversational Hinglish in Roman script ONLY (no Devanagari). Sound playful, authentic, romantic, teasing, or genuinely spicy — NEVER robotic or textbook-translated.
2. Gender-neutral phrasing (use "tu/tera/teri", "karta/karti", "hota/hoti" naturally so any couple can play).
3. If "spicy_18" is in the categories, make those prompts properly bold, steamy, and adult/intimate (tasteful yet genuinely spicy, suitable for video-call/phone/in-person couples).
4. Every prompt must be concise (1–2 punchy sentences max).
5. Return ONLY a valid JSON object matching this exact schema (no markdown fences, no commentary):
{"prompts":[{"text":"...","category":"one_of_the_exact_category_ids_above","spiceLevel":1}]}
where spiceLevel is 1 (sweet/fun), 2 (flirty/bold), or 3 (18+ extra spicy).
${avoidBlock}`;
}

function parsePromptsJson(
  rawText: string,
  allowedCategories: CategoryId[],
  type: PromptType
): PromptItem[] {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  const jsonStart = cleaned.indexOf('{');
  const jsonEnd = cleaned.lastIndexOf('}');
  if (jsonStart === -1 || jsonEnd === -1) return [];

  const parsed = JSON.parse(cleaned.slice(jsonStart, jsonEnd + 1)) as {
    prompts?: RawGeneratedPrompt[];
  };
  if (!Array.isArray(parsed.prompts)) return [];

  const allowedSet = new Set(allowedCategories);
  const now = Date.now();

  return parsed.prompts
    .filter((item) => typeof item?.text === 'string' && item.text.trim().length > 8)
    .map((item, idx) => {
      const cat: CategoryId =
        item.category && allowedSet.has(item.category as CategoryId)
          ? (item.category as CategoryId)
          : allowedCategories[idx % allowedCategories.length];

      const spice: SpiceLevel =
        item.spiceLevel === 3 ? 3 : item.spiceLevel === 2 ? 2 : 1;

      const uniqueSuffix =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().slice(0, 8)
          : Math.random().toString(36).slice(2, 10);

      return {
        id: `ai_${cat}_${type}_${now}_${uniqueSuffix}`,
        type,
        category: cat,
        spiceLevel: spice,
        text: item.text!.trim(),
        isAIGenerated: true,
      };
    });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateRequestBody;
    const rawCategories = Array.isArray(body.categories) ? body.categories : [];
    const categories = rawCategories.filter((c): c is CategoryId => Boolean(CATEGORY_MAP[c]));
    const type: PromptType = body.type === 'dare' ? 'dare' : 'truth';
    const count = Math.min(Math.max(Number(body.count) || 15, 5), 20);
    const recentPrompts = Array.isArray(body.recentPrompts)
      ? body.recentPrompts.filter((s): s is string => typeof s === 'string')
      : [];

    if (categories.length === 0) {
      return NextResponse.json({ error: 'At least one valid category is required.' }, { status: 400 });
    }

    const groqKey = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;

    if (!groqKey && !geminiKey) {
      return NextResponse.json(
        {
          prompts: [],
          provider: 'none',
          message: 'No GROQ_API_KEY or GEMINI_API_KEY configured. Curated deck still active.',
        },
        { status: 200 }
      );
    }

    const promptInstruction = buildSystemPrompt(categories, type, count, recentPrompts);

    // 1. Prefer Groq (llama-3.3-70b-versatile) for ultra-fast free-tier Hinglish generation
    if (groqKey) {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.95,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: promptInstruction },
            { role: 'user', content: `Generate ${count} fresh Hinglish ${type} prompts now.` },
          ],
        }),
      });

      if (groqRes.ok) {
        const data = (await groqRes.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content ?? '';
        const prompts = parsePromptsJson(content, categories, type);
        if (prompts.length > 0) {
          return NextResponse.json({ prompts, provider: 'groq' });
        }
      }
    }

    // 2. Fallback to Google Gemini Flash
    if (geminiKey) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptInstruction }] }],
            generationConfig: {
              temperature: 0.95,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (geminiRes.ok) {
        const data = (await geminiRes.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        const prompts = parsePromptsJson(content, categories, type);
        if (prompts.length > 0) {
          return NextResponse.json({ prompts, provider: 'gemini' });
        }
      }
    }

    return NextResponse.json(
      { prompts: [], provider: 'error', message: 'Upstream AI provider did not return valid prompts.' },
      { status: 200 }
    );
  } catch (err) {
    console.error('[generate-prompts] Error:', err);
    return NextResponse.json(
      { prompts: [], error: 'Failed to generate AI prompts.' },
      { status: 500 }
    );
  }
}
