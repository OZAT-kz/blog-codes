// ==============================================================================
// Интерактивный сметный калькулятор и серверная аналитика GA4 для производственного МСБ на Cloud Run
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/smb-blog-gam-contextual-monetization.ts
// ==============================================================================

export async function trackEstimateEvent(params: {
  clientId: string;
  analyticsConsent: boolean;
  material: string;
  estimateBucketKzt: string;
}) {
  if (!params.analyticsConsent) {
    return { sent: false, reason: 'consent_not_granted' };
  }

  const measurementId = process.env.GA4_MEASUREMENT_ID;
  const apiSecret = process.env.GA4_API_SECRET;
  if (!measurementId || !apiSecret) {
    return { sent: false, reason: 'not_configured' };
  }

  const endpoint = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(measurementId)}&api_secret=${encodeURIComponent(apiSecret)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: params.clientId,
      events: [
        {
          name: 'estimate_completed',
          params: {
            facade_material: params.material,
            budget_bucket: params.estimateBucketKzt
          }
        }
      ]
    })
  });

  return { sent: res.ok, status: res.status };
}
