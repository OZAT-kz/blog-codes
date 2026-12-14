// ==============================================================================
// Фильтрация бот-трафика на Google Cloud Armor WAF и гигиена веб-аналитики GA4 для контентных сайтов
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/cloud-run-ivt-anomaly-circuit-breaker.ts
// ==============================================================================

import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const WINDOW_MS = 60_000;
const SOFT_LIMIT = 120;
const counters = new Map<string, { count: number; resetAt: number }>();

export function createTelemetryGuard(salt: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const forwarded = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown');
    const clientIp = forwarded.split(',')[0].trim();
    const anonKey = crypto.createHmac('sha256', salt).update(clientIp).digest('hex').slice(0, 16);

    const now = Date.now();
    const entry = counters.get(anonKey);
    if (!entry || entry.resetAt < now) {
      counters.set(anonKey, { count: 1, resetAt: now + WINDOW_MS });
      return next();
    }

    entry.count += 1;
    if (entry.count > SOFT_LIMIT) {
      res.setHeader('Retry-After', '60');
      return res.status(429).json({ ok: false, error: 'Rate limit exceeded' });
    }
    return next();
  };
}
