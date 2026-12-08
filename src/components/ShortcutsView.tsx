import React, { useMemo, useState } from 'react';
import { Share2, Trash2, X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  ClassificationRule,
  ExpenseCategory,
  ExpenseRecord,
  PLATFORM_META,
  POP_PALETTE,
  ParsedBillDraft,
} from '../types/expense';
import { parseBillOCR } from '../services/billOcrParser';
import { generateId } from '../services/store';
import { DiagonalGlassCard } from './PixelGlass';

interface ShortcutsViewProps {
  isDark: boolean;
  monthlyBudget: number;
  rules: ClassificationRule[];
  records: ExpenseRecord[];
  onSaveBudget: (budget: number) => void;
  onAddRule: (rule: ClassificationRule) => void;
  onDeleteRule: (id: string) => void;
  onClearAllRecords: () => void;
  onTestParsedDraft: (draft: ParsedBillDraft) => void;
  onSimulateSilentSave: (rawText: string) => void;
}

export const ShortcutsView: React.FC<ShortcutsViewProps> = ({
  isDark,
  monthlyBudget,
  rules,
  records,
  onSaveBudget,
  onAddRule,
  onDeleteRule,
  onClearAllRecords,
  onTestParsedDraft,
  onSimulateSilentSave,
}) => {
  const [newKeyword, setNewKeyword] = useState('');
  const [newCategory, setNewCategory] = useState<ExpenseCategory>(
    ExpenseCategory.Food
  );
  const [testOcrText, setTestOcrText] = useState('');
  const [copiedBanner, setCopiedBanner] = useState(false);
  const [budgetInput, setBudgetInput] = useState(
    String(Math.round(monthlyBudget))
  );
  const [budgetSaved, setBudgetSaved] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const webUrlPrefix =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?raw=`
      : '/?raw=';

  const livePreview = useMemo(() => {
    if (!testOcrText.trim()) return null;
    return parseBillOCR(testOcrText, rules, '实时识别预览');
  }, [testOcrText, rules]);

  const handleCopyUrlPrefix = async () => {
    try {
      await navigator.clipboard.writeText(webUrlPrefix);
    } catch {
      const el = document.createElement('textarea');
      el.value = webUrlPrefix;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedBanner(true);
    window.setTimeout(() => setCopiedBanner(false), 2000);
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newKeyword.trim();
    if (!trimmed) return;
    onAddRule({
      id: generateId(),
      keyword: trimmed,
      category: newCategory,
      createdAt: new Date().toISOString(),
    });
    setNewKeyword('');
  };

  const handleSaveBudget = () => {
    const val = Number.parseFloat(budgetInput);
    if (Number.isFinite(val) && val > 0) {
      onSaveBudget(val);
      setBudgetSaved(true);
      window.setTimeout(() => setBudgetSaved(false), 1800);
    }
  };

  const handleExportCSV = () => {
    const lines = ['时间,商户,平台,分类,金额'];
    for (const r of records) {
      const d = new Date(r.createdAt);
      const ts = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(d.getDate()).padStart(2, '0')} ${String(
        d.getHours()
      ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(
        d.getSeconds()
      ).padStart(2, '0')}`;
      const safeMerchant = r.merchant.replace(/,/g, ' ');
      lines.push(
        `${ts},${safeMerchant},${r.platform},${r.category},${r.amount.toFixed(
          2
        )}`
      );
    }
    const csvContent = '\uFEFF' + lines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'PopCubeLedger-backup.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const inputBg = isDark
    ? 'bg-black/30 text-white placeholder:text-white/40'
    : 'bg-white/65 text-slate-900 placeholder:text-slate-400';

  return (
    <div className="space-y-3.5 px-4 pb-24 pt-4">
      {/* Header */}
      <div>
        <div className="font-mono-num text-[11px] font-bold opacity-60">
          SHORTCUTS & RULES
        </div>
        <h1 className="text-[18px] font-bold leading-tight">
          快捷指令与数据管理
        </h1>
      </div>

      {/* Live Parser Test & Diagnostics Card */}
      <DiagonalGlassCard isDark={isDark} className="space-y-2.5 rounded-[5px] p-3.5">
        <h2 className="text-[13px] font-bold">🧪 截图识别测试台</h2>
        <p className="text-[11px] opacity-70">
          粘贴微信 / 支付宝 / 美团截图提取出的文字，实时验证金额与商户解析结果：
        </p>
        <textarea
          value={testOcrText}
          onChange={(e) => setTestOcrText(e.target.value)}
          rows={3}
          placeholder="例如：微信支付 支付成功 霸王茶姬 36.50"
          className={`font-mono-num w-full resize-none rounded-[4px] p-2.5 text-xs outline-none ${inputBg}`}
        />

        {livePreview && (
          <div
            className={`grid grid-cols-2 gap-2 rounded-[4px] p-2.5 text-xs ${
              isDark ? 'bg-black/25' : 'bg-white/60'
            }`}
          >
            <div>
              <span className="opacity-60">金额：</span>
              <span
                className="font-mono-num font-bold"
                style={{
                  color:
                    livePreview.amount > 0
                      ? POP_PALETTE.lime
                      : POP_PALETTE.vermilion,
                }}
              >
                {livePreview.amount > 0
                  ? `¥${livePreview.amount.toFixed(2)}`
                  : '未识别'}
              </span>
            </div>
            <div>
              <span className="opacity-60">平台：</span>
              <span className="font-bold">
                {PLATFORM_META[livePreview.platform].emoji}{' '}
                {livePreview.platform}
              </span>
            </div>
            <div className="truncate">
              <span className="opacity-60">商户：</span>
              <span className="font-bold">{livePreview.merchant}</span>
            </div>
            <div>
              <span className="opacity-60">分类：</span>
              <span className="font-bold">
                {CATEGORY_META[livePreview.category].emoji}{' '}
                {livePreview.category}
              </span>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              const draft = parseBillOCR(testOcrText, rules, '本地解析测试');
              onTestParsedDraft(draft);
            }}
            className="flex-1 cursor-pointer rounded-[4px] py-2.5 text-xs font-bold text-white transition active:scale-[0.99]"
            style={{ backgroundColor: POP_PALETTE.cobalt }}
          >
            弹出确认窗
          </button>
          <button
            type="button"
            onClick={() => onSimulateSilentSave(testOcrText)}
            className="cursor-pointer rounded-[4px] px-3.5 py-2.5 text-xs font-bold text-black transition active:scale-[0.99]"
            style={{ backgroundColor: POP_PALETTE.lime }}
          >
            静默入账
          </button>
        </div>
      </DiagonalGlassCard>

      {/* Action Button Setup Card */}
      <DiagonalGlassCard isDark={isDark} className="space-y-2.5 rounded-[5px] p-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-bold">⚡ iPhone 快捷指令传参配置</h2>
          <span
            className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white"
            style={{ backgroundColor: POP_PALETTE.cobalt }}
          >
            URL Scheme
          </span>
        </div>

        <div className="space-y-1.5 text-[11px] opacity-80">
          <div>1. 快捷指令添加：① 截取屏幕 → ② 从图像提取文本 → ③ URL 编码</div>
          <div>
            2. 添加「打开 URL」：将下方前缀拼接「URL 编码后的文本」（末尾加{' '}
            <code className="font-mono-num font-bold">&amp;silent=1</code> 可直接静默入账）
          </div>
          <div className="opacity-70">
            兼容参数：<code className="font-mono-num">raw=</code> /{' '}
            <code className="font-mono-num">text=</code> /{' '}
            <code className="font-mono-num">ocr=</code>，支持识别无 ¥ 符号的纯小数、负号金额、多行标签及全角字符。
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyUrlPrefix}
          className="font-mono-num w-full cursor-pointer truncate rounded-[4px] px-3 py-2.5 text-xs font-bold text-black transition active:scale-[0.99]"
          style={{ backgroundColor: POP_PALETTE.lime }}
        >
          {copiedBanner ? '✓ 已复制传参 URL 前缀' : `复制 URL 前缀 (${webUrlPrefix})`}
        </button>
      </DiagonalGlassCard>

      {/* Classification Rules Card */}
      <DiagonalGlassCard isDark={isDark} className="space-y-2.5 rounded-[5px] p-3.5">
        <h2 className="text-[13px] font-bold">🏷️ 关键词自动归类规则</h2>

        <form onSubmit={handleAddRule} className="flex items-center gap-2">
          <input
            type="text"
            value={newKeyword}
            onChange={(e) => setNewKeyword(e.target.value)}
            placeholder="如：霸王茶姬"
            className={`min-w-0 flex-1 rounded-[4px] px-2.5 py-2 text-xs outline-none ${inputBg}`}
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as ExpenseCategory)}
            className={`rounded-[4px] px-2 py-2 text-xs outline-none ${inputBg}`}
          >
            {ALL_CATEGORIES.map((cat) => (
              <option
                key={cat}
                value={cat}
                className="bg-slate-900 text-white"
              >
                {CATEGORY_META[cat].emoji} {cat}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="cursor-pointer rounded-[4px] px-3 py-2 text-xs font-bold text-black transition active:scale-95"
            style={{ backgroundColor: POP_PALETTE.lime }}
          >
            添加
          </button>
        </form>

        <div className="grid grid-cols-2 gap-1.5">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className={`flex items-center justify-between gap-1 rounded-[3px] px-2 py-1.5 ${
                isDark ? 'bg-white/10' : 'bg-white/55'
              }`}
            >
              <span className="truncate text-[11px] font-medium">
                {rule.keyword} → {CATEGORY_META[rule.category].emoji}
                {rule.category}
              </span>
              <button
                type="button"
                onClick={() => onDeleteRule(rule.id)}
                aria-label={`删除规则 ${rule.keyword}`}
                className="cursor-pointer p-0.5 opacity-65 transition hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </DiagonalGlassCard>

      {/* Budget, CSV Backup, and Clear Data Card */}
      <DiagonalGlassCard isDark={isDark} className="space-y-2.5 rounded-[5px] p-3.5">
        <h2 className="text-[13px] font-bold">💾 预算与账单管理</h2>

        <div className="flex items-center gap-2">
          <span className="text-xs opacity-75">月预算 ¥</span>
          <input
            type="number"
            inputMode="numeric"
            value={budgetInput}
            onChange={(e) => setBudgetInput(e.target.value)}
            className={`font-mono-num min-w-0 flex-1 rounded-[4px] px-2.5 py-1.5 text-[13px] font-bold outline-none ${inputBg}`}
          />
          <button
            type="button"
            onClick={handleSaveBudget}
            className="cursor-pointer rounded-[4px] px-3 py-1.5 text-xs font-bold text-white transition active:scale-95"
            style={{ backgroundColor: POP_PALETTE.vermilion }}
          >
            {budgetSaved ? '已保存' : '保存'}
          </button>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="w-full cursor-pointer text-left transition active:scale-[0.99]"
        >
          <DiagonalGlassCard
            isDark={isDark}
            className="flex items-center justify-center gap-2 rounded-[4px] py-2.5 text-xs font-bold"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>导出 CSV 账单备份（共 {records.length} 笔）</span>
          </DiagonalGlassCard>
        </button>

        {records.length > 0 && (
          <div className="pt-1">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-red-500/35 bg-red-500/10 py-2 text-xs font-bold text-red-400 transition hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>清空全部账单记录</span>
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllRecords();
                    setConfirmClear(false);
                  }}
                  className="flex-1 cursor-pointer rounded-[4px] bg-red-500 py-2 text-xs font-bold text-white"
                >
                  确认清空 ({records.length} 笔)
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="cursor-pointer rounded-[4px] bg-white/15 px-4 py-2 text-xs font-medium"
                >
                  取消
                </button>
              </div>
            )}
          </div>
        )}
      </DiagonalGlassCard>
    </div>
  );
};
