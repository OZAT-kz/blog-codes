// ==============================================================================
// Когортная сегментация и анализ глубины чтения контентного портала в GA4 и BigQuery
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/gpt_setup_ru.js
// ==============================================================================

export function initArticleReadingTracker(articleSlug, category) {
  let maxScrollPercent = 0;
  let deepReadSent = false;
  const startedAt = Date.now();

  const onScroll = () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) return;
    const currentPct = Math.round((window.scrollY / docHeight) * 100);
    if (currentPct > maxScrollPercent) {
      maxScrollPercent = currentPct;
    }

    const activeSeconds = Math.round((Date.now() - startedAt) / 1000);
    if (!deepReadSent && maxScrollPercent >= 75 && activeSeconds >= 60) {
      deepReadSent = true;
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'article_deep_read', {
          article_slug: articleSlug,
          article_category: category,
          read_seconds: activeSeconds
        });
      }
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  return () => window.removeEventListener('scroll', onScroll);
}
