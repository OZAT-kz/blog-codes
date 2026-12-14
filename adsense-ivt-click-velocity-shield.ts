// ==============================================================================
// Фильтрация бот-трафика на Google Cloud Armor WAF и гигиена веб-аналитики GA4 для контентных сайтов
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/adsense-ivt-click-velocity-shield.ts
// ==============================================================================

export interface TrafficWindowStats {
  path: string;
  requestsPerMinute: number;
  errorRate4xx: number;
  avgDurationMs: number;
}

export interface AnomalyAlert {
  severity: 'info' | 'warning' | 'critical';
  reason: string;
  recommendedAction: 'observe' | 'tighten_waf_throttle';
}

export function evaluateTrafficTelemetry(stats: TrafficWindowStats): AnomalyAlert {
  if (stats.requestsPerMinute > 600 && stats.errorRate4xx > 0.35) {
    return {
      severity: 'critical',
      reason: 'High request burst with elevated 4xx ratio detected on ' + stats.path,
      recommendedAction: 'tighten_waf_throttle'
    };
  }
  if (stats.requestsPerMinute > 300 && stats.avgDurationMs < 15) {
    return {
      severity: 'warning',
      reason: 'Elevated automated scraping rate detected on ' + stats.path,
      recommendedAction: 'observe'
    };
  }
  return {
    severity: 'info',
    reason: 'Traffic profile within normal operational envelope',
    recommendedAction: 'observe'
  };
}
