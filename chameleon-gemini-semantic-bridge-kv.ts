// ==============================================================================
// Эффект «Умного Хамелеона»: Как заставить бьюти- и лайфстайл-трафик приносить дорогие клики Застройщиков и Клиник
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/chameleon-gemini-semantic-bridge-kv.ts
// ==============================================================================

import { GoogleGenAI, Type } from '@google/genai';

export type HighCpcVertical =
  | 'real_estate_business_zhk'
  | 'aesthetic_dentistry_veneers'
  | 'preventive_medical_checkup'
  | 'family_mortgage_finance';

export interface ChameleonBridgeOutput {
  bridgeHeadlineRu: string;
  interactiveQuestionRu: string;
  validatedVertical: HighCpcVertical;
  gamKeyValues: {
    chameleon_vertical: HighCpcVertical;
    family_cfo_decision_maker: 'true';
    iab_tier1_override: string;
    floor_bucket_kzt: '400_plus';
  };
}

// AI Policy Layer: детерминированный белый список высокодоходных вертикалей IAB
const IAB_VERTICAL_MAPPING: Record<HighCpcVertical, string> = {
  real_estate_business_zhk: 'IAB21_Real_Estate_Apartments',
  aesthetic_dentistry_veneers: 'IAB7_Health_Dentistry_Aesthetics',
  preventive_medical_checkup: 'IAB7_Health_Private_Clinic_Checkup',
  family_mortgage_finance: 'IAB13_Personal_Finance_Mortgage',
};

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function buildSemanticChameleonBridge(
  beautyArticleParagraph: string
): Promise<ChameleonBridgeOutput> {
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: `Создай нативный смысловой мостик от бьюти/лайфстайл абзаца к одной из дорогих семейных вертикалей (недвижимость/ЖК, эстетическая стоматология, медицинский чекап, семейные финансы): "${beautyArticleParagraph}"`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          bridgeHeadlineRu: { type: Type.STRING },
          interactiveQuestionRu: { type: Type.STRING },
          targetVertical: {
            type: Type.STRING,
            enum: [
              'real_estate_business_zhk',
              'aesthetic_dentistry_veneers',
              'preventive_medical_checkup',
              'family_mortgage_finance',
            ],
          },
        },
        required: ['bridgeHeadlineRu', 'interactiveQuestionRu', 'targetVertical'],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}');
  const vertical: HighCpcVertical =
    parsed.targetVertical && IAB_VERTICAL_MAPPING[parsed.targetVertical as HighCpcVertical]
      ? (parsed.targetVertical as HighCpcVertical)
      : 'aesthetic_dentistry_veneers';

  return {
    bridgeHeadlineRu: parsed.bridgeHeadlineRu,
    interactiveQuestionRu: parsed.interactiveQuestionRu,
    validatedVertical: vertical,
    gamKeyValues: {
      chameleon_vertical: vertical,
      family_cfo_decision_maker: 'true',
      iab_tier1_override: IAB_VERTICAL_MAPPING[vertical],
      floor_bucket_kzt: '400_plus',
    },
  };
}