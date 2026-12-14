// ==============================================================================
// Выдерживаем пиковый трафик из соцсетей: Google Cloud CDN, автоскейлинг Cloud Run и нулевой CLS
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/safe_viral_ad_unit_ru.tsx
// ==============================================================================

import React, { useEffect, useRef, useState } from 'react';

interface ReservedSlotProps {
  minHeightPx?: number;
  label?: string;
  children: React.ReactNode;
}

export function ReservedLayoutSlot({
  minHeightPx = 250,
  label = 'Информация',
  children
}: ReservedSlotProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <aside
      ref={containerRef}
      aria-label={label}
      style={{ minHeight: minHeightPx }}
      className="my-6 w-full flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50/50"
    >
      {isVisible ? children : null}
    </aside>
  );
}
