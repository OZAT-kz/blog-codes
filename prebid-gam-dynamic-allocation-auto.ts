// ==============================================================================
// Бессерверный калькулятор растаможки и утильсбора авто в РК на Cloud Run и Firestore
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/prebid-gam-dynamic-allocation-auto.ts
// ==============================================================================

import { Firestore } from '@google-cloud/firestore';

const firestore = new Firestore();
const CACHE_TTL_MS = 15 * 60 * 1000;

let cachedTariff: { data: TariffVersion; expiresAt: number } | null = null;

export async function getActiveTariff(): Promise<TariffVersion> {
  const now = Date.now();
  if (cachedTariff && now < cachedTariff.expiresAt) {
    return cachedTariff.data;
  }

  try {
    const snap = await firestore.doc('tariffs/active').get();
    if (!snap.exists) {
      throw new Error('Active tariff document missing');
    }
    const data = snap.data() as TariffVersion;
    cachedTariff = { data, expiresAt: now + CACHE_TTL_MS };
    return data;
  } catch (err) {
    if (cachedTariff) {
      return cachedTariff.data;
    }
    throw err;
  }
}
