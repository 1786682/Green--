import React, { useState } from 'react';
import { ClipboardPaste } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_PLATFORMS,
  CATEGORY_META,
  ClassificationRule,
  ExpenseCategory,
  ExpenseRecord,
  PLATFORM_META,
  POP_PALETTE,
  ParsedBillDraft,
  PaymentPlatform,
} from '../types/expense';
import { parseBillOCR } from '../services/billOcrParser';
import { generateId } from '../services/store';
import { AmbientClashBackground, DiagonalGlassCard } from './PixelGlass';

interface QuickAddSheetProps {
  draft: ParsedBillDraft;
  rules: ClassificationRule[];
  isDark: boolean;
  defaultMonth: string; // "YYYY-MM" or "ALL"
  onClose: () => void;
  onSave: (record: ExpenseRecord) => void;
}

function getInitialDateValue(defaultMonth: string): string {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;
  if (defaultMonth === 'ALL') return todayStr;
  const currentMonth = todayStr.slice(0, 7);
  if (defaultMonth === currentMonth) return todayStr;
  return `${defaultMonth}-01`;
}

export const QuickAddSheet: React.FC<QuickAddSheetProps> = ({
  draft,
  rules,
  isDark,
  defaultMonth,
  onClose,
  onSave,
}) => {
  const [rawOcrText, setRawOcrText] = useState(draft.rawText);
  const [showOcrBox, setShowOcrBox] = useState(
    draft.rawText.trim().length > 0 || draft.sourceLabel === '粘贴文本识别'
  );
  const [amountText, setAmountText] = useState(
    draft.amount > 0 ? draft.amount.toFixed(2) : ''
  );
  const [merchant, setMerchant] = useState(draft.merchant);
  const [platform, setPlatform] = useState<PaymentPlatform>(draft.platform);
  const [category, setCategory] = useState<ExpenseCategory>(draft.category);
  const [dateStr, setDateStr] = useState(() =>
    getInitialDateValue(defaultMonth)
  );
  const [errorTip, setErrorTip] = useState(false);

  const platMeta = PLATFORM_META[platform];

  const handleOcrTextChange = (text: string) => {
    setRawOcrText(text);
    if (!text.trim()) return;
    const parsed = parseBillOCR(text, rules, draft.sourceLabel);
    if (parsed.amount > 0) {
      setAmountText(parsed.amount.toFixed(2));
      setErrorTip(false);
    }
    setMerchant(parsed.merchant);
    setPlatform(parsed.platform);
    setCategory(parsed.category);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number.parseFloat(amountText.replace(/,/g, '.'));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorTip(true);
      return;
    }

    const finalMerchant =
      merchant.trim().length > 0 ? merchant.trim() : `${platform}消费`;

    const now = new Date();
    const [y, m, d] = dateStr.split('-').map(Number);
    const createdAtDate =
      y && m && d
        ? new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds())
        : now;

    onSave({
      id: generateId(),
      merchant: finalMerchant,
      amount: parsedAmount,
      platform,
      category,
      createdAt: createdAtDate.toISOString(),
      note: '',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-[430px] overflow-hidden rounded-t-[16px] sm:rounded-[12px] ${
          isDark ? 'text-white' : 'text-[#0F172A]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-0">
          <AmbientClashBackground isDark={isDark} />
        </div>

        <form onSubmit={handleSave} className="relative z-10 space-y-4 p-5">
          {/* Top drag handle */}
          <div className="mx-auto mb-1 h-1 w-9 rounded-full bg-white/30" />

          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="rounded-[3px] px-2.5 py-1 text-xs font-bold leading-none"
                style={{
                  backgroundColor: platMeta.badgeBackground,
                  color: platMeta.badgeForeground,
                }}
              >
                {platMeta.emoji} {platform}
              </span>
              <span className="font-mono-num text-xs opacity-70">
                {draft.sourceLabel}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowOcrBox((v) => !v)}
                className="flex cursor-pointer items-center gap-1 rounded-[3px] bg-white/12 px-2 py-1 text-[11px] font-medium hover:bg-white/20"
              >
                <ClipboardPaste className="h-3 w-3" />
                <span>{showOcrBox ? '收起识图文本' : '粘贴识图文本'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer text-[13px] font-medium opacity-75 hover:opacity-100"
              >
                取消
              </button>
            </div>
          </div>

          {/* Live OCR Paste & Parse Box */}
          {showOcrBox && (
            <DiagonalGlassCard
              isDark={isDark}
              className="space-y-1.5 rounded-[4px] p-2.5"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="opacity-70">粘贴截图识别文字（自动提取金额）</span>
                {rawOcrText.trim().length > 0 && (
                  <span
                    className="font-mono-num font-bold"
                    style={{
                      color:
                        Number.parseFloat(amountText) > 0
                          ? POP_PALETTE.lime
                          : POP_PALETTE.vermilion,
                    }}
                  >
                    {Number.parseFloat(amountText) > 0
                      ? `✓ 已识别 ¥${Number.parseFloat(amountText).toFixed(2)}`
                      : '未识别到金额，请补充或手动输入'}
                  </span>
                )}
              </div>
              <textarea
                value={rawOcrText}
                onChange={(e) => handleOcrTextChange(e.target.value)}
                rows={2}
                placeholder="在这里粘贴微信/支付宝/美团截图识别出的文字..."
                className={`font-mono-num w-full resize-none rounded-[3px] p-2 text-xs outline-none ${
                  isDark
                    ? 'bg-black/35 text-white placeholder:text-white/35'
                    : 'bg-white/75 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </DiagonalGlassCard>
          )}

          {/* Large Monospace Amount Input */}
          <div className="border-b border-white/20 pb-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono-num text-[26px] font-bold opacity-70">
                ¥
              </span>
              <input
                type="number"
                step="0.01"
                inputMode="decimal"
                autoFocus={!showOcrBox}
                placeholder="0.00"
                value={amountText}
                onChange={(e) => {
                  setAmountText(e.target.value);
                  setErrorTip(false);
                }}
                className="font-mono-num w-full bg-transparent text-[38px] font-bold outline-none placeholder:opacity-40"
              />
            </div>
            {errorTip && (
              <p className="mt-1 text-xs font-medium text-red-400">
                请输入大于 0 的金额
              </p>
            )}
          </div>

          {/* Merchant, Platform, Date Fields */}
          <div className="grid grid-cols-2 gap-2.5">
            <DiagonalGlassCard
              isDark={isDark}
              className="col-span-2 space-y-1 rounded-[4px] p-2.5"
            >
              <label className="block text-[11px] opacity-65">
                商户 / 摘要
              </label>
              <input
                type="text"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder="输入商户名"
                className="w-full bg-transparent text-[13px] font-semibold outline-none"
              />
            </DiagonalGlassCard>

            <DiagonalGlassCard
              isDark={isDark}
              className="space-y-1 rounded-[4px] p-2.5"
            >
              <label className="block text-[11px] opacity-65">支付平台</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as PaymentPlatform)}
                className="w-full cursor-pointer bg-transparent text-[13px] font-semibold outline-none"
              >
                {ALL_PLATFORMS.map((p) => (
                  <option
                    key={p}
                    value={p}
                    className="bg-slate-900 text-white"
                  >
                    {PLATFORM_META[p].emoji} {p}
                  </option>
                ))}
              </select>
            </DiagonalGlassCard>

            <DiagonalGlassCard
              isDark={isDark}
              className="space-y-1 rounded-[4px] p-2.5"
            >
              <label className="block text-[11px] opacity-65">消费日期</label>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => {
                  if (e.target.value) setDateStr(e.target.value);
                }}
                className="font-mono-num w-full cursor-pointer bg-transparent text-[12px] font-semibold outline-none"
              />
            </DiagonalGlassCard>
          </div>

          {/* Category Color-Block Chips */}
          <div className="space-y-2">
            <div className="text-xs opacity-70">消费分类</div>
            <div className="grid grid-cols-3 gap-2">
              {ALL_CATEGORIES.map((cat) => {
                const active = category === cat;
                const catMeta = CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`cursor-pointer rounded-[4px] py-2.5 text-xs font-bold transition active:scale-95 ${
                      active
                        ? 'text-white'
                        : isDark
                        ? 'bg-white/10 text-white/85'
                        : 'bg-white/60 text-black/85'
                    }`}
                    style={
                      active
                        ? { backgroundColor: catMeta.blockColor }
                        : undefined
                    }
                  >
                    {catMeta.emoji} {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full cursor-pointer rounded-[4px] py-3.5 text-sm font-bold text-black transition active:scale-[0.99]"
            style={{ backgroundColor: POP_PALETTE.lime }}
          >
            确认入账
          </button>
        </form>
      </div>
    </div>
  );
};
