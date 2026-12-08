import {
  ClassificationRule,
  ExpenseCategory,
  ExpenseRecord,
  PaymentPlatform,
} from '../types/expense';

const RECORDS_KEY = 'popcube_records_v1';
const RULES_KEY = 'popcube_rules_v1';
const THEME_KEY = 'popcube_is_dark_glass_v1';
const BUDGET_KEY = 'popcube_monthly_budget_v1';
const SEEDED_KEY = 'popcube_seeded_v1';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function defaultSeedRules(): ClassificationRule[] {
  const now = Date.now();
  const defaults: Array<[string, ExpenseCategory]> = [
    ['霸王茶姬', ExpenseCategory.Food],
    ['瑞幸', ExpenseCategory.Food],
    ['外卖', ExpenseCategory.Food],
    ['高德', ExpenseCategory.Transport],
    ['保护壳', ExpenseCategory.Shopping],
    ['充电器', ExpenseCategory.Shopping],
  ];
  return defaults.map(([keyword, category], index) => ({
    id: createId(),
    keyword,
    category,
    createdAt: new Date(now - index * 1000).toISOString(),
  }));
}

function defaultSeedRecords(): ExpenseRecord[] {
  const now = new Date();
  const samples: Array<[string, number, PaymentPlatform, ExpenseCategory, number]> = [
    ['轻食沙拉外卖', 34.5, PaymentPlatform.Meituan, ExpenseCategory.Food, 0],
    ['高德快车通勤', 26.0, PaymentPlatform.Alipay, ExpenseCategory.Transport, 0],
    ['瑞幸生椰拿铁', 16.0, PaymentPlatform.Wechat, ExpenseCategory.Food, 0],
    ['原木纸巾整箱', 52.0, PaymentPlatform.Douyin, ExpenseCategory.Home, 0],
    ['磁吸桌面充', 199.0, PaymentPlatform.JD, ExpenseCategory.Shopping, -1],
    ['纯棉连帽卫衣', 238.0, PaymentPlatform.Taobao, ExpenseCategory.Shopping, -1],
    ['晚场科幻电影', 88.0, PaymentPlatform.Meituan, ExpenseCategory.Entertainment, -2],
  ];

  return samples.map(([merchant, amount, platform, category, dayOffset], idx) => {
    const d = new Date(now);
    d.setDate(d.getDate() + dayOffset);
    d.setMinutes(d.getMinutes() - idx * 17);
    return {
      id: createId(),
      merchant,
      amount,
      platform,
      category,
      createdAt: d.toISOString(),
      note: '',
    };
  });
}

export function loadInitialData(): {
  records: ExpenseRecord[];
  rules: ClassificationRule[];
  isDarkGlass: boolean;
  monthlyBudget: number;
} {
  try {
    const seeded = localStorage.getItem(SEEDED_KEY);
    let records: ExpenseRecord[] = [];
    let rules: ClassificationRule[] = [];

    if (!seeded) {
      records = defaultSeedRecords();
      rules = defaultSeedRules();
      localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
      localStorage.setItem(RULES_KEY, JSON.stringify(rules));
      localStorage.setItem(SEEDED_KEY, '1');
    } else {
      const rawRecords = localStorage.getItem(RECORDS_KEY);
      const rawRules = localStorage.getItem(RULES_KEY);
      records = rawRecords ? (JSON.parse(rawRecords) as ExpenseRecord[]) : [];
      rules = rawRules ? (JSON.parse(rawRules) as ClassificationRule[]) : [];
    }

    const rawDark = localStorage.getItem(THEME_KEY);
    const isDarkGlass = rawDark === null ? true : rawDark === 'true';

    const rawBudget = localStorage.getItem(BUDGET_KEY);
    const parsedBudget = rawBudget ? Number.parseFloat(rawBudget) : 5000;
    const monthlyBudget =
      Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : 5000;

    records.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return { records, rules, isDarkGlass, monthlyBudget };
  } catch {
    return {
      records: defaultSeedRecords(),
      rules: defaultSeedRules(),
      isDarkGlass: true,
      monthlyBudget: 5000,
    };
  }
}

export function saveRecords(records: ExpenseRecord[]): void {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveRules(rules: ClassificationRule[]): void {
  try {
    localStorage.setItem(RULES_KEY, JSON.stringify(rules));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveIsDarkGlass(isDark: boolean): void {
  try {
    localStorage.setItem(THEME_KEY, String(isDark));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveMonthlyBudget(budget: number): void {
  try {
    localStorage.setItem(BUDGET_KEY, String(budget));
  } catch {
    // Ignore storage quota errors
  }
}

export function generateId(): string {
  return createId();
}
