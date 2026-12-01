// ==============================================================================
// «Скликивание от завистников и кара AdSense»: Защита рекламного кабинета блогера и малого бизнеса
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/adsense-ivt-click-velocity-shield.ts
// ==============================================================================

export interface IvtShieldState {
  adClicksLast24h: number;
  lastClickTimestampMs: number;
  isQuarantined: boolean;
  quarantineReason?: 'velocity_limit' | 'headless_webdriver' | 'zero_pointer_entropy';
}

declare global {
  interface Window {
    googletag: any;
  }
}

const STORAGE_KEY = 'ozat_adsense_ivt_guard_v2';
const MAX_CLICKS_PER_24H = 2;
const COOLDOWN_WINDOW_MS = 24 * 60 * 60 * 1000;

function evaluateBrowserBotSignals(): IvtShieldState['quarantineReason'] | null {
  const nav = window.navigator as any;
  if (nav.webdriver === true || Boolean(nav.phantom) || Boolean((window as any).__nightmare)) {
    return 'headless_webdriver';
  }
  if (!nav.languages || nav.languages.length === 0) {
    return 'zero_pointer_entropy';
  }
  return null;
}

export function getIvtShieldStatus(): IvtShieldState {
  const now = Date.now();
  const botSignal = evaluateBrowserBotSignals();
  if (botSignal) {
    return {
      adClicksLast24h: 0,
      lastClickTimestampMs: now,
      isQuarantined: true,
      quarantineReason: botSignal,
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { adClicksLast24h: 0, lastClickTimestampMs: 0, isQuarantined: false };
    }
    const parsed = JSON.parse(raw) as IvtShieldState;
    if (now - parsed.lastClickTimestampMs > COOLDOWN_WINDOW_MS) {
      const resetState: IvtShieldState = {
        adClicksLast24h: 0,
        lastClickTimestampMs: 0,
        isQuarantined: false,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resetState));
      return resetState;
    }
    return parsed;
  } catch {
    return { adClicksLast24h: 0, lastClickTimestampMs: 0, isQuarantined: false };
  }
}

export function registerAdSlotInteractionAndCircuitBreak(slotDomId: string): void {
  const state = getIvtShieldStatus();
  const nextClicks = state.adClicksLast24h + 1;
  const shouldQuarantine = nextClicks >= MAX_CLICKS_PER_24H;

  const updated: IvtShieldState = {
    adClicksLast24h: nextClicks,
    lastClickTimestampMs: Date.now(),
    isQuarantined: shouldQuarantine,
    quarantineReason: shouldQuarantine ? 'velocity_limit' : undefined,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {}

  if (shouldQuarantine && window.googletag) {
    window.googletag.cmd.push(() => {
      // Мгновенно уничтожаем рекламные слоты для этого устройства, спасая AdSense от скликивания
      window.googletag.destroySlots();
    });
    const el = document.getElementById(slotDomId);
    if (el) {
      el.innerHTML =
        '<div style="padding:24px;border-radius:16px;background:#0f172a;color:#f8fafc;text-align:center;">Запишитесь на ИИ-аудит и консультацию OZAT</div>';
    }
  }
}