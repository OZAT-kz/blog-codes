// ==============================================================================
// Deterministic Workshop Price Policy Layer (Anti-Hallucination Quote Engine)
// Source: OZAT Engineering Hub (https://ozat.kz)
// GitHub: https://github.com/OZAT-kz/blog-codes/blob/main/deterministic-repair-quote-policy-layer.ts
// ==============================================================================

export interface ApprovedServiceCatalogItem {
  sku: string;
  serviceNameRu: string;
  serviceNameKz: string;
  minPriceKzt: number;
  maxPriceKzt: number;
  inStock: boolean;
  requiresMasterInspection: boolean;
}

export interface PolicyValidatedQuote {
  allowed: boolean;
  sku: string | null;
  priceRangeKzt: [number, number] | null;
  escalateToHumanMaster: boolean;
  replyText: string;
}

const APPROVED_WORKSHOP_CATALOG: Record<string, ApprovedServiceCatalogItem> = {
  'STO-BUMPER-PAINT-LOCAL': {
    sku: 'STO-BUMPER-PAINT-LOCAL',
    serviceNameRu: 'Локальная покраска и пайка бампера (1 элемент)',
    serviceNameKz: 'Бамперді локалды бояу және дәнекерлеу (1 элемент)',
    minPriceKzt: 42000,
    maxPriceKzt: 65000,
    inStock: true,
    requiresMasterInspection: false
  },
  'APPL-BEARING-LG-DIRECT': {
    sku: 'APPL-BEARING-LG-DIRECT',
    serviceNameRu: 'Замена подшипника и сальника (LG Direct Drive 6–8 кг)',
    serviceNameKz: 'Мойынтірек пен тығыздағышты ауыстыру (LG Direct Drive 6–8 кг)',
    minPriceKzt: 28000,
    maxPriceKzt: 36000,
    inStock: true,
    requiresMasterInspection: false
  },
  'FURN-KITCHEN-EGGER-MDF': {
    sku: 'FURN-KITCHEN-EGGER-MDF',
    serviceNameRu: 'Кухонный гарнитур (ЛДСП Egger + фасады МДФ, за пог. метр)',
    serviceNameKz: 'Ас үй жиһазы (ЛДСП Egger + МДФ қасбеттері, қума метріне)',
    minPriceKzt: 185000,
    maxPriceKzt: 245000,
    inStock: true,
    requiresMasterInspection: true
  }
};

export function evaluateQuoteWithPolicyLayer(
  proposedSku: string,
  missingFields: string[],
  lang: 'ru' | 'kz'
): PolicyValidatedQuote {
  // 1. Блокируем неполные запросы до отвлечения живого мастера
  if (missingFields.length > 0) {
    const missingList = missingFields.join(', ');
    return {
      allowed: false,
      sku: null,
      priceRangeKzt: null,
      escalateToHumanMaster: false,
      replyText:
        lang === 'kz'
          ? `Нақты есептеу үшін мына деректер жетіспейді: ${missingList}. Фото немесе мәтінмен жіберіңіз — 15 секундта бекітілген прайс бойынша бағасын айтамын.`
          : `Чтобы назвать точную вилку без гадания, уточните: ${missingList}. Пришлите текстом или чётким фото — за 15 секунд посчитаю строго по прайсу.`
    };
  }

  // 2. Детерминированная сверка с утверждённым каталогом (LLM не имеет права выдумывать цену)
  const item = APPROVED_WORKSHOP_CATALOG[proposedSku];
  if (!item || !item.inStock) {
    return {
      allowed: false,
      sku: null,
      priceRangeKzt: null,
      escalateToHumanMaster: true,
      replyText:
        lang === 'kz'
          ? 'Бұл позиция арнайы тапсырысты немесе шебердің қарауын талап етеді. Карточка жиналды, шебер 15 минут ішінде жауап береді.'
          : 'Позиция требует индивидуального подбора или осмотра. Я уже собрал все данные и передал карточку мастеру — он свяжется в течение 15 минут.'
    };
  }

  // 3. Возвращаем проверенную вилку и предлагаем слот на запись
  const name = lang === 'kz' ? item.serviceNameKz : item.serviceNameRu;
  return {
    allowed: true,
    sku: item.sku,
    priceRangeKzt: [item.minPriceKzt, item.maxPriceKzt],
    escalateToHumanMaster: item.requiresMasterInspection,
    replyText:
      lang === 'kz'
        ? `${name}: бекітілген прайс бойынша ${item.minPriceKzt.toLocaleString('ru-RU')} – ${item.maxPriceKzt.toLocaleString('ru-RU')} ₸. Бүгін 16:00 немесе ертең 11:00-ге жазайық па?`
        : `${name}: по утверждённому прайсу ${item.minPriceKzt.toLocaleString('ru-RU')} – ${item.maxPriceKzt.toLocaleString('ru-RU')} ₸. Записать вас на диагностику/замер сегодня в 16:00 или завтра в 11:00?`
  };
}
