import React, { useMemo, useState } from 'react';
import {
  ALL_CATEGORIES,
  ALL_PLATFORMS,
  CATEGORY_META,
  ExpenseCategory,
  ExpenseRecord,
  HomeDimension,
  PLATFORM_META,
  POP_PALETTE,
  PaymentPlatform,
} from '../types/expense';
import { DiagonalGlassCard } from './PixelGlass';

interface InsightsViewProps {
  records: ExpenseRecord[];
  isDark: boolean;
}

const WEEKDAY_CN = ['日', '一', '二', '三', '四', '五', '六'];

export const InsightsView: React.FC<InsightsViewProps> = ({
  records,
  isDark,
}) => {
  const [mode, setMode] = useState<HomeDimension>(HomeDimension.Platform);

  const totalAmount = useMemo(
    () => records.reduce((sum, r) => sum + r.amount, 0),
    [records]
  );

  const breakdownRows = useMemo(() => {
    if (mode === HomeDimension.Platform) {
      const grouped: Record<PaymentPlatform, number> = {
        [PaymentPlatform.Wechat]: 0,
        [PaymentPlatform.Alipay]: 0,
        [PaymentPlatform.Meituan]: 0,
        [PaymentPlatform.Douyin]: 0,
        [PaymentPlatform.Taobao]: 0,
        [PaymentPlatform.JD]: 0,
      };
      for (const r of records) {
        grouped[r.platform] = (grouped[r.platform] ?? 0) + r.amount;
      }
      const maxVal = Math.max(1, ...Object.values(grouped));
      return [...ALL_PLATFORMS]
        .sort((a, b) => (grouped[b] ?? 0) - (grouped[a] ?? 0))
        .map((plat) => {
          const meta = PLATFORM_META[plat];
          const amount = grouped[plat] ?? 0;
          return {
            key: plat,
            label: plat,
            emoji: meta.emoji,
            badgeBg: meta.badgeBackground,
            badgeFg: meta.badgeForeground,
            gradient: meta.gradientColors,
            amount,
            pct: totalAmount > 0 ? Math.round((amount / totalAmount) * 100) : 0,
            ratio: amount / maxVal,
          };
        });
    }

    const grouped: Record<ExpenseCategory, number> = {
      [ExpenseCategory.Food]: 0,
      [ExpenseCategory.Transport]: 0,
      [ExpenseCategory.Shopping]: 0,
      [ExpenseCategory.Home]: 0,
      [ExpenseCategory.Entertainment]: 0,
    };
    for (const r of records) {
      grouped[r.category] = (grouped[r.category] ?? 0) + r.amount;
    }
    const maxVal = Math.max(1, ...Object.values(grouped));
    return [...ALL_CATEGORIES]
      .sort((a, b) => (grouped[b] ?? 0) - (grouped[a] ?? 0))
      .map((cat) => {
        const meta = CATEGORY_META[cat];
        const amount = grouped[cat] ?? 0;
        return {
          key: cat,
          label: cat,
          emoji: meta.emoji,
          badgeBg: meta.blockColor,
          badgeFg: '#FFFFFF',
          gradient: meta.gradientColors,
          amount,
          pct: totalAmount > 0 ? Math.round((amount / totalAmount) * 100) : 0,
          ratio: amount / maxVal,
        };
      });
  }, [records, mode, totalAmount]);

  const sevenDaysData = useMemo(() => {
    const now = new Date();
    const list: Array<{ label: string; total: number }> = [];
    for (let offset = -6; offset <= 0; offset++) {
      const day = new Date(now);
      day.setDate(now.getDate() + offset);
      const sum = records
        .filter((r) => {
          const d = new Date(r.createdAt);
          return (
            d.getFullYear() === day.getFullYear() &&
            d.getMonth() === day.getMonth() &&
            d.getDate() === day.getDate()
          );
        })
        .reduce((acc, r) => acc + r.amount, 0);

      const label =
        offset === 0
          ? '今'
          : offset === -1
          ? '昨'
          : WEEKDAY_CN[day.getDay()];
      list.push({ label, total: sum });
    }
    return list;
  }, [records]);

  const maxDayTotal = Math.max(1, ...sevenDaysData.map((d) => d.total));
  const barColors = [
    POP_PALETTE.cobalt,
    POP_PALETTE.purple,
    '#EC4899',
    POP_PALETTE.vermilion,
    POP_PALETTE.yellow,
    POP_PALETTE.emerald,
    POP_PALETTE.lime,
  ];

  return (
    <div className="space-y-3.5 px-4 pb-24 pt-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono-num text-[11px] font-bold opacity-65">
            POP_ANALYTICS
          </div>
          <h1 className="text-[18px] font-bold leading-tight">撞色统计矩阵</h1>
        </div>

        <DiagonalGlassCard isDark={isDark} className="flex gap-0.5 rounded-[4px] p-[3px]">
          {[HomeDimension.Platform, HomeDimension.Category].map((dim) => {
            const active = mode === dim;
            return (
              <button
                key={dim}
                type="button"
                onClick={() => setMode(dim)}
                className={`cursor-pointer rounded-[3px] px-2.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'text-white'
                    : isDark
                    ? 'text-white/70'
                    : 'text-black/70'
                }`}
                style={
                  active ? { backgroundColor: POP_PALETTE.vermilion } : undefined
                }
              >
                {dim}
              </button>
            );
          })}
        </DiagonalGlassCard>
      </div>

      {/* Breakdown Card */}
      <DiagonalGlassCard isDark={isDark} className="space-y-3 rounded-[5px] p-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-bold">
            {mode === HomeDimension.Platform
              ? '六大平台撞色占比'
              : '消费分类撞色占比'}
          </h2>
          <span
            className="font-mono-num rounded-[2px] px-2 py-0.5 text-xs font-bold text-white"
            style={{ backgroundColor: POP_PALETTE.cobalt }}
          >
            ¥{totalAmount.toFixed(2)}
          </span>
        </div>

        <div className="space-y-3">
          {breakdownRows.map((row) => (
            <div key={row.key} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span
                  className="rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none"
                  style={{
                    backgroundColor: row.badgeBg,
                    color: row.badgeFg,
                  }}
                >
                  {row.emoji} {row.label}
                </span>
                <span className="font-mono-num text-xs font-bold">
                  {row.pct}% · ¥{row.amount.toFixed(2)}
                </span>
              </div>

              <div
                className={`h-[9px] w-full overflow-hidden rounded-[2px] ${
                  isDark ? 'bg-white/10' : 'bg-black/8'
                }`}
              >
                <div
                  className="h-full rounded-[2px] transition-all duration-300"
                  style={{
                    width: `${Math.max(2, row.ratio * 100)}%`,
                    background: `linear-gradient(90deg, ${row.gradient[0]}, ${row.gradient[1]})`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </DiagonalGlassCard>

      {/* 7-Day Trend Card */}
      <DiagonalGlassCard isDark={isDark} className="space-y-3 rounded-[5px] p-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-bold">近 7 天撞色柱状图</h2>
          <span
            className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none text-black"
            style={{ backgroundColor: POP_PALETTE.lime }}
          >
            7D
          </span>
        </div>

        <div className="flex h-[118px] items-end gap-2">
          {sevenDaysData.map((item, idx) => {
            const heightRatio =
              item.total > 0 ? Math.max(0.12, item.total / maxDayTotal) : 0.06;
            const barHeight = Math.round(92 * heightRatio);
            return (
              <div
                key={idx}
                className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                title={`${item.label}: ¥${item.total.toFixed(2)}`}
              >
                <span className="font-mono-num text-[10px] opacity-0 transition group-hover:opacity-80">
                  {item.total > 0 ? `¥${Math.round(item.total)}` : ''}
                </span>
                <div
                  className="w-full rounded-[2px] border border-white/45 transition-all duration-300"
                  style={{
                    height: `${barHeight}px`,
                    backgroundColor: barColors[idx % barColors.length],
                  }}
                />
                <span className="font-mono-num text-[11px] font-medium opacity-75">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </DiagonalGlassCard>
    </div>
  );
};
