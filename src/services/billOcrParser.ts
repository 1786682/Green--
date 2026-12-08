import {
  ClassificationRule,
  ExpenseCategory,
  ParsedBillDraft,
  PaymentPlatform,
} from '../types/expense';

const DEFAULT_KEYWORD_RULES: Array<[string, ExpenseCategory]> = [
  ['外卖', ExpenseCategory.Food],
  ['茶姬', ExpenseCategory.Food],
  ['瑞幸', ExpenseCategory.Food],
  ['星巴克', ExpenseCategory.Food],
  ['麦当劳', ExpenseCategory.Food],
  ['肯德基', ExpenseCategory.Food],
  ['奶茶', ExpenseCategory.Food],
  ['咖啡', ExpenseCategory.Food],
  ['餐饮', ExpenseCategory.Food],
  ['美食', ExpenseCategory.Food],
  ['沙拉', ExpenseCategory.Food],
  ['零食', ExpenseCategory.Food],
  ['打车', ExpenseCategory.Transport],
  ['高德', ExpenseCategory.Transport],
  ['滴滴', ExpenseCategory.Transport],
  ['地铁', ExpenseCategory.Transport],
  ['公交', ExpenseCategory.Transport],
  ['加油', ExpenseCategory.Transport],
  ['停车', ExpenseCategory.Transport],
  ['电影', ExpenseCategory.Entertainment],
  ['影城', ExpenseCategory.Entertainment],
  ['演出', ExpenseCategory.Entertainment],
  ['游戏', ExpenseCategory.Entertainment],
  ['视频', ExpenseCategory.Entertainment],
  ['会员', ExpenseCategory.Entertainment],
  ['纸巾', ExpenseCategory.Home],
  ['水电', ExpenseCategory.Home],
  ['燃气', ExpenseCategory.Home],
  ['物业', ExpenseCategory.Home],
  ['超市', ExpenseCategory.Home],
  ['保护壳', ExpenseCategory.Shopping],
  ['充电器', ExpenseCategory.Shopping],
  ['服饰', ExpenseCategory.Shopping],
  ['旗舰店', ExpenseCategory.Shopping],
];

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeOcrText(raw: string): string {
  // Convert full-width ASCII digits/punctuation to half-width
  let s = raw.replace(/[\uFF01-\uFF5E]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
  );
  // Normalize various dashes and currency signs
  s = s.replace(/[—–−]/g, '-');
  // Fix OCR spaces around decimal dots inside numbers (e.g., "36 . 50" -> "36.50")
  s = s.replace(/(\d)\s*\.\s*(\d{1,2})(?!\d)/g, '$1.$2');
  // Remove thousands separators inside numbers (e.g., "1,299.00" -> "1299.00")
  s = s.replace(/(\d),(\d{3})(?=(?:\.\d{1,2})?(?:\D|$))/g, '$1$2');
  return s;
}

function stripNonAmountNoise(text: string): string {
  return (
    text
      // Dates: 2026-12-07, 2026/12/07, 2026.12.07, 2026年12月07日
      .replace(/\b\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?\b/g, ' ')
      .replace(/\b\d{1,2}月\d{1,2}日?\b/g, ' ')
      // Times: 22:30:15 or 22:30
      .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
      // Percentages: 15% or 15.5%
      .replace(/\d+(?:\.\d+)?%/g, ' ')
      // Long IDs (order numbers, transaction IDs, phone numbers >= 7 digits)
      .replace(/\b\d{7,}\b/g, ' ')
  );
}

function isDiscountLine(line: string): boolean {
  return /(?:优惠|立减|满减|抵扣|红包|代金券|优惠券|省了|共省|积分抵)/.test(
    line
  );
}

function detectPlatform(text: string): PaymentPlatform {
  const ordered: PaymentPlatform[] = [
    PaymentPlatform.Meituan,
    PaymentPlatform.Douyin,
    PaymentPlatform.Taobao,
    PaymentPlatform.JD,
    PaymentPlatform.Alipay,
    PaymentPlatform.Wechat,
  ];
  for (const p of ordered) {
    if (text.includes(p)) {
      return p;
    }
  }
  return PaymentPlatform.Wechat;
}

function parsePositiveAmount(str: string): number | null {
  const val = Number.parseFloat(str);
  if (Number.isFinite(val) && val > 0 && val < 1000000) {
    return Math.round(val * 100) / 100;
  }
  return null;
}

export function extractPrimaryAmount(rawText: string): number | null {
  const normalized = normalizeOcrText(rawText);
  const nonDiscountLines = normalized
    .split(/\r?\n/)
    .filter((line) => !isDiscountLine(line))
    .join('\n');

  const scanTargets = [nonDiscountLines, normalized];

  for (const target of scanTargets) {
    // 1. Explicit payment labels (supports multi-line separation, e.g. "实付\n36.50")
    const labeledRegex =
      /(?:实付款|实付金额|实付|实际支付|实际付款|实扣|已付金额|已付|支付金额|付款金额|交易金额|消费金额|应付金额|应付|合计|总计|总额)\s*[:：]?\s*(?:[¥￥$Y羊半-]|RMB|CNY)?\s*(\d+(?:\.\d{1,2})?)/g;
    let match: RegExpExecArray | null;
    while ((match = labeledRegex.exec(target)) !== null) {
      const val = parsePositiveAmount(match[1]);
      if (val !== null) return val;
    }

    // 2. Currency symbols or common OCR-garbled ¥ (Y, 羊, 半, $)
    const currencyRegex =
      /(?:[¥￥$]|(?:^|[\s(（])[Y羊半](?=\s*-?\d)|RMB|CNY)\s*-?\s*(\d+(?:\.\d{1,2})?)/gi;
    const currencyMatches: number[] = [];
    while ((match = currencyRegex.exec(target)) !== null) {
      const val = parsePositiveAmount(match[1]);
      if (val !== null) currencyMatches.push(val);
    }
    if (currencyMatches.length > 0) {
      return currencyMatches[currencyMatches.length - 1];
    }

    // 3. Sanitized scan without dates, times, and long order numbers
    const clean = stripNonAmountNoise(target);

    // 3a. Negative sign before number (common in WeChat/Alipay payment screenshots: "-26.00" or "-16")
    const negativeRegex = /(?:^|[\s\n])-\s*(\d+(?:\.\d{1,2})?)(?=\s|$|元)/g;
    while ((match = negativeRegex.exec(clean)) !== null) {
      const val = parsePositiveAmount(match[1]);
      if (val !== null) return val;
    }

    // 3b. Number followed by 元 (e.g. "36元", "36.5元")
    const yuanRegex = /(\d+(?:\.\d{1,2})?)\s*元/g;
    while ((match = yuanRegex.exec(clean)) !== null) {
      const val = parsePositiveAmount(match[1]);
      if (val !== null) return val;
    }

    // 3c. Standalone 2-decimal number (most receipts when OCR drops the ¥ glyph)
    const twoDecimalRegex = /(?<!\d)(\d{1,6}\.\d{2})(?!\d)/g;
    const twoDecimals: number[] = [];
    while ((match = twoDecimalRegex.exec(clean)) !== null) {
      const val = parsePositiveAmount(match[1]);
      if (val !== null) twoDecimals.push(val);
    }
    if (twoDecimals.length > 0) {
      return twoDecimals[0];
    }

    // 3d. Standalone 1-decimal number (e.g. "36.5")
    const oneDecimalRegex = /(?<!\d)(\d{1,6}\.\d)(?!\d)/g;
    while ((match = oneDecimalRegex.exec(clean)) !== null) {
      const val = parsePositiveAmount(match[1]);
      if (val !== null) return val;
    }
  }

  return null;
}

function extractMerchant(
  rawText: string,
  fallbackPlatform: PaymentPlatform
): string {
  const text = normalizeOcrText(rawText);
  const labeledMatch = text.match(
    /(?:商户名称|商户|收款方|店铺|卖家|商品|商家)[：:]\s*([^\s\n]+)/
  );
  if (labeledMatch && labeledMatch[1]) {
    return labeledMatch[1].slice(0, 20);
  }

  const noiseWords = [
    '美团外卖',
    '美团',
    '微信支付凭证',
    '微信支付',
    '支付宝',
    '抖音商城',
    '淘宝',
    '京东支付',
    '支付成功',
    '交易成功',
    '订单已完成',
    '付款成功',
    '实付金额',
    '实付款',
    '应付金额',
    '交易金额',
    '付款金额',
    '账单详情',
    '向商户付款',
    '实付',
  ];

  let cleaned = stripNonAmountNoise(text);
  for (const word of noiseWords) {
    cleaned = cleaned.split(word).join(' ');
  }
  cleaned = cleaned.replace(/[¥￥$Y羊\-]?\s*\d+(?:\.\d{1,2})?\s*元?/g, ' ');
  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !/^[A-Za-z0-9:：.,-]+$/.test(t));
  if (tokens.length > 0) {
    return tokens[0].slice(0, 16);
  }
  return `${fallbackPlatform}消费`;
}

function matchCategory(
  text: string,
  merchant: string,
  platform: PaymentPlatform,
  customRules: ClassificationRule[]
): ExpenseCategory {
  const lowerText = text.toLowerCase();
  const lowerMerchant = merchant.toLowerCase();

  for (const rule of customRules) {
    const kw = rule.keyword.trim().toLowerCase();
    if (kw && (lowerText.includes(kw) || lowerMerchant.includes(kw))) {
      return rule.category;
    }
  }

  for (const [kw, cat] of DEFAULT_KEYWORD_RULES) {
    const lowerKw = kw.toLowerCase();
    if (lowerText.includes(lowerKw) || lowerMerchant.includes(lowerKw)) {
      return cat;
    }
  }

  switch (platform) {
    case PaymentPlatform.Meituan:
      return ExpenseCategory.Food;
    case PaymentPlatform.Taobao:
    case PaymentPlatform.JD:
    case PaymentPlatform.Douyin:
      return ExpenseCategory.Shopping;
    case PaymentPlatform.Wechat:
    case PaymentPlatform.Alipay:
    default:
      return ExpenseCategory.Food;
  }
}

export function parseBillOCR(
  rawText: string,
  customRules: ClassificationRule[] = [],
  sourceLabel = '快捷指令传参'
): ParsedBillDraft {
  const text = rawText.trim();
  const platform = detectPlatform(text);
  const amount = extractPrimaryAmount(text) ?? 0;
  const merchant = extractMerchant(text, platform);
  const category = matchCategory(text, merchant, platform, customRules);

  return {
    id: createId(),
    merchant,
    amount,
    platform,
    category,
    sourceLabel,
    rawText: text,
  };
}

function parsePlatform(val: string | null): PaymentPlatform | null {
  if (!val) return null;
  return (Object.values(PaymentPlatform) as string[]).includes(val)
    ? (val as PaymentPlatform)
    : null;
}

function parseCategory(val: string | null): ExpenseCategory | null {
  if (!val) return null;
  return (Object.values(ExpenseCategory) as string[]).includes(val)
    ? (val as ExpenseCategory)
    : null;
}

/**
 * Parses URL query parameters:
 * ?raw=<OCR_TEXT>&silent=0 (also accepts text=, ocr=, content=)
 * or ?platform=美团&amount=36.50&merchant=霸王茶姬&category=餐饮
 */
export function parseIncomingSearchParams(
  search: string,
  customRules: ClassificationRule[] = []
): { draft: ParsedBillDraft; silentSave: boolean } | null {
  const params = new URLSearchParams(search);
  const raw =
    params.get('raw') ??
    params.get('text') ??
    params.get('ocr') ??
    params.get('content');
  const platParam = params.get('platform');
  const amtParam = params.get('amount');
  const merchParam = params.get('merchant');
  const catParam = params.get('category') ?? params.get('cat');

  if (!raw && !platParam && !amtParam && !merchParam && !catParam) {
    return null;
  }

  const silentVal = (params.get('silent') ?? '').toLowerCase();
  const silentSave = silentVal === '1' || silentVal === 'true';

  if (raw && raw.trim().length > 0) {
    const draft = parseBillOCR(raw, customRules, '操作按钮截屏');
    const p = parsePlatform(platParam);
    if (p) draft.platform = p;
    if (amtParam) {
      const a = parsePositiveAmount(amtParam);
      if (a !== null) draft.amount = a;
    }
    if (merchParam && merchParam.trim().length > 0) {
      draft.merchant = merchParam.trim();
    }
    const c = parseCategory(catParam);
    if (c) draft.category = c;
    return { draft, silentSave };
  }

  const platform = parsePlatform(platParam) ?? PaymentPlatform.Wechat;
  const amount = amtParam ? parsePositiveAmount(amtParam) ?? 0 : 0;
  const merchant =
    merchParam && merchParam.trim().length > 0
      ? merchParam.trim()
      : `${platform}消费`;
  const explicitCat = parseCategory(catParam);
  const category =
    explicitCat ?? matchCategory(merchant, merchant, platform, customRules);

  return {
    draft: {
      id: createId(),
      merchant,
      amount,
      platform,
      category,
      sourceLabel: '快捷指令传参',
      rawText: search,
    },
    silentSave,
  };
}
