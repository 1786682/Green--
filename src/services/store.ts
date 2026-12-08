import {
  ClassificationRule,
  ExpenseCategory,
  ExpenseRecord,
} from '../types/expense';

const RECORDS_KEY = 'popcube_records_v1';
const RULES_KEY = 'popcube_rules_v1';
const THEME_KEY = 'popcube_is_dark_glass_v1';
const BUDGET_KEY = 'popcube_monthly_budget_v1';
const CLEANED_SEED_V2_KEY = 'popcube_cleaned_seed_v2';

const LEGACY_SAMPLE_MERCHANTS = new Set([
  '轻食沙拉外卖',
  '高德快车通勤',
  '瑞幸生椰拿铁',
  '原木纸巾整箱',
  '磁吸桌面充',
  '纯棉连帽卫衣',
  '晚场科幻电影',
]);

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function defaultRules(): ClassificationRule[] {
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

export function loadInitialData(): {
  records: ExpenseRecord[];
  rules: ClassificationRule[];
  isDarkGlass: boolean;
  monthlyBudget: number;
} {
  try {
    const rawRecords = localStorage.getItem(RECORDS_KEY);
    let records: ExpenseRecord[] = rawRecords
      ? (JSON.parse(rawRecords) as ExpenseRecord[])
      : [];

    // One-time cleanup of legacy auto-seeded sample records so users start with a clean ledger
    if (!localStorage.getItem(CLEANED_SEED_V2_KEY)) {
      if (
        records.length > 0 &&
        records.every((r) => LEGACY_SAMPLE_MERCHANTS.has(r.merchant))
      ) {
        records = [];
        localStorage.setItem(RECORDS_KEY, JSON.stringify([]));
      }
      localStorage.setItem(CLEANED_SEED_V2_KEY, '1');
    }

    const rawRules = localStorage.getItem(RULES_KEY);
    let rules: ClassificationRule[] = rawRules
      ? (JSON.parse(rawRules) as ClassificationRule[])
      : [];
    if (!rawRules) {
      rules = defaultRules();
      localStorage.setItem(RULES_KEY, JSON.stringify(rules));
    }

    const rawDark = localStorage.getItem(THEME_KEY);
    const isDarkGlass = rawDark === null ? true : rawDark === 'true';

    const rawBudget = localStorage.getItem(BUDGET_KEY);
    const parsedBudget = rawBudget ? Number.parseFloat(rawBudget) : 5000;
    const monthlyBudget =
      Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : 5000;

    records.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return { records, rules, isDarkGlass, monthlyBudget };
  } catch {
    return {
      records: [],
      rules: defaultRules(),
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
