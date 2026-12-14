-- ==============================================================================
-- Когортная сегментация и анализ глубины чтения контентного портала в GA4 и BigQuery
-- Source: OZAT Engineering Hub (https://ozat.kz)
-- GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/ga4_propensity_score_ru.sql
-- ==============================================================================

WITH session_reads AS (
  SELECT
    user_pseudo_id,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'article_category') AS category,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'article_slug') AS slug,
    MAX(CASE WHEN event_name = 'article_deep_read' THEN 1 ELSE 0 END) AS is_deep_read,
    SUM(CASE WHEN event_name = 'user_engagement'
      THEN COALESCE((SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'engagement_time_msec'), 0)
      ELSE 0 END) / 1000.0 AS engagement_sec
  FROM `project_id.analytics_123456789.events_*`
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY))
                          AND FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY))
    AND event_name IN ('page_view', 'article_deep_read', 'user_engagement')
  GROUP BY user_pseudo_id, category, slug
)
SELECT
  COALESCE(category, 'uncategorized') AS category,
  COUNT(*) AS total_reads,
  ROUND(100.0 * AVG(is_deep_read), 1) AS deep_read_rate_pct,
  ROUND(APPROX_QUANTILES(engagement_sec, 100)[OFFSET(50)], 1) AS p50_engagement_sec,
  ROUND(APPROX_QUANTILES(engagement_sec, 100)[OFFSET(95)], 1) AS p95_engagement_sec
FROM session_reads
WHERE slug IS NOT NULL
GROUP BY category
HAVING total_reads >= 50
ORDER BY deep_read_rate_pct DESC;
