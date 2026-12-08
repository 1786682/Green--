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
import {
  MonthSelector,
  formatMonthLabel,
  getCurrentMonthKey,
  matchesMonthKey,
} from './MonthSelector';

interface HomeViewProps {
  records: ExpenseRecord[];
  rules: ClassificationRule[];
  isDarkGlass: boolean;
  monthlyBudget: number;
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  onToggleTheme: () => void;
  onOpenQuickAdd: (draft: ParsedBillDraft) => void;
  onAddRecord: (record: ExpenseRecord) => void;
  onDeleteRecord: (id: string) => void;
}

function isSameDay(isoDate: string, ref: Date): boolean {
  const d = new Date(isoDate);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

function formatShortTime(isoDate: string, showYear: boolean): string {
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
  if (showYear || date.getFullYear() !== now.getFullYear()) {
    return `${date.getFullYear()}-${mo}-${da}`;
  }
  return `${mo}-${da}`;
}

export const HomeView: React.FC<HomeViewProps> = ({
  records,
  rules,
  isDarkGlass,
  monthlyBudget,
  selectedMonth,
  onChangeMonth,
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
  const currentMonthKey = getCurrentMonthKey();
  const isViewingCurrentMonth = selectedMonth === currentMonthKey;
  const isViewingAll = selectedMonth === 'ALL';

  const headerBadgeText = isViewingAll
    ? '全部'
    : `${Number(selectedMonth.split('-')[1])}月`;

  const monthScopedRecords = useMemo(
    () => records.filter((r) => matchesMonthKey(r.createdAt, selectedMonth)),
    [records, selectedMonth]
  );

  const monthTotal = useMemo(
    () => monthScopedRecords.reduce((sum, r) => sum + r.amount, 0),
    [monthScopedRecords]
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
      if (!selectedPlatformFilter) return monthScopedRecords;
      return monthScopedRecords.filter(
        (r) => r.platform === selectedPlatformFilter
      );
    }
    if (!selectedCategoryFilter) return monthScopedRecords;
    return monthScopedRecords.filter(
      (r) => r.category === selectedCategoryFilter
    );
  }, [
    monthScopedRecords,
    dimension,
    selectedPlatformFilter,
    selectedCategoryFilter,
  ]);

  const activeFilterName =
    dimension === HomeDimension.Platform
      ? selectedPlatformFilter
      : selectedCategoryFilter;

  const platformTotals = useMemo(() => {
    const totals: Record<PaymentPlatform, number> = {
      [PaymentPlatform.Wechat]: 0,
      [PaymentPlatform.Alipay]: 0,
      [PaymentPlatform.Meituan]: 0,
      [PaymentPlatform.Douyin]: 0,
      [PaymentPlatform.Taobao]: 0,
      [PaymentPlatform.JD]: 0,
    };
    for (const r of monthScopedRecords) {
      totals[r.platform] = (totals[r.platform] ?? 0) + r.amount;
    }
    return totals;
  }, [monthScopedRecords]);

  const categoryTotals = useMemo(() => {
    const totals: Record<ExpenseCategory, number> = {
      [ExpenseCategory.Food]: 0,
      [ExpenseCategory.Transport]: 0,
      [ExpenseCategory.Shopping]: 0,
      [ExpenseCategory.Home]: 0,
      [ExpenseCategory.Entertainment]: 0,
    };
    for (const r of monthScopedRecords) {
      totals[r.category] = (totals[r.category] ?? 0) + r.amount;
    }
    return totals;
  }, [monthScopedRecords]);

  const showToast = (text: string) => {
    setToastMessage(text);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === text ? null : prev));
    }, 2000);
  };

  const handleClipboardOrPasteParse = async () => {
    let clipboardText = '';
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        clipboardText = await navigator.clipboard.readText();
      }
    } catch {
      clipboardText = '';
    }

    if (clipboardText.trim().length > 0) {
      const draft = parseBillOCR(clipboardText, rules, '剪贴板识别');
      onOpenQuickAdd(draft);
    } else {
      onOpenQuickAdd({
        id: generateId(),
        merchant: '',
        amount: 0,
        platform: PaymentPlatform.Wechat,
        category: ExpenseCategory.Food,
        sourceLabel: '粘贴文本识别',
        rawText: '',
      });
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
    if (!isViewingCurrentMonth && !isViewingAll) {
      onChangeMonth(currentMonthKey);
    }
    showToast('☕ 已速记 瑞幸咖啡 -¥16');
  };

  const ratio =
    monthlyBudget > 0 && !isViewingAll
      ? Math.min(1, monthTotal / monthlyBudget)
      : 0;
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
    <div className="relative space-y-3.5 px-4 pb-24 pt-4">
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

      {/* Clean Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <PopCubeLogo />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono-num text-[15px] font-bold tracking-tight">
                POP_CUBE
              </span>
              <span
                className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none text-black"
                style={{ backgroundColor: POP_PALETTE.lime }}
              >
                {headerBadgeText}
              </span>
            </div>
            <div className="text-xs opacity-60">极速像素账本</div>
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
              <Sun className="h-3.5 w-3.5" strokeWidth={2.4} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={2.4} />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenQuickAdd({
                id: generateId(),
                merchant: '',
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

      {/* Month Switcher */}
      <MonthSelector
        selectedMonth={selectedMonth}
        onChangeMonth={onChangeMonth}
        isDark={isDarkGlass}
      />

      {/* Focused Hero Summary Card */}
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
            <div className="font-mono-num text-xs font-medium text-white/85">
              {isViewingAll
                ? '累计总支出'
                : isViewingCurrentMonth
                ? '本月总支出'
                : `${formatMonthLabel(selectedMonth)}支出`}
            </div>
            <div className="font-mono-num mt-1 text-[32px] font-bold leading-tight text-white">
              ¥{monthTotal.toFixed(2)}
            </div>
          </div>

          <div className="text-right">
            <div className="font-mono-num text-[11px] font-medium text-white/80">
              {isViewingCurrentMonth ? '今日支出' : '当期笔数'}
            </div>
            <div className="font-mono-num mt-0.5 text-[15px] font-bold text-[#D9F99D]">
              {isViewingCurrentMonth
                ? `¥${todayTotal.toFixed(2)}`
                : `${monthScopedRecords.length} 笔`}
            </div>
          </div>
        </div>

        {!isViewingAll && (
          <div className="mt-3.5 space-y-1.5">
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
                    className="h-[10px] rounded-[2px] border border-white/25 transition-colors"
                    style={{
                      backgroundColor: active
                        ? clashColors[colorIndex]
                        : 'rgba(255,255,255,0.14)',
                    }}
                  />
                );
              })}
            </div>
            <div className="font-mono-num flex items-center justify-between text-[11px] font-medium text-white/85">
              <span>已用 {usedPct}%</span>
              <span>
                余 ¥{Math.round(remaining)} / ¥{Math.round(monthlyBudget)}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Streamlined Quick Action Row */}
      <section className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={handleClipboardOrPasteParse}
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
              <Scan className="h-4 w-4" strokeWidth={2.4} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold">
                粘贴 / 剪贴板识单
              </div>
              <div className="text-[11px] opacity-65">
                自动提取金额与商户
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
            className="flex h-full items-center gap-2 rounded-[4px] px-3 py-2.5"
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

      {/* Clean Compact Filter Grid */}
      <DiagonalGlassCard
        isDark={isDarkGlass}
        className="space-y-2.5 rounded-[5px] p-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold opacity-85">分类筛选</span>
            {activeFilterName && (
              <button
                type="button"
                onClick={() => {
                  setSelectedPlatformFilter(null);
                  setSelectedCategoryFilter(null);
                }}
                className="cursor-pointer rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white"
                style={{ backgroundColor: POP_PALETTE.vermilion }}
              >
                {activeFilterName} ✕
              </button>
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
                      ? 'font-medium text-white/70'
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
          <div className="grid grid-cols-3 gap-1.5">
            {ALL_PLATFORMS.map((plat) => {
              const meta = PLATFORM_META[plat];
              const val = platformTotals[plat] ?? 0;
              const active = selectedPlatformFilter === plat;
              return (
                <button
                  key={plat}
                  type="button"
                  onClick={() =>
                    setSelectedPlatformFilter(active ? null : plat)
                  }
                  className={`flex cursor-pointer items-center justify-between rounded-[4px] border px-2 py-2 text-left transition active:scale-[0.98] ${
                    active
                      ? isDarkGlass
                        ? 'bg-white/15'
                        : 'bg-white/90'
                      : isDarkGlass
                      ? 'border-white/10 bg-white/5 hover:bg-white/10'
                      : 'border-black/8 bg-white/45 hover:bg-white/70'
                  }`}
                  style={
                    active
                      ? {
                          borderColor: meta.badgeBackground,
                          borderWidth: '1.5px',
                        }
                      : undefined
                  }
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <span>{meta.emoji}</span>
                    <span>{plat}</span>
                  </span>
                  <span className="font-mono-num text-[11px] font-bold opacity-80">
                    ¥{Math.round(val)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {ALL_CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const val = categoryTotals[cat] ?? 0;
              const active = selectedCategoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setSelectedCategoryFilter(active ? null : cat)
                  }
                  className={`flex cursor-pointer items-center justify-between rounded-[4px] border px-2 py-2 text-left transition active:scale-[0.98] ${
                    active
                      ? isDarkGlass
                        ? 'bg-white/15'
                        : 'bg-white/90'
                      : isDarkGlass
                      ? 'border-white/10 bg-white/5 hover:bg-white/10'
                      : 'border-black/8 bg-white/45 hover:bg-white/70'
                  }`}
                  style={
                    active
                      ? { borderColor: meta.blockColor, borderWidth: '1.5px' }
                      : undefined
                  }
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <span>{meta.emoji}</span>
                    <span>{cat}</span>
                  </span>
                  <span className="font-mono-num text-[11px] font-bold opacity-80">
                    ¥{Math.round(val)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </DiagonalGlassCard>

      {/* Clean Records List */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold opacity-75">
            {activeFilterName
              ? `${activeFilterName} · 明细`
              : `${formatMonthLabel(selectedMonth)} · 账单明细`}
          </h2>
          <span className="font-mono-num text-[11px] opacity-55">
            共 {filteredRecords.length} 笔
          </span>
        </div>

        {filteredRecords.length === 0 ? (
          <DiagonalGlassCard
            isDark={isDarkGlass}
            className="rounded-[4px] px-4 py-8 text-center text-xs opacity-70"
          >
            {records.length === 0
              ? '暂无账单记录，点击右上角「+ 记一笔」或「粘贴 / 剪贴板识单」开始记账'
              : `${formatMonthLabel(selectedMonth)}暂无符合条件的消费记录`}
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
                      <span className="text-xs opacity-70">
                        {record.category}
                      </span>
                      <span className="font-mono-num text-[11px] opacity-50">
                        {formatShortTime(record.createdAt, isViewingAll)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-num text-sm font-bold">
                      -¥{record.amount.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record.id)}
                      title="删除这条记录"
                      aria-label={`删除 ${record.merchant}`}
                      className="cursor-pointer rounded-[3px] p-1 opacity-35 transition hover:bg-red-500/20 hover:text-red-400 hover:opacity-100"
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
