// ==============================================================================
// Influencer DM Commercial Intent & Barter Classifier (Gemini 3.7 Flash)
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/influencer-dm-intent-classifier-gemini.ts
// ==============================================================================

import { GoogleGenAI, Type } from '@google/genai';

export interface DmClassificationResult {
  category: 'paid_brand_deal' | 'high_value_barter' | 'low_value_barter' | 'fan_or_hate' | 'scam_or_casino';
  brandName: string | null;
  requestedFormat: 'stories_pack' | 'reels_integration' | 'ambassador_month' | 'unspecified';
  offeredBudgetKzt: number | null;
  barterItemEstimatedValueKzt: number | null;
  language: 'ru' | 'kz';
  summaryForCreator: string;
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function classifyInfluencerInboundMessage(
  rawMessage: string,
  senderHandle: string
): Promise<DmClassificationResult> {
  const response = await ai.models.generateContent({
    model: 'gemini-3.7-flash',
    contents: `Ты — коммерческий фильтр входящих заявок инфлюенсера в Казахстане (WhatsApp / Instagram Direct / Telegram).
Отправитель: ${senderHandle}.
Текст сообщения (может быть на RU/KZ): "${rawMessage}".

Классифицируй обращение:
- "paid_brand_deal": бренд/агентство спрашивает прайс, слоты или предлагает оплату деньгами.
- "high_value_barter": бартер с реальной рыночной ценностью от 200 000 ₸ (например, чекап в клинике, перелет, техника).
- "low_value_barter": мелкий бартер ("подарим торт / свитшот / сертификат на 15 000 ₸ за 3 сторис").
- "scam_or_casino": ставки, казино, крипто-пирамиды, серые схемы (строгий бан).
- "fan_or_hate": обычные подписчики, хейт, спам.`,
    config: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: ['paid_brand_deal', 'high_value_barter', 'low_value_barter', 'fan_or_hate', 'scam_or_casino']
          },
          brandName: { type: Type.STRING, nullable: true },
          requestedFormat: {
            type: Type.STRING,
            enum: ['stories_pack', 'reels_integration', 'ambassador_month', 'unspecified']
          },
          offeredBudgetKzt: { type: Type.NUMBER, nullable: true },
          barterItemEstimatedValueKzt: { type: Type.NUMBER, nullable: true },
          language: { type: Type.STRING, enum: ['ru', 'kz'] },
          summaryForCreator: { type: Type.STRING }
        },
        required: ['category', 'requestedFormat', 'language', 'summaryForCreator']
      }
    }
  });

  return JSON.parse(response.text || '{}') as DmClassificationResult;
}
