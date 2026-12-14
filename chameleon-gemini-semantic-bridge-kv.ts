// ==============================================================================
// Семантическая таксономия контента и Schema.org на Cloud Run + Gemini 3.5 Flash-Lite для контентных порталов
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/chameleon-gemini-semantic-bridge-kv.ts
// ==============================================================================

import { GoogleGenAI, Type } from '@google/genai';

const ALLOWED_RUBRICS = [
  'urban-services',
  'health-and-wellness',
  'home-and-interior',
  'local-business',
  'technology'
] as const;

type AllowedRubric = (typeof ALLOWED_RUBRICS)[number];

export interface TaxonomySuggestion {
  primaryRubric: AllowedRubric;
  secondaryTags: string[];
  summaryRu: string;
  needsHumanReview: true;
}

export async function classifyArticleDraft(
  apiKey: string,
  title: string,
  plainText: string
): Promise<TaxonomySuggestion> {
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: [
      'Классифицируй черновик статьи строго по фактическому содержанию текста.',
      'Запрещено присваивать темы, отсутствующие в тексте.',
      'Разрешенные рубрики: ' + ALLOWED_RUBRICS.join(', '),
      'Заголовок: ' + title.slice(0, 200),
      'Текст: ' + plainText.slice(0, 6000)
    ].join('
'),
    config: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          primaryRubric: { type: Type.STRING },
          secondaryTags: { type: Type.ARRAY, items: { type: Type.STRING } },
          summaryRu: { type: Type.STRING }
        },
        required: ['primaryRubric', 'secondaryTags', 'summaryRu']
      }
    }
  });

  const parsed = JSON.parse(response.text || '{}');
  const primaryRubric: AllowedRubric = ALLOWED_RUBRICS.includes(parsed.primaryRubric)
    ? parsed.primaryRubric
    : 'local-business';

  const secondaryTags = Array.isArray(parsed.secondaryTags)
    ? parsed.secondaryTags.map((t: unknown) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 5)
    : [];

  return {
    primaryRubric,
    secondaryTags,
    summaryRu: String(parsed.summaryRu || '').slice(0, 280),
    needsHumanReview: true
  };
}
