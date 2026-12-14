// ==============================================================================
// Архитектура локальных справочников микрорайонов и ЖК на Cloud Run: SSR, Open Graph и быстрый WebView
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/whatsapp-webview-gam-prebid-booster.ts
// ==============================================================================

export function lazyMountDistrictWidget(
  container: HTMLElement,
  loader: () => Promise<void>
): () => void {
  let mounted = false;

  const trigger = () => {
    if (mounted) return;
    mounted = true;
    loader().catch(() => {
      // Изоляция ошибки виджета, чтобы не нарушать чтение справочника
    });
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          trigger();
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(container);
    return () => observer.disconnect();
  }

  trigger();
  return () => {};
}
