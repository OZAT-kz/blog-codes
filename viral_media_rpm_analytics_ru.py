# ==============================================================================
# Выдерживаем пиковый трафик из соцсетей: Google Cloud CDN, автоскейлинг Cloud Run и нулевой CLS
# Source: OZAT Engineering Hub (https://ozat.kz)
# GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/viral_media_rpm_analytics_ru.py
# ==============================================================================

from google.cloud import bigquery

def analyze_webview_performance(project_id: str, dataset: str) -> list[dict]:
    client = bigquery.Client(project=project_id)
    query = f"""
        SELECT
            device.category AS device_type,
            COUNT(*) AS pageviews,
            APPROX_QUANTILES(
                (SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'engagement_time_msec'),
                100
            )[OFFSET(50)] AS p50_engagement_ms
        FROM `{project_id}.{dataset}.events_*`
        WHERE event_name = 'page_view'
        GROUP BY device_type
        ORDER BY pageviews DESC
    """
    return [dict(row) for row in client.query(query).result()]
