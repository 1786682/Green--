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

function extractPrimaryAmount(text: string): number | null {
  const patterns = [
    /(?:实付|实付款|应付|支付金额|交易金额|合计)[^\d¥￥\-－]{0,8}[¥￥\-－]?\s*(\d+(?:\.\d{1,2})?)/,
    /[¥￥]\s*(\d+(?:\.\d{1,2})?)/,
    /[-－]\s*(\d+\.\d{1,2})/,
    /(\d+\.\d{1,2})\s*元/,
  ];
  for (const regex of patterns) {
    const match = text.match(regex);
    if (match && match[1]) {
      const val = Number.parseFloat(match[1]);
      if (Number.isFinite(val) && val > 0) {
        return val;
      }
    }
  }
  return null;
}

function extractMerchant(text: string, fallbackPlatform: PaymentPlatform): string {
  const labeledMatch = text.match(/(?:商户|收款方|店铺|卖家|商品|商家)[：:]\s*([^\s\n]+)/);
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
    '账单详情',
    '实付',
  ];

  let cleaned = text;
  for (const word of noiseWords) {
    cleaned = cleaned.split(word).join(' ');
  }
  cleaned = cleaned.replace(/[¥￥\-－]?\d+(?:\.\d{1,2})?元?/g, ' ');
  const tokens = cleaned.split(/\s+/).filter((t) => t.length >= 2);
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
 * Parses URL query parameters (replaces popcube://quick-add?... on web):
 * ?raw=<OCR_TEXT>&silent=0
 * or ?platform=美团&amount=36.50&merchant=霸王茶姬&category=餐饮
 */
export function parseIncomingSearchParams(
  search: string,
  customRules: ClassificationRule[] = []
): { draft: ParsedBillDraft; silentSave: boolean } | null {
  const params = new URLSearchParams(search);
  const raw = params.get('raw');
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
      const a = Number.parseFloat(amtParam);
      if (Number.isFinite(a) && a > 0) draft.amount = a;
    }
    if (merchParam && merchParam.trim().length > 0) {
      draft.merchant = merchParam.trim();
    }
    const c = parseCategory(catParam);
    if (c) draft.category = c;
    return { draft, silentSave };
  }

  const platform = parsePlatform(platParam) ?? PaymentPlatform.Wechat;
  const amount = amtParam ? Number.parseFloat(amtParam) || 0 : 0;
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
