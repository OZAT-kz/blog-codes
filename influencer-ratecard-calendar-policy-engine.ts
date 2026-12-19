// ==============================================================================
// Influencer Rate Card & Calendar Deterministic Policy Engine
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/influencer-ratecard-calendar-policy-engine.ts
// ==============================================================================

import { DmClassificationResult } from './influencer-dm-intent-classifier-gemini';

export interface CreatorRateCard {
  storiesPackKzt: number;
  reelsIntegrationKzt: number;
  ambassadorMonthKzt: number;
  minAcceptableBarterKzt: number;
  mediaKitPdfUrl: string;
}

export interface PolicyDecision {
  action: 'send_offer_and_notify_creator' | 'polite_barter_decline' | 'silent_ignore' | 'reject_prohibited';
  notifyCreatorTelegram: boolean;
  replyText: string | null;
  quotedPriceKzt: number | null;
}

const CREATOR_APPROVED_RATES: CreatorRateCard = {
  storiesPackKzt: 180000,
  reelsIntegrationKzt: 320000,
  ambassadorMonthKzt: 950000,
  minAcceptableBarterKzt: 200000,
  mediaKitPdfUrl: 'https://ozat.kz/services/ai-integration'
};

export function runCreatorCommercialPolicy(
  lead: DmClassificationResult,
  nextAvailableDates: string[]
): PolicyDecision {
  // 1. Жёсткий комплаенс: блокируем казино, ставки и серые офферы
  if (lead.category === 'scam_or_casino') {
    return {
      action: 'reject_prohibited',
      notifyCreatorTelegram: false,
      replyText:
        lead.language === 'kz'
          ? 'Рахмет, бірақ біз мұндай санаттағы жарнамалық интеграциялармен жұмыс істемейміз.'
          : 'Спасибо за обращение, но мы не размещаем рекламу данной категории.',
      quotedPriceKzt: null
    };
  }

  // 2. Автоматический вежливый отсев мелкого бартера ("торт за 3 сторис")
  if (
    lead.category === 'low_value_barter' ||
    (lead.category === 'high_value_barter' &&
      (lead.barterItemEstimatedValueKzt || 0) < CREATOR_APPROVED_RATES.minAcceptableBarterKzt)
  ) {
    return {
      action: 'polite_barter_decline',
      notifyCreatorTelegram: false,
      replyText:
        lead.language === 'kz'
          ? `Ұсынысыңызға рахмет! Қазіргі уақытта бартер бойынша слоттар жабық. Коммерциялық интеграциялар ${CREATOR_APPROVED_RATES.storiesPackKzt.toLocaleString('ru-RU')} ₸ басталады (Stories пакеті). Бюджет бойынша ыңғайлы болса, жазыңыз!`
          : `Спасибо за предложение! Сейчас слоты по бартеру закрыты. Коммерческие размещения стартуют от ${CREATOR_APPROVED_RATES.storiesPackKzt.toLocaleString('ru-RU')} ₸ (пакет Stories). Если актуален платный формат — с радостью подберём дату!`,
      quotedPriceKzt: CREATOR_APPROVED_RATES.storiesPackKzt
    };
  }

  // 3. Обычные сообщения/хейт не дёргают коммерческий контур
  if (lead.category === 'fan_or_hate') {
    return {
      action: 'silent_ignore',
      notifyCreatorTelegram: false,
      replyText: null,
      quotedPriceKzt: null
    };
  }

  // 4. Коммерческий запрос: строгий расчёт по Rate Card + слоты из Google Calendar
  const priceMap: Record<DmClassificationResult['requestedFormat'], number> = {
    stories_pack: CREATOR_APPROVED_RATES.storiesPackKzt,
    reels_integration: CREATOR_APPROVED_RATES.reelsIntegrationKzt,
    ambassador_month: CREATOR_APPROVED_RATES.ambassadorMonthKzt,
    unspecified: CREATOR_APPROVED_RATES.reelsIntegrationKzt
  };
  const exactPrice = priceMap[lead.requestedFormat];
  const slotsStr = nextAvailableDates.slice(0, 3).join(', ');

  return {
    action: 'send_offer_and_notify_creator',
    notifyCreatorTelegram: true,
    quotedPriceKzt: exactPrice,
    replyText:
      lead.language === 'kz'
        ? `Сәлеметсіз бе! Бекітілген прайс: Stories пакеті — 180 000 ₸, Reels — 320 000 ₸. Жақын бос күндер: ${slotsStr}. Ресми шарт және ЭШФ бар. Қай күнді брондайық?`
        : `Добрый день! Актуальный прайс: пакет Stories — 180 000 ₸, Reels-интеграция — 320 000 ₸. Ближайшие свободные даты в календаре: ${slotsStr}. Работаем по договору/ИП. Какую дату закрепить под ваш бриф?`
  };
}
