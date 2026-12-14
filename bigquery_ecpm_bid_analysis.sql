-- ==============================================================================
-- Бюджет сторонних скриптов и оптимизация INP/CLS для контентных веб-порталов в Google Cloud
-- Source: OZAT Engineering Hub (https://ozat.kz)
-- GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/bigquery_ecpm_bid_analysis.sql
-- ==============================================================================

SELECT
  page_path,
  metric_name,
  COUNT(*) AS samples,
  APPROX_QUANTILES(metric_value, 100)[OFFSET(75)] AS p75_value,
  APPROX_QUANTILES(metric_value, 100)[OFFSET(95)] AS p95_value
FROM `my_project.web_telemetry.cwv_events`
WHERE event_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 14 DAY)
GROUP BY page_path, metric_name
HAVING samples >= 100
ORDER BY p75_value DESC;
