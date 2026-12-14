// ==============================================================================
// Бюджет сторонних скриптов и оптимизация INP/CLS для контентных веб-порталов в Google Cloud
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/cloud_run_adtech_proxy.ts
// ==============================================================================

import type { Request, Response } from 'express';

const ALLOWED_METRICS = new Set(['LCP', 'INP', 'CLS', 'TTFB']);

export function handleWebVitalsBeacon(req: Request, res: Response) {
  const { name, value, path } = req.body || {};
  if (!ALLOWED_METRICS.has(String(name)) || typeof value !== 'number' || !Number.isFinite(value)) {
    return res.status(400).json({ ok: false, error: 'Invalid metric payload' });
  }
  const cleanPath = String(path || '/').slice(0, 180);
  // In production: stream validated record to Pub/Sub -> BigQuery
  console.log(JSON.stringify({ metric: name, value, path: cleanPath, ts: Date.now() }));
  return res.status(204).end();
}
