import React, { useState } from 'react';
import { Share2, X } from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  ClassificationRule,
  ExpenseCategory,
  ExpenseRecord,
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
  onTestParsedDraft: (draft: ParsedBillDraft) => void;
  onSimulateSilentSave: (rawText: string) => void;
}

const URL_TEMPLATE = 'popcube://quick-add?raw=';

export const ShortcutsView: React.FC<ShortcutsViewProps> = ({
  isDark,
  monthlyBudget,
  rules,
  records,
  onSaveBudget,
  onAddRule,
  onDeleteRule,
  onTestParsedDraft,
  onSimulateSilentSave,
}) => {
  const [newKeyword, setNewKeyword] = useState('');
  const [newCategory, setNewCategory] = useState<ExpenseCategory>(
    ExpenseCategory.Food
  );
  const [testOcrText, setTestOcrText] = useState(
    '美团外卖 支付成功 实付 ¥36.50 商户：霸王茶姬(科技园店)'
  );
  const [copiedBanner, setCopiedBanner] = useState(false);
  const [budgetInput, setBudgetInput] = useState(
    String(Math.round(monthlyBudget))
  );
  const [budgetSaved, setBudgetSaved] = useState(false);

  const handleCopyUrlPrefix = async () => {
    try {
      await navigator.clipboard.writeText(URL_TEMPLATE);
    } catch {
      // Fallback copy
      const el = document.createElement('textarea');
      el.value = URL_TEMPLATE;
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
    <div className="space-y-3.5 px-4 pb-24 pt-3">
      {/* Header */}
      <div>
        <div className="font-mono-num text-[11px] font-bold opacity-65">
          ACTION_BUTTON_IO
        </div>
        <h1 className="text-[18px] font-bold leading-tight">
          快捷指令与分类规则
        </h1>
      </div>

      {/* Action Button Setup Card */}
      <DiagonalGlassCard isDark={isDark} className="space-y-2.5 rounded-[5px] p-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-bold">⚡ 侧边操作按钮绑定流程</h2>
          <span
            className="font-mono-num rounded-[2px] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white"
            style={{ backgroundColor: POP_PALETTE.cobalt }}
          >
            URL + Intent
          </span>
        </div>

        {[
          {
            step: '1',
            title: '在「快捷指令」新建指令',
            detail: '添加动作：① 截取屏幕 → ② 从图像提取文本 → ③ URL 编码',
          },
          {
            step: '2',
            title: '打开 URL 传参（或调用本 App 动作）',
            detail:
              'popcube://quick-add?raw=[URL编码后的文本]（加 &silent=1 可静默直接入账）',
          },
          {
            step: '3',
            title: '绑定到机身左侧操作按钮',
            detail: '系统「设置 → 操作按钮 → 快捷指令」选中新建的记账指令',
          },
        ].map((item) => (
          <DiagonalGlassCard
            key={item.step}
            isDark={isDark}
            className="flex items-start gap-2.5 rounded-[4px] p-2.5"
          >
            <span
              className="font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] text-[11px] font-bold text-white"
              style={{ backgroundColor: POP_PALETTE.vermilion }}
            >
              {item.step}
            </span>
            <div className="space-y-0.5">
              <div className="text-xs font-bold">{item.title}</div>
              <div className="text-[11px] opacity-72">{item.detail}</div>
            </div>
          </DiagonalGlassCard>
        ))}

        <button
          type="button"
          onClick={handleCopyUrlPrefix}
          className="font-mono-num w-full cursor-pointer rounded-[4px] py-2.5 text-xs font-bold text-black transition active:scale-[0.99]"
          style={{ backgroundColor: POP_PALETTE.lime }}
        >
          {copiedBanner
            ? '✓ 已复制 URL 前缀'
            : '复制 URL Scheme 前缀 (popcube://quick-add?raw=)'}
        </button>
      </DiagonalGlassCard>

      {/* Live Parser Test Card */}
      <DiagonalGlassCard isDark={isDark} className="space-y-2.5 rounded-[5px] p-3.5">
        <h2 className="text-[13px] font-bold">🧪 截屏识别传参调试台</h2>
        <textarea
          value={testOcrText}
          onChange={(e) => setTestOcrText(e.target.value)}
          rows={3}
          className={`font-mono-num w-full resize-none rounded-[4px] p-2 text-xs outline-none ${inputBg}`}
        />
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
            解析并弹出确认窗
          </button>
          <button
            type="button"
            onClick={() => onSimulateSilentSave(testOcrText)}
            className="cursor-pointer rounded-[4px] px-3 py-2.5 text-xs font-bold text-black transition active:scale-[0.99]"
            style={{ backgroundColor: POP_PALETTE.lime }}
          >
            静默入账
          </button>
        </div>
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

      {/* Budget and CSV Backup Card */}
      <DiagonalGlassCard isDark={isDark} className="space-y-2.5 rounded-[5px] p-3.5">
        <h2 className="text-[13px] font-bold">💾 月度预算与本地账单备份</h2>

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
      </DiagonalGlassCard>
    </div>
  );
};
