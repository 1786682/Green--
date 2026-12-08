import { useEffect, useState } from 'react';
import {
  AppTab,
  CATEGORY_META,
  ClassificationRule,
  ExpenseRecord,
  POP_PALETTE,
  ParsedBillDraft,
} from './types/expense';
import {
  generateId,
  loadInitialData,
  saveIsDarkGlass,
  saveMonthlyBudget,
  saveRecords,
  saveRules,
} from './services/store';
import {
  parseBillOCR,
  parseIncomingSearchParams,
} from './services/billOcrParser';
import {
  AmbientClashBackground,
  DiagonalGlassCard,
} from './components/PixelGlass';
import { HomeView } from './components/HomeView';
import { InsightsView } from './components/InsightsView';
import { ShortcutsView } from './components/ShortcutsView';
import { QuickAddSheet } from './components/QuickAddSheet';
import { getCurrentMonthKey } from './components/MonthSelector';

const TAB_ITEMS: Array<{ tab: AppTab; emoji: string }> = [
  { tab: AppTab.Home, emoji: '🏠' },
  { tab: AppTab.Insights, emoji: '📊' },
  { tab: AppTab.Shortcuts, emoji: '⚡' },
];

export function App() {
  const [initial] = useState(() => loadInitialData());
  const [records, setRecords] = useState<ExpenseRecord[]>(initial.records);
  const [rules, setRules] = useState<ClassificationRule[]>(initial.rules);
  const [isDarkGlass, setIsDarkGlass] = useState<boolean>(initial.isDarkGlass);
  const [monthlyBudget, setMonthlyBudget] = useState<number>(
    initial.monthlyBudget
  );

  const [selectedTab, setSelectedTab] = useState<AppTab>(AppTab.Home);
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getCurrentMonthKey()
  );
  const [pendingDraft, setPendingDraft] = useState<ParsedBillDraft | null>(
    null
  );
  const [silentToast, setSilentToast] = useState<string | null>(null);

  const addRecord = (record: ExpenseRecord) => {
    setRecords((prev) => {
      const next = [record, ...prev].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      saveRecords(next);
      return next;
    });
  };

  const deleteRecord = (id: string) => {
    setRecords((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveRecords(next);
      return next;
    });
  };

  const clearAllRecords = () => {
    setRecords([]);
    saveRecords([]);
  };

  const addRule = (rule: ClassificationRule) => {
    setRules((prev) => {
      const next = [rule, ...prev];
      saveRules(next);
      return next;
    });
  };

  const deleteRule = (id: string) => {
    setRules((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveRules(next);
      return next;
    });
  };

  const toggleTheme = () => {
    setIsDarkGlass((prev) => {
      const next = !prev;
      saveIsDarkGlass(next);
      return next;
    });
  };

  const updateBudget = (budget: number) => {
    setMonthlyBudget(budget);
    saveMonthlyBudget(budget);
  };

  const triggerSilentToast = (msg: string) => {
    setSilentToast(msg);
    window.setTimeout(() => {
      setSilentToast((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const handleSimulateSilentSave = (rawText: string) => {
    const draft = parseBillOCR(rawText, rules, '操作按钮截屏');
    if (draft.amount > 0) {
      addRecord({
        id: generateId(),
        merchant: draft.merchant,
        amount: draft.amount,
        platform: draft.platform,
        category: draft.category,
        createdAt: new Date().toISOString(),
        note: '',
      });
      triggerSilentToast(
        `⚡ 已自动入账：${CATEGORY_META[draft.category].emoji} ${
          draft.merchant
        } -¥${draft.amount.toFixed(2)}`
      );
      setSelectedMonth(getCurrentMonthKey());
      setSelectedTab(AppTab.Home);
    } else {
      setPendingDraft(draft);
    }
  };

  // Handle incoming URL parameters (e.g. ?raw=...&silent=1)
  useEffect(() => {
    if (!window.location.search) return;
    const result = parseIncomingSearchParams(
      window.location.search,
      initial.rules
    );
    if (!result) return;

    if (result.silentSave && result.draft.amount > 0) {
      const newRec: ExpenseRecord = {
        id: generateId(),
        merchant: result.draft.merchant,
        amount: result.draft.amount,
        platform: result.draft.platform,
        category: result.draft.category,
        createdAt: new Date().toISOString(),
        note: '',
      };
      addRecord(newRec);
      triggerSilentToast(
        `⚡ 已自动入账：${CATEGORY_META[result.draft.category].emoji} ${
          result.draft.merchant
        } -¥${result.draft.amount.toFixed(2)}`
      );
    } else {
      setPendingDraft(result.draft);
    }

    window.history.replaceState({}, '', window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={`relative min-h-screen w-full transition-colors duration-300 ${
        isDarkGlass ? 'text-white' : 'text-[#0F172A]'
      }`}
    >
      <AmbientClashBackground isDark={isDarkGlass} />

      {silentToast && (
        <div className="fixed left-1/2 top-3 z-50 -translate-x-1/2">
          <div
            className="font-mono-num rounded-[4px] px-3.5 py-2 text-xs font-bold text-black shadow-xl"
            style={{ backgroundColor: POP_PALETTE.lime }}
          >
            {silentToast}
          </div>
        </div>
      )}

      {/* Centered mobile shell */}
      <main className="relative z-10 mx-auto min-h-screen max-w-[430px]">
        {selectedTab === AppTab.Home && (
          <HomeView
            records={records}
            rules={rules}
            isDarkGlass={isDarkGlass}
            monthlyBudget={monthlyBudget}
            selectedMonth={selectedMonth}
            onChangeMonth={setSelectedMonth}
            onToggleTheme={toggleTheme}
            onOpenQuickAdd={(draft) => setPendingDraft(draft)}
            onAddRecord={addRecord}
            onDeleteRecord={deleteRecord}
          />
        )}

        {selectedTab === AppTab.Insights && (
          <InsightsView
            records={records}
            isDark={isDarkGlass}
            selectedMonth={selectedMonth}
            onChangeMonth={setSelectedMonth}
          />
        )}

        {selectedTab === AppTab.Shortcuts && (
          <ShortcutsView
            isDark={isDarkGlass}
            monthlyBudget={monthlyBudget}
            rules={rules}
            records={records}
            onSaveBudget={updateBudget}
            onAddRule={addRule}
            onDeleteRule={deleteRule}
            onClearAllRecords={clearAllRecords}
            onTestParsedDraft={(draft) => setPendingDraft(draft)}
            onSimulateSilentSave={handleSimulateSilentSave}
          />
        )}
      </main>

      {/* Blocky Glass Dock */}
      <nav
        aria-label="主导航"
        className="fixed bottom-2 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 px-4"
      >
        <DiagonalGlassCard
          isDark={isDarkGlass}
          className="flex items-center gap-1.5 rounded-[5px] p-1.5"
        >
          {TAB_ITEMS.map(({ tab, emoji }) => {
            const active = selectedTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedTab(tab)}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] py-2.5 text-xs transition ${
                  active
                    ? 'font-bold text-black'
                    : isDarkGlass
                    ? 'font-medium text-white/75 hover:text-white'
                    : 'font-medium text-[#0F172A]/70 hover:text-[#0F172A]'
                }`}
                style={
                  active ? { backgroundColor: POP_PALETTE.lime } : undefined
                }
              >
                <span>{emoji}</span>
                <span>{tab}</span>
              </button>
            );
          })}
        </DiagonalGlassCard>
      </nav>

      {pendingDraft && (
        <QuickAddSheet
          draft={pendingDraft}
          rules={rules}
          isDark={isDarkGlass}
          defaultMonth={selectedMonth}
          onClose={() => setPendingDraft(null)}
          onSave={addRecord}
        />
      )}
    </div>
  );
}

export default App;
