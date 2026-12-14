// ==============================================================================
// Интерактивный сметный калькулятор и серверная аналитика GA4 для производственного МСБ на Cloud Run
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/smb-gemini-estimator-ga4-audiences.ts
// ==============================================================================

import { GoogleGenAI, Type } from '@google/genai';

const ai = new GoogleGenAI({});

interface KitchenSpec {
  linearMeters: number;
  facadeMaterial: 'ldsp' | 'mdf_film' | 'mdf_paint';
  hardwareTier: 'standard' | 'soft_close';
}

const PRICE_PER_METER_KZT: Record<KitchenSpec['facadeMaterial'], number> = {
  ldsp: 145000,
  mdf_film: 195000,
  mdf_paint: 265000
};

export async function parseAndEstimate(userNote: string) {
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: `Извлеки параметры кухни из запроса клиента: "${userNote}". Если параметр не указан, выбери безопасное значение по умолчанию.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          linearMeters: { type: Type.NUMBER },
          facadeMaterial: { type: Type.STRING, enum: ['ldsp', 'mdf_film', 'mdf_paint'] },
          hardwareTier: { type: Type.STRING, enum: ['standard', 'soft_close'] }
        },
        required: ['linearMeters', 'facadeMaterial', 'hardwareTier']
      }
    }
  });

  const spec = JSON.parse(response.text || '{}') as KitchenSpec;

  // Policy Layer: жёсткие границы допустимых размеров
  const clampedMeters = Math.min(Math.max(Number(spec.linearMeters) || 2.5, 1.2), 12.0);
  const basePrice = clampedMeters * (PRICE_PER_METER_KZT[spec.facadeMaterial] ?? 195000);
  const hardwareAddon = spec.hardwareTier === 'soft_close' ? 85000 : 0;
  const estimateKzt = Math.round(basePrice + hardwareAddon);

  return {
    normalizedSpec: { ...spec, linearMeters: clampedMeters },
    minRangeKzt: Math.round(estimateKzt * 0.92),
    maxRangeKzt: Math.round(estimateKzt * 1.12)
  };
}
