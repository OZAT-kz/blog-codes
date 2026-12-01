// ==============================================================================
// «Золотое Дно» локальных гидов: Почему 10 000 просмотров из WhatsApp-чатов ЖК стоят дороже 1 000 000 просмотров в TikTok
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/hyperlocal-zhk-og-ssr-gam-signals.ts
// ==============================================================================

import express, { Request, Response } from 'express';

export interface ZhkClusterProfile {
  clusterId: string;
  displayNameRu: string;
  avgSqmPriceKzt: number;
  solvencyTier: 'comfort_plus' | 'business_class' | 'elite_residence';
  gamVerticals: string[];
  minCpmFloorUsd: number;
}

const ALMATY_ASTANA_ZHK_CLUSTERS: Record<string, ZhkClusterProfile> = {
  'bostandyk-rozybakieva-upper': {
    clusterId: 'bostandyk-rozybakieva-upper',
    displayNameRu: 'Верхний Бостандык / Гагарина — Розыбакиева (Алматы)',
    avgSqmPriceKzt: 890000,
    solvencyTier: 'business_class',
    gamVerticals: ['private_schools_kindergartens', 'family_dentistry', 'interior_design_turnkey'],
    minCpmFloorUsd: 3.4,
  },
  'medeu-dostyk-al-farabi': {
    clusterId: 'medeu-dostyk-al-farabi',
    displayNameRu: 'Медеуский кластер / Аль-Фараби — Достык (Алматы)',
    avgSqmPriceKzt: 1450000,
    solvencyTier: 'elite_residence',
    gamVerticals: ['private_banking_wealth', 'premium_medical_checkup', 'international_education'],
    minCpmFloorUsd: 5.2,
  },
  'yesil-botanical-garden-astana': {
    clusterId: 'yesil-botanical-garden-astana',
    displayNameRu: 'Есильский район / Ботанический сад (Астана)',
    avgSqmPriceKzt: 920000,
    solvencyTier: 'business_class',
    gamVerticals: ['smart_home_engineering', 'auto_detailing_ceramic', 'private_pediatrics'],
    minCpmFloorUsd: 3.6,
  },
};

const app = express();

app.get('/guides/:clusterId/:topicSlug', (req: Request, res: Response) => {
  const { clusterId, topicSlug } = req.params;
  const cluster =
    ALMATY_ASTANA_ZHK_CLUSTERS[clusterId] ||
    ALMATY_ASTANA_ZHK_CLUSTERS['bostandyk-rozybakieva-upper'];

  // Заголовок Cloud CDN для мгновенной распаковки карточки превью роботом WhatsApp/Telegram
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');

  const gamKeyValuesJson = JSON.stringify({
    geo_cluster: cluster.clusterId,
    solvency_tier: cluster.solvencyTier,
    iab_verticals: cluster.gamVerticals.join(','),
    floor_usd: String(cluster.minCpmFloorUsd),
    traffic_origin: 'whatsapp_osi_chat',
  });

  res.status(200).send(`<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <title>Справочник жителей: ${cluster.displayNameRu}</title>
  <meta property="og:title" content="Полезный гайд и калькулятор ОСИ: ${cluster.displayNameRu}" />
  <meta property="og:description" content="Проверенные частные садики, стоматологии без очередей и аудит тарифов паркинга в радиусе 800 метров." />
  <meta property="og:type" content="article" />
  <script id="ozat-gam-signals" type="application/json">${gamKeyValuesJson}</script>
</head>
<body>
  <div id="hyperlocal-guide-root" data-topic="${topicSlug}"></div>
</body>
</html>`);
});