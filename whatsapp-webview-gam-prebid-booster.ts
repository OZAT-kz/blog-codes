// ==============================================================================
// «Золотое Дно» локальных гидов: Почему 10 000 просмотров из WhatsApp-чатов ЖК стоят дороже 1 000 000 просмотров в TikTok
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/whatsapp-webview-gam-prebid-booster.ts
// ==============================================================================

export interface HyperlocalGamSignals {
  geo_cluster: string;
  solvency_tier: 'comfort_plus' | 'business_class' | 'elite_residence';
  iab_verticals: string;
  floor_usd: string;
  traffic_origin: string;
}

declare global {
  interface Window {
    googletag: any;
    pbjs: any;
  }
}

function getOrCreateFirstPartyPpid(): string {
  const storageKey = 'ozat_hyperlocal_ppid_v1';
  let existing = localStorage.getItem(storageKey);
  if (!existing) {
    // 64-символьный First-Party идентификатор для Google Ad Manager в WebView без 3P-куки
    const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(32)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    existing = randomHex;
    localStorage.setItem(storageKey, existing);
  }
  return existing;
}

export function initWhatsappWebviewHighCpcAuction(
  adUnitPath: string,
  slotDomId: string
): void {
  const signalNode = document.getElementById('ozat-gam-signals');
  if (!signalNode || !signalNode.textContent) return;

  const signals = JSON.parse(signalNode.textContent) as HyperlocalGamSignals;
  const ppid = getOrCreateFirstPartyPpid();

  const slotContainer = document.getElementById(slotDomId);
  if (slotContainer) {
    // Строгий анти-CLS барьер: резервируем 280px высоты и 120px отступа от интерактивных таблиц
    slotContainer.style.minHeight = '280px';
    slotContainer.style.marginTop = '120px';
  }

  window.googletag = window.googletag || { cmd: [] };
  window.pbjs = window.pbjs || { que: [] };

  window.pbjs.que.push(() => {
    window.pbjs.requestBids({
      timeout: 1000,
      adUnitCodes: [slotDomId],
      bidsBackHandler: () => {
        window.googletag.cmd.push(() => {
          const pubads = window.googletag.pubads();

          // Передача Publisher Provided ID (PPID) спасает цену клика внутри WhatsApp In-App Browser
          pubads.setPublisherProvidedId(ppid);

          Object.entries(signals).forEach(([key, val]) => {
            pubads.setTargeting(key, String(val));
          });

          window.pbjs.setTargetingForGPTAsync([slotDomId]);
          window.googletag
            .defineSlot(adUnitPath, [[336, 280], [300, 250]], slotDomId)
            .addService(pubads);

          window.googletag.enableServices();
          window.googletag.display(slotDomId);
        });
      },
    });
  });
}