// ==============================================================================
// Multimodal Photo & Voice Intake Triage with Gemini 3.5 Flash-Lite
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/multimodal-photo-intake-gemini-triage.ts
// ==============================================================================

import crypto from 'crypto';
import express, { Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';

export interface IntakeExtractionResult {
  vertical: 'sto_auto' | 'appliance_repair' | 'custom_furniture';
  detectedModelOrPart: string | null;
  serialOrVin: string | null;
  estimatedDimensionsOrDamage: string;
  missingFields: string[];
  clientLanguage: 'ru' | 'kz';
  intentTier: 'hot_ready_to_book' | 'price_check_only' | 'unclear_photo';
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const app = express();
app.use(express.json({ verify: (req: any, _res, buf) => { req.rawBody = buf; } }));

function verifyWhatsappSignature(rawBody: Buffer, signatureHeader?: string): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET || '';
  if (!signatureHeader || !secret) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
}

export async function analyzeClientPhotoAndCaption(
  imageBase64: string,
  mimeType: string,
  captionOrTranscript: string
): Promise<IntakeExtractionResult> {
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: [
      {
        inlineData: {
          mimeType,
          data: imageBase64
        }
      },
      {
        text: `Извлеки инженерные данные по фото шильдика, детали, поломки или эскиза мебели.
Сообщение клиента (RU/KZ): "${captionOrTranscript}".
Никогда не придумывай серийный номер или цены. Если фото размыто — укажи intentTier: "unclear_photo".`
      }
    ],
    config: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          vertical: { type: Type.STRING, enum: ['sto_auto', 'appliance_repair', 'custom_furniture'] },
          detectedModelOrPart: { type: Type.STRING, nullable: true },
          serialOrVin: { type: Type.STRING, nullable: true },
          estimatedDimensionsOrDamage: { type: Type.STRING },
          missingFields: { type: Type.ARRAY, items: { type: Type.STRING } },
          clientLanguage: { type: Type.STRING, enum: ['ru', 'kz'] },
          intentTier: { type: Type.STRING, enum: ['hot_ready_to_book', 'price_check_only', 'unclear_photo'] }
        },
        required: ['vertical', 'estimatedDimensionsOrDamage', 'missingFields', 'clientLanguage', 'intentTier']
      }
    }
  });

  return JSON.parse(response.text || '{}') as IntakeExtractionResult;
}

app.post('/webhooks/whatsapp-intake', async (req: any, res: Response) => {
  if (!verifyWhatsappSignature(req.rawBody, req.headers['x-hub-signature-256'] as string)) {
    return res.status(401).json({ error: 'Invalid HMAC signature' });
  }
  const { imageBase64, mimeType, caption } = req.body;
  const extracted = await analyzeClientPhotoAndCaption(imageBase64, mimeType, caption || '');
  return res.status(200).json({ status: 'extracted', extracted });
});
