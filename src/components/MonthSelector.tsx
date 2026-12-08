import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { POP_PALETTE } from '../types/expense';

interface MonthSelectorProps {
  selectedMonth: string; // "YYYY-MM" or "ALL"
  onChangeMonth: (month: string) => void;
  isDark: boolean;
  compact?: boolean;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const base = monthKey === 'ALL' ? getCurrentMonthKey() : monthKey;
  const [yStr, mStr] = base.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'ALL') return '全部月份';
  const [yStr, mStr] = monthKey.split('-');
  return `${yStr}年${Number(mStr)}月`;
}

export function matchesMonthKey(isoDate: string, monthKey: string): boolean {
  if (monthKey === 'ALL') return true;
  const d = new Date(isoDate);
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  return key === monthKey;
}

export const MonthSelector: React.FC<MonthSelectorProps> = ({
  selectedMonth,
  onChangeMonth,
  isDark,
  compact = false,
}) => {
  const currentMonth = getCurrentMonthKey();
  const isAll = selectedMonth === 'ALL';
  const isCurrent = selectedMonth === currentMonth;

  return (
    <div className="flex items-center justify-between gap-2">
      <div
        className={`flex items-center gap-1 rounded-[4px] border px-1 py-1 ${
          isDark
            ? 'border-white/15 bg-black/25 text-white'
            : 'border-black/10 bg-white/60 text-slate-900'
        }`}
      >
        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, -1))}
          aria-label="上个月"
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[3px] transition hover:bg-white/15 active:scale-95"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        {isAll ? (
          <span className="font-mono-num px-2 text-xs font-bold">
            全部月份
          </span>
        ) : (
          <label className="relative flex cursor-pointer items-center px-1.5">
            <span className="font-mono-num text-xs font-bold">
              {formatMonthLabel(selectedMonth)}
            </span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => {
                if (e.target.value) onChangeMonth(e.target.value);
              }}
              aria-label="选择月份"
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        )}

        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, 1))}
          aria-label="下个月"
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[3px] transition hover:bg-white/15 active:scale-95"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-1">
        {!isCurrent && (
          <button
            type="button"
            onClick={() => onChangeMonth(currentMonth)}
            className={`cursor-pointer rounded-[3px] px-2 py-1 text-[11px] font-bold transition active:scale-95 ${
              compact ? '' : 'text-black'
            }`}
            style={{
              backgroundColor: POP_PALETTE.lime,
              color: '#000000',
            }}
          >
            回本月
          </button>
        )}
        <button
          type="button"
          onClick={() => onChangeMonth(isAll ? currentMonth : 'ALL')}
          className={`cursor-pointer rounded-[3px] border px-2 py-1 text-[11px] font-bold transition active:scale-95 ${
            isAll
              ? 'border-transparent text-white'
              : isDark
              ? 'border-white/15 bg-white/8 text-white/75 hover:bg-white/15'
              : 'border-black/10 bg-white/55 text-slate-700 hover:bg-white/80'
          }`}
          style={
            isAll ? { backgroundColor: POP_PALETTE.cobalt } : undefined
          }
        >
          {isAll ? '已选全部' : '全部'}
        </button>
      </div>
    </div>
  );
};
