// ==============================================================================
// «Скликивание от завистников и кара AdSense»: Защита рекламного кабинета блогера и малого бизнеса
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/cloud-run-ivt-anomaly-circuit-breaker.ts
// ==============================================================================

import express, { Request, Response } from 'express';
import crypto from 'crypto';

export interface ClickTelemetryPayload {
  clientIp: string;
  userAgent: string;
  deviceFingerprintHash: string;
  gclidOrYclid?: string;
  slotId?: string;
  pointerMoveCount: number;
}

interface SubnetWindowCounter {
  clicksCount: number;
  firstSeenMs: number;
  blockedUntilMs: number;
}

const SUBNET_RATE_TABLE = new Map<string, SubnetWindowCounter>();
const WINDOW_MS = 10 * 60 * 1000; // 10 минут
const MAX_CLICKS_PER_SUBNET = 4;

function extractIpv4Subnet24(ip: string): string {
  const parts = ip.split('.');
  return parts.length === 4 ? `${parts[0]}.${parts[1]}.${parts[2]}.0/24` : ip;
}

export function verifyTrafficIntegrity(payload: ClickTelemetryPayload): {
  allowAdRender: boolean;
  ivtScore: number;
  action: 'allow' | 'suppress_adsense_tag' | 'quarantine_subnet_cloud_armor';
} {
  const now = Date.now();
  const subnet = extractIpv4Subnet24(payload.clientIp);
  const key = crypto
    .createHash('sha256')
    .update(`${subnet}:${payload.deviceFingerprintHash}`)
    .digest('hex');

  const record = SUBNET_RATE_TABLE.get(key) || {
    clicksCount: 0,
    firstSeenMs: now,
    blockedUntilMs: 0,
  };

  if (record.blockedUntilMs > now) {
    return {
      allowAdRender: false,
      ivtScore: 0.98,
      action: 'quarantine_subnet_cloud_armor',
    };
  }

  if (now - record.firstSeenMs > WINDOW_MS) {
    record.clicksCount = 0;
    record.firstSeenMs = now;
  }

  record.clicksCount += 1;

  // Эвристический пороговый скоринг: отсутствие движения мыши/тача или всплеск из одной подсети
  const isZeroEntropy = payload.pointerMoveCount < 2;
  const isBurstAttack = record.clicksCount > MAX_CLICKS_PER_SUBNET;

  if (isZeroEntropy || isBurstAttack) {
    record.blockedUntilMs = now + 24 * 60 * 60 * 1000;
    SUBNET_RATE_TABLE.set(key, record);
    return {
      allowAdRender: false,
      ivtScore: 0.95,
      action: 'suppress_adsense_tag',
    };
  }

  SUBNET_RATE_TABLE.set(key, record);
  return {
    allowAdRender: true,
    ivtScore: 0.04,
    action: 'allow',
  };
}

const app = express();
app.use(express.json());

app.post('/api/v1/ad-shield/verify', (req: Request, res: Response) => {
  const decision = verifyTrafficIntegrity(req.body as ClickTelemetryPayload);
  res.status(200).json(decision);
});