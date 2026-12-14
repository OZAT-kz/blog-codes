// ==============================================================================
// Архитектура локальных справочников микрорайонов и ЖК на Cloud Run: SSR, Open Graph и быстрый WebView
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/hyperlocal-zhk-og-ssr-gam-signals.ts
// ==============================================================================

import express from 'express';
import { Firestore } from '@google-cloud/firestore';

const firestore = new Firestore();

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')
    .replace(/'/g, ''');
}

export async function renderDistrictGuideHandler(
  req: express.Request,
  res: express.Response
) {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) {
    return res.status(400).send('Invalid guide slug');
  }

  const snap = await firestore.doc(`district_guides/${slug}`).get();
  if (!snap.exists) {
    return res.status(404).send('Guide not found');
  }

  const guide = snap.data() as {
    title: string;
    summary: string;
    city: string;
    updatedAt: string;
  };

  res.setHeader(
    'Cache-Control',
    'public, max-age=60, s-maxage=300, stale-while-revalidate=3600'
  );

  const safeTitle = escapeHtml(guide.title);
  const safeSummary = escapeHtml(guide.summary);
  const canonicalUrl = `https://example.kz/guides/${encodeURIComponent(slug)}`;

  return res.status(200).type('html').send(`<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle}</title>
  <meta name="description" content="${safeSummary}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeSummary}" />
  <meta property="og:url" content="${canonicalUrl}" />
</head>
<body>
  <main>
    <h1>${safeTitle}</h1>
    <p>${safeSummary}</p>
    <small>Обновлено: ${escapeHtml(guide.updatedAt)}</small>
  </main>
</body>
</html>`);
}
