// ==============================================================================
// Редакционный ассистент (Human-in-the-Loop): структурирование аудиозаметок в черновики на Cloud Functions и Gemini 3.5 Flash-Lite
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/gemini-content-pipeline-orchestrator.ts
// ==============================================================================

import { GoogleGenAI, Type } from '@google/genai';
import { getFirestore } from 'firebase-admin/firestore';

export interface EditorialDraft {
  title: string;
  outline: string[];
  draftMarkdown: string;
  factCheckTodo: string[];
  status: 'draft';
  reviewRequired: true;
  createdAt: number;
}

export async function createEditorialDraftFromTranscript(
  apiKey: string,
  transcriptText: string,
  authorUid: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: [
      'Преобразуй расшифровку диктовки эксперта в структурированный ЧЕРНОВИК статьи.',
      'Не добавляй выдуманные факты, метрики или URL. Вынеси все числа и утверждения в массив factCheckTodo для проверки человеком.',
      'Исходный текст: ' + transcriptText.slice(0, 12000)
    ].join('
'),
    config: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          outline: { type: Type.ARRAY, items: { type: Type.STRING } },
          draftMarkdown: { type: Type.STRING },
          factCheckTodo: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ['title', 'outline', 'draftMarkdown', 'factCheckTodo']
      }
    }
  });

  const parsed = JSON.parse(response.text || '{}');

  // Deterministic policy enforcement: AI can NEVER set status='published'
  const draftRecord: EditorialDraft & { authorUid: string } = {
    title: String(parsed.title || 'Без названия').slice(0, 180),
    outline: Array.isArray(parsed.outline) ? parsed.outline.map(String).slice(0, 10) : [],
    draftMarkdown: String(parsed.draftMarkdown || ''),
    factCheckTodo: Array.isArray(parsed.factCheckTodo) ? parsed.factCheckTodo.map(String).slice(0, 15) : [],
    status: 'draft',
    reviewRequired: true,
    authorUid,
    createdAt: Date.now()
  };

  const db = getFirestore();
  const ref = await db.collection('editorial_drafts').add(draftRecord);
  return ref.id;
}
