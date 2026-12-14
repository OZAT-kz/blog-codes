// ==============================================================================
// Бюджет сторонних скриптов и оптимизация INP/CLS для контентных веб-порталов в Google Cloud
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/prebid_gam_auction_engine.ts
// ==============================================================================

export interface DeferredTagConfig {
  id: string;
  src: string;
  category: 'analytics' | 'marketing';
  maxBudgetKb: number;
}

export function loadTagWhenIdle(
  tag: DeferredTagConfig,
  hasCategoryConsent: (cat: 'analytics' | 'marketing') => boolean
): void {
  if (typeof window === 'undefined' || !hasCategoryConsent(tag.category)) {
    return;
  }
  if (document.getElementById(tag.id)) {
    return;
  }

  const inject = () => {
    const script = document.createElement('script');
    script.id = tag.id;
    script.src = tag.src;
    script.async = true;
    document.head.appendChild(script);
  };

  if ('requestIdleCallback' in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void })
      .requestIdleCallback(inject, { timeout: 2500 });
  } else {
    setTimeout(inject, 1500);
  }
}
