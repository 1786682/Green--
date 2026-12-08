import React, { useMemo, useState } from 'react';
import { Moon, Scan, Sun, Trash2 } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_PLATFORMS,
  CATEGORY_META,
  ClassificationRule,
  ExpenseCategory,
  ExpenseRecord,
  HomeDimension,
  PLATFORM_META,
  POP_PALETTE,
  ParsedBillDraft,
  PaymentPlatform,
} from '../types/expense';
import { parseBillOCR } from '../services/billOcrParser';
import { generateId } from '../services/store';
import {
  DiagonalGlassCard,
  PixelCornerBracket,
  PopCubeLogo,
} from './PixelGlass';

interface HomeViewProps {
  records: ExpenseRecord[];
  rules: ClassificationRule[];
  isDarkGlass: boolean;
  monthlyBudget: number;
  onToggleTheme: () => void;
  onOpenQuickAdd: (draft: ParsedBillDraft) => void;
  onAddRecord: (record: ExpenseRecord) => void;
  onDeleteRecord: (id: string) => void;
}

function isSameMonth(isoDate: string, ref: Date): boolean {
  const d = new Date(isoDate);
  return (
    d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth()
  );
}

function isSameDay(isoDate: string, ref: Date): boolean {
  const d = new Date(isoDate);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

function formatShortTime(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  if (isSameDay(isoDate, now)) {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(isoDate, yesterday)) {
    return '昨天';
  }
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const da = String(date.getDate()).padStart(2, '0');
  return `${mo}-${da}`;
}

export const HomeView: React.FC<HomeViewProps> = ({
  records,
  rules,
  isDarkGlass,
  monthlyBudget,
  onToggleTheme,
  onOpenQuickAdd,
  onAddRecord,
  onDeleteRecord,
}) => {
  const [dimension, setDimension] = useState<HomeDimension>(
    HomeDimension.Platform
  );
  const [selectedPlatformFilter, setSelectedPlatformFilter] =
    useState<PaymentPlatform | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] =
    useState<ExpenseCategory | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const now = useMemo(() => new Date(), []);
  const currentMonthBadge = `${now.getMonth() + 1}月`;

  const monthTotal = useMemo(
    () =>
      records
        .filter((r) => isSameMonth(r.createdAt, now))
        .reduce((sum, r) => sum + r.amount, 0),
    [records, now]
  );

  const todayTotal = useMemo(
    () =>
      records
        .filter((r) => isSameDay(r.createdAt, now))
        .reduce((sum, r) => sum + r.amount, 0),
    [records, now]
  );

  const filteredRecords = useMemo(() => {
    if (dimension === HomeDimension.Platform) {
      if (!selectedPlatformFilter) return records;
      return records.filter((r) => r.platform === selectedPlatformFilter);
    }
    if (!selectedCategoryFilter) return records;
    return records.filter((r) => r.category === selectedCategoryFilter);
  }, [records, dimension, selectedPlatformFilter, selectedCategoryFilter]);

  const activeFilterName =
    dimension === HomeDimension.Platform
      ? selectedPlatformFilter
      : selectedCategoryFilter;

  const platformStats = useMemo(() => {
    const totals: Record<PaymentPlatform, number> = {
      [PaymentPlatform.Wechat]: 0,
      [PaymentPlatform.Alipay]: 0,
      [PaymentPlatform.Meituan]: 0,
      [PaymentPlatform.Douyin]: 0,
      [PaymentPlatform.Taobao]: 0,
      [PaymentPlatform.JD]: 0,
    };
    for (const r of records) {
      totals[r.platform] = (totals[r.platform] ?? 0) + r.amount;
    }
    const maxVal = Math.max(1, ...Object.values(totals));
    return { totals, maxVal };
  }, [records]);

  const categoryStats = useMemo(() => {
    const totals: Record<ExpenseCategory, number> = {
      [ExpenseCategory.Food]: 0,
      [ExpenseCategory.Transport]: 0,
      [ExpenseCategory.Shopping]: 0,
      [ExpenseCategory.Home]: 0,
      [ExpenseCategory.Entertainment]: 0,
    };
    for (const r of records) {
      totals[r.category] = (totals[r.category] ?? 0) + r.amount;
    }
    const maxVal = Math.max(1, ...Object.values(totals));
    return { totals, maxVal };
  }, [records]);

  const showToast = (text: string) => {
    setToastMessage(text);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === text ? null : prev));
    }, 2000);
  };

  const handleClipboardParse = async () => {
    let clipboardText = '';
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        clipboardText = await navigator.clipboard.readText();
      }
    } catch {
      clipboardText = '';
    }

    if (clipboardText.trim().length > 0) {
      const draft = parseBillOCR(clipboardText, rules, '剪贴板截屏识别');
      onOpenQuickAdd(draft);
    } else {
      const sample = parseBillOCR(
        '美团外卖 支付成功 实付 ¥36.50 商户：霸王茶姬',
        rules,
        '快捷识别演示'
      );
      onOpenQuickAdd(sample);
    }
  };

  const handleQuickCoffee = () => {
    onAddRecord({
      id: generateId(),
      merchant: '瑞幸咖啡',
      amount: 16.0,
      platform: PaymentPlatform.Wechat,
      category: ExpenseCategory.Food,
      createdAt: new Date().toISOString(),
      note: '',
    });
    showToast('☕ 已速记 瑞幸咖啡 -¥16');
  };

  const ratio = monthlyBudget > 0 ? Math.min(1, monthTotal / monthlyBudget) : 0;
  const usedPct = Math.round(ratio * 100);
  const remaining = Math.max(0, monthlyBudget - monthTotal);
  const blockCount = 14;
  const filledCount = Math.min(blockCount, Math.round(ratio * blockCount));
  const clashColors = [
    POP_PALETTE.lime,
    POP_PALETTE.lime,
    POP_PALETTE.emerald,
    POP_PALETTE.emerald,
    POP_PALETTE.cobalt,
    POP_PALETTE.cobalt,
    POP_PALETTE.purple,
    POP_PALETTE.purple,
    POP_PALETTE.yellow,
    POP_PALETTE.vermilion,
  ];

  return (
    <div className="relative space-y-3.5 px-4 pb-24 pt-3">
      {toastMessage && (
        <div className="fixed left-1/2 top-3 z-40 -translate-x-1/2">
          <div
            className="font-mono-num rounded-[4px] px-3 py-1.5 text-xs font-bold text-black shadow-lg"
            style={{ backgroundColor: POP_PALETTE.lime }}
          >
            {toastMessage}
          </div>
        </div>
      )}

      {/* Header Row */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <PopCubeLogo />
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-mono-num text-[15px] font-bold tracking-tight">
                POP_CUBE
              </span>
              <span
                className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none text-black"
                style={{ backgroundColor: POP_PALETTE.lime }}
              >
                {currentMonthBadge}
              </span>
            </div>
            <span className="text-xs opacity-68">撞色像素 · 极速账本</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="切换深浅玻璃主题"
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-[4px] transition active:scale-95 ${
              isDarkGlass ? 'diagonal-glass-dark' : 'diagonal-glass-light'
            }`}
          >
            {isDarkGlass ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={2.5} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={2.5} />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenQuickAdd({
                id: generateId(),
                merchant: '日常消费',
                amount: 0,
                platform: PaymentPlatform.Wechat,
                category: ExpenseCategory.Food,
                sourceLabel: '手动记一笔',
                rawText: '',
              })
            }
            className="cursor-pointer rounded-[4px] px-3 py-2 text-xs font-bold text-white transition active:scale-95"
            style={{ backgroundColor: POP_PALETTE.vermilion }}
          >
            + 记一笔
          </button>
        </div>
      </header>

      {/* Hero Summary Card */}
      <section
        className={`relative rounded-[6px] p-4 ${
          isDarkGlass ? 'hero-clash-dark' : 'hero-clash-light'
        }`}
      >
        <PixelCornerBracket color={POP_PALETTE.lime} position="top-left" />
        <PixelCornerBracket
          color={POP_PALETTE.vermilion}
          position="bottom-right"
        />

        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono-num text-xs font-medium text-white/90">
                本月总支出
              </span>
              <span
                className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white"
                style={{ backgroundColor: POP_PALETTE.cobalt }}
              >
                6 平台
              </span>
            </div>
            <div className="font-mono-num mt-1 text-[32px] font-bold leading-tight text-white">
              ¥{monthTotal.toFixed(2)}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span
              className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white"
              style={{ backgroundColor: POP_PALETTE.vermilion }}
            >
              今日
            </span>
            <span className="font-mono-num text-[15px] font-bold text-[#D9F99D]">
              ¥{todayTotal.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="grid grid-cols-14 gap-1">
            {Array.from({ length: blockCount }).map((_, index) => {
              const active = index < filledCount;
              const colorIndex = Math.min(
                clashColors.length - 1,
                Math.floor((index / blockCount) * clashColors.length)
              );
              return (
                <div
                  key={index}
                  className="h-[11px] rounded-[2px] border border-white/25 transition-colors"
                  style={{
                    backgroundColor: active
                      ? clashColors[colorIndex]
                      : 'rgba(255,255,255,0.15)',
                  }}
                />
              );
            })}
          </div>
          <div className="font-mono-num flex items-center justify-between text-[11px] font-medium text-white/85">
            <span>USED {usedPct}%</span>
            <span>
              余 ¥{Math.round(remaining)} / {Math.round(monthlyBudget)}
            </span>
          </div>
        </div>
      </section>

      {/* Quick Action Row */}
      <section className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={handleClipboardParse}
          className="relative flex-1 cursor-pointer text-left transition active:scale-[0.99]"
        >
          <DiagonalGlassCard
            isDark={isDarkGlass}
            className="flex h-full items-center gap-2.5 rounded-[4px] p-2.5"
          >
            <PixelCornerBracket color={POP_PALETTE.lime} position="top-left" />
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] text-black"
              style={{ backgroundColor: POP_PALETTE.lime }}
            >
              <Scan className="h-4 w-4" strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold">
                操作按钮 · 剪贴板识单
              </div>
              <div className="font-mono-num text-[11px] opacity-70">
                URL 捷径传参
              </div>
            </div>
          </DiagonalGlassCard>
        </button>

        <button
          type="button"
          onClick={handleQuickCoffee}
          className="cursor-pointer text-left transition active:scale-[0.98]"
        >
          <DiagonalGlassCard
            isDark={isDarkGlass}
            className="flex h-full items-center gap-2 rounded-[4px] p-2.5"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-[3px] text-[15px]"
              style={{ backgroundColor: POP_PALETTE.yellow }}
            >
              ☕
            </span>
            <div>
              <div className="text-xs font-bold leading-tight">咖啡</div>
              <div className="font-mono-num text-[11px] font-bold opacity-75">
                -¥16
              </div>
            </div>
          </DiagonalGlassCard>
        </button>
      </section>

      {/* Dual Classification Panel */}
      <DiagonalGlassCard
        isDark={isDarkGlass}
        className="space-y-2.5 rounded-[5px] p-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="font-mono-num text-xs font-bold">首页分类</span>
            {activeFilterName && (
              <span
                className="rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white"
                style={{ backgroundColor: POP_PALETTE.vermilion }}
              >
                {activeFilterName}
              </span>
            )}
          </div>

          <div
            className={`flex gap-0.5 rounded-[4px] p-0.5 ${
              isDarkGlass ? 'bg-black/30' : 'bg-black/8'
            }`}
          >
            {[HomeDimension.Platform, HomeDimension.Category].map((dim) => {
              const selected = dimension === dim;
              return (
                <button
                  key={dim}
                  type="button"
                  onClick={() => {
                    setDimension(dim);
                    setSelectedPlatformFilter(null);
                    setSelectedCategoryFilter(null);
                  }}
                  className={`cursor-pointer rounded-[3px] px-2.5 py-1 text-xs transition ${
                    selected
                      ? 'font-bold text-black'
                      : isDarkGlass
                      ? 'font-medium text-white/75'
                      : 'font-medium text-black/65'
                  }`}
                  style={
                    selected
                      ? { backgroundColor: POP_PALETTE.lime }
                      : undefined
                  }
                >
                  {dim}
                </button>
              );
            })}
          </div>
        </div>

        {dimension === HomeDimension.Platform ? (
          <div className="grid grid-cols-3 gap-2">
            {ALL_PLATFORMS.map((plat) => {
              const meta = PLATFORM_META[plat];
              const val = platformStats.totals[plat] ?? 0;
              const pct = Math.max(0.12, val / platformStats.maxVal);
              const active = selectedPlatformFilter === plat;
              return (
                <button
                  key={plat}
                  type="button"
                  onClick={() =>
                    setSelectedPlatformFilter(active ? null : plat)
                  }
                  className="cursor-pointer text-left transition active:scale-[0.98]"
                >
                  <DiagonalGlassCard
                    isDark={isDarkGlass}
                    highlightBorder={active ? meta.badgeBackground : undefined}
                    className="space-y-1.5 rounded-[4px] p-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="flex h-[22px] w-[22px] items-center justify-center rounded-[2px] text-xs"
                        style={{
                          backgroundColor: meta.badgeBackground,
                          color: meta.badgeForeground,
                        }}
                      >
                        {meta.emoji}
                      </span>
                      <span className="truncate text-xs font-bold">{plat}</span>
                    </div>
                    <div className="font-mono-num text-[13px] font-bold">
                      ¥{Math.round(val)}
                    </div>
                    <div
                      className={`h-[5px] w-full overflow-hidden rounded-[1px] ${
                        isDarkGlass ? 'bg-white/12' : 'bg-black/8'
                      }`}
                    >
                      <div
                        className="h-full rounded-[1px] transition-all duration-300"
                        style={{
                          width: `${Math.min(100, pct * 100)}%`,
                          background: `linear-gradient(90deg, ${meta.gradientColors[0]}, ${meta.gradientColors[1]})`,
                        }}
                      />
                    </div>
                  </DiagonalGlassCard>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {ALL_CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const val = categoryStats.totals[cat] ?? 0;
              const pct = Math.max(0.12, val / categoryStats.maxVal);
              const active = selectedCategoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setSelectedCategoryFilter(active ? null : cat)
                  }
                  className="cursor-pointer text-left transition active:scale-[0.98]"
                >
                  <DiagonalGlassCard
                    isDark={isDarkGlass}
                    highlightBorder={active ? meta.blockColor : undefined}
                    className="space-y-1.5 rounded-[4px] p-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="flex h-[22px] w-[22px] items-center justify-center rounded-[2px] text-xs text-white"
                        style={{ backgroundColor: meta.blockColor }}
                      >
                        {meta.emoji}
                      </span>
                      <span className="truncate text-xs font-bold">{cat}</span>
                    </div>
                    <div className="font-mono-num text-[13px] font-bold">
                      ¥{Math.round(val)}
                    </div>
                    <div
                      className={`h-[5px] w-full overflow-hidden rounded-[1px] ${
                        isDarkGlass ? 'bg-white/12' : 'bg-black/8'
                      }`}
                    >
                      <div
                        className="h-full rounded-[1px] transition-all duration-300"
                        style={{
                          width: `${Math.min(100, pct * 100)}%`,
                          background: `linear-gradient(90deg, ${meta.gradientColors[0]}, ${meta.gradientColors[1]})`,
                        }}
                      />
                    </div>
                  </DiagonalGlassCard>
                </button>
              );
            })}
          </div>
        )}
      </DiagonalGlassCard>

      {/* Records Section */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-mono-num text-xs font-bold opacity-80">
            {activeFilterName
              ? `${activeFilterName} · 明细流水`
              : '明细流水 · 斜向渐变玻璃'}
          </h2>
          {activeFilterName && (
            <button
              type="button"
              onClick={() => {
                setSelectedPlatformFilter(null);
                setSelectedCategoryFilter(null);
              }}
              className="cursor-pointer rounded-[2px] bg-white/18 px-2 py-0.5 text-xs font-bold transition hover:bg-white/25"
            >
              全部 ✕
            </button>
          )}
        </div>

        {filteredRecords.length === 0 ? (
          <DiagonalGlassCard
            isDark={isDarkGlass}
            className="rounded-[4px] p-5 text-center text-xs opacity-70"
          >
            暂无该分类消费记录，点击右上角「+ 记一笔」或剪贴板识单入账
          </DiagonalGlassCard>
        ) : (
          <div className="space-y-2">
            {filteredRecords.map((record) => {
              const catMeta = CATEGORY_META[record.category];
              const platMeta = PLATFORM_META[record.platform];
              return (
                <DiagonalGlassCard
                  key={record.id}
                  isDark={isDarkGlass}
                  className="group flex items-center gap-3 rounded-[4px] p-3"
                >
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] text-[17px]"
                    style={{ backgroundColor: catMeta.blockColor }}
                  >
                    {catMeta.emoji}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="truncate text-[13px] font-bold">
                      {record.merchant}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none"
                        style={{
                          backgroundColor: platMeta.badgeBackground,
                          color: platMeta.badgeForeground,
                        }}
                      >
                        {record.platform}
                      </span>
                      <span className="text-xs opacity-72">
                        {record.category}
                      </span>
                      <span className="font-mono-num text-[11px] opacity-55">
                        {formatShortTime(record.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-sm font-bold">
                      -¥{record.amount.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record.id)}
                      title="删除这条记录"
                      aria-label={`删除 ${record.merchant}`}
                      className="cursor-pointer rounded-[3px] p-1 opacity-40 transition hover:bg-red-500/20 hover:text-red-400 hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </DiagonalGlassCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
