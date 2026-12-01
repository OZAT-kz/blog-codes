// ==============================================================================
// Эффект «Умного Хамелеона»: Как заставить бьюти- и лайфстайл-трафик приносить дорогие клики Застройщиков и Клиник
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/chameleon-gam-contextual-slot-orchestrator.ts
// ==============================================================================

export interface ChameleonSlotConfig {
  adUnitPath: string;
  slotElementId: string;
  chameleon_vertical: string;
  iab_tier1_override: string;
  floor_bucket_kzt: string;
}

declare global {
  interface Window {
    googletag: any;
    pbjs: any;
  }
}

export function activateChameleonHighCpcSlot(config: ChameleonSlotConfig): void {
  const slotContainer = document.getElementById(config.slotElementId);
  if (slotContainer) {
    // Защита от CLS и бана за Accidental Clicks: резервируем 280px высоты и 140px отступа от кнопок квиза
    slotContainer.style.minHeight = '280px';
    slotContainer.style.marginTop = '140px';
  }

  window.googletag = window.googletag || { cmd: [] };
  window.pbjs = window.pbjs || { que: [] };

  window.pbjs.que.push(() => {
    window.pbjs.requestBids({
      timeout: 1050,
      adUnitCodes: [config.slotElementId],
      bidsBackHandler: () => {
        window.googletag.cmd.push(() => {
          const pubads = window.googletag.pubads();

          // Переключаем контекст слота с дешевой косметики на застройщиков и частные клиники
          pubads.setTargeting('chameleon_vertical', config.chameleon_vertical);
          pubads.setTargeting('iab_tier1_override', config.iab_tier1_override);
          pubads.setTargeting('family_cfo_decision_maker', 'true');
          pubads.setTargeting('floor_bucket_kzt', config.floor_bucket_kzt);

          window.pbjs.setTargetingForGPTAsync([config.slotElementId]);

          const existingSlots = pubads
            .getSlots()
            .filter((s: any) => s.getSlotElementId() === config.slotElementId);

          if (existingSlots.length > 0) {
            pubads.refresh(existingSlots);
          } else {
            const slot = window.googletag
              .defineSlot(config.adUnitPath, [[336, 280], [300, 250]], config.slotElementId)
              .addService(pubads);
            window.googletag.enableServices();
            window.googletag.display(config.slotElementId);
            pubads.refresh([slot]);
          }
        });
      },
    });
  });
}