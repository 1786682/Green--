export enum PaymentPlatform {
  Wechat = '微信',
  Alipay = '支付宝',
  Meituan = '美团',
  Douyin = '抖音',
  Taobao = '淘宝',
  JD = '京东',
}

export enum ExpenseCategory {
  Food = '餐饮',
  Transport = '交通',
  Shopping = '购物',
  Home = '居家',
  Entertainment = '娱乐',
}

export enum AppTab {
  Home = '首页',
  Insights = '统计',
  Shortcuts = '捷径',
}

export enum HomeDimension {
  Platform = '按平台',
  Category = '按消费',
}

export interface ExpenseRecord {
  id: string;
  merchant: string;
  amount: number;
  platform: PaymentPlatform;
  category: ExpenseCategory;
  createdAt: string; // ISO string
  note: string;
}

export interface ClassificationRule {
  id: string;
  keyword: string;
  category: ExpenseCategory;
  createdAt: string;
}

export interface ParsedBillDraft {
  id: string;
  merchant: string;
  amount: number;
  platform: PaymentPlatform;
  category: ExpenseCategory;
  sourceLabel: string;
  rawText: string;
}

export const POP_PALETTE = {
  lime: '#A3E635',
  vermilion: '#FF4D2D',
  cobalt: '#2563EB',
  emerald: '#10B981',
  purple: '#7C3AED',
  yellow: '#FACC15',
} as const;

export const PLATFORM_META: Record<
  PaymentPlatform,
  {
    emoji: string;
    badgeBackground: string;
    badgeForeground: string;
    gradientColors: [string, string];
  }
> = {
  [PaymentPlatform.Wechat]: {
    emoji: '💬',
    badgeBackground: '#A3E635',
    badgeForeground: '#090D06',
    gradientColors: ['#10B981', '#A3E635'],
  },
  [PaymentPlatform.Alipay]: {
    emoji: '💳',
    badgeBackground: '#2563EB',
    badgeForeground: '#FFFFFF',
    gradientColors: ['#2563EB', '#38BDF8'],
  },
  [PaymentPlatform.Meituan]: {
    emoji: '🛵',
    badgeBackground: '#FACC15',
    badgeForeground: '#090D06',
    gradientColors: ['#F59E0B', '#FACC15'],
  },
  [PaymentPlatform.Douyin]: {
    emoji: '🎵',
    badgeBackground: '#EC4899',
    badgeForeground: '#FFFFFF',
    gradientColors: ['#7C3AED', '#EC4899'],
  },
  [PaymentPlatform.Taobao]: {
    emoji: '🧡',
    badgeBackground: '#FF4D2D',
    badgeForeground: '#FFFFFF',
    gradientColors: ['#FF4D2D', '#FB923C'],
  },
  [PaymentPlatform.JD]: {
    emoji: '🐶',
    badgeBackground: '#DC2626',
    badgeForeground: '#FFFFFF',
    gradientColors: ['#DC2626', '#F43F5E'],
  },
};

export const CATEGORY_META: Record<
  ExpenseCategory,
  {
    emoji: string;
    blockColor: string;
    gradientColors: [string, string];
  }
> = {
  [ExpenseCategory.Food]: {
    emoji: '🍜',
    blockColor: '#10B981',
    gradientColors: ['#10B981', '#A3E635'],
  },
  [ExpenseCategory.Transport]: {
    emoji: '🚕',
    blockColor: '#2563EB',
    gradientColors: ['#2563EB', '#38BDF8'],
  },
  [ExpenseCategory.Shopping]: {
    emoji: '🛍️',
    blockColor: '#FF4D2D',
    gradientColors: ['#FF4D2D', '#FACC15'],
  },
  [ExpenseCategory.Home]: {
    emoji: '🏠',
    blockColor: '#7C3AED',
    gradientColors: ['#7C3AED', '#C084FC'],
  },
  [ExpenseCategory.Entertainment]: {
    emoji: '🎬',
    blockColor: '#EC4899',
    gradientColors: ['#EC4899', '#FB7185'],
  },
};

export const ALL_PLATFORMS: PaymentPlatform[] = [
  PaymentPlatform.Wechat,
  PaymentPlatform.Alipay,
  PaymentPlatform.Meituan,
  PaymentPlatform.Douyin,
  PaymentPlatform.Taobao,
  PaymentPlatform.JD,
];

export const ALL_CATEGORIES: ExpenseCategory[] = [
  ExpenseCategory.Food,
  ExpenseCategory.Transport,
  ExpenseCategory.Shopping,
  ExpenseCategory.Home,
  ExpenseCategory.Entertainment,
];
