import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { History, Keyboard, Moon, Sun, X } from 'lucide-react';
import { DisplayScreen } from './components/DisplayScreen';
import { Game2048 } from './components/Game2048';
import { HistoryItem, HistoryPanel } from './components/HistoryPanel';
import { Keypad } from './components/Keypad';
import { AngleUnit, evaluateExpression } from './utils/calculatorEngine';

const STORAGE_KEYS = {
  HISTORY: 'uz_calc_history_v1',
  MODE: 'uz_calc_mode_v1',
  ANGLE: 'uz_calc_angle_v1',
  MEMORY: 'uz_calc_memory_v1',
  THEME: 'uz_calc_theme_v1',
};

const OPERATORS = new Set(['+', '−', '×', '÷', '^']);

function isOperatorChar(ch: string): boolean {
  return OPERATORS.has(ch);
}

function getLastNumberSegment(expr: string): { start: number; value: string } {
  const match = expr.match(/(-?\d*\.?\d+(?:e[+-]?\d+)?)$/i);
  if (!match || match.index === undefined) {
    return { start: expr.length, value: '' };
  }
  return { start: match.index, value: match[1] };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'calculator' | 'game'>('game');
  const [expression, setExpression] = useState<string>('');
  const [mainDisplay, setMainDisplay] = useState<string>('0');
  const [error, setError] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [isSecondFn, setIsSecondFn] = useState<boolean>(false);
  const [activeKeyId, setActiveKeyId] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState<boolean>(false);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);

  const [isScientific, setIsScientific] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.MODE) === 'scientific';
    } catch {
      return false;
    }
  });

  const [angleUnit, setAngleUnit] = useState<AngleUnit>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.ANGLE) === 'RAD' ? 'RAD' : 'DEG';
    } catch {
      return 'DEG';
    }
  });

  const [memory, setMemory] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MEMORY);
      const parsed = saved ? Number(saved) : 0;
      return Number.isFinite(parsed) ? parsed : 0;
    } catch {
      return 0;
    }
  });

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const keyFlashTimer = useRef<number | null>(null);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MODE, isScientific ? 'scientific' : 'standard');
    } catch {
      // ignore
    }
  }, [isScientific]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ANGLE, angleUnit);
    } catch {
      // ignore
    }
  }, [angleUnit]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MEMORY, String(memory));
    } catch {
      // ignore
    }
  }, [memory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  const flashKey = useCallback((id: string) => {
    setActiveKeyId(id);
    if (keyFlashTimer.current) {
      window.clearTimeout(keyFlashTimer.current);
    }
    keyFlashTimer.current = window.setTimeout(() => {
      setActiveKeyId(null);
    }, 130);
  }, []);

  // Compute live preview when expression contains an operation or function
  const livePreview = useMemo(() => {
    if (!expression || justEvaluated || error) return null;
    const hasOperation = /[+\-−×÷*/^%!()a-zπ]/i.test(expression);
    if (!hasOperation) return null;

    // Avoid showing preview if expression ends with an operator or open paren
    const trimmed = expression.trim();
    const lastChar = trimmed[trimmed.length - 1];
    if (isOperatorChar(lastChar) || lastChar === '(' || lastChar === '.') {
      return null;
    }

    const res = evaluateExpression(trimmed, angleUnit);
    if (!res.ok) return null;
    if (res.formatted === mainDisplay && !/[+\-−×÷*/^%!()a-zπ]/i.test(trimmed.replace(/^-/, ''))) {
      return null;
    }
    return res.formatted;
  }, [expression, justEvaluated, error, angleUnit, mainDisplay]);

  const handleClearAll = useCallback(() => {
    setExpression('');
    setMainDisplay('0');
    setError(null);
    setJustEvaluated(false);
  }, []);

  const handleAppend = useCallback(
    (token: string) => {
      setError(null);

      // Handle operator replacement or continuation after evaluation
      if (isOperatorChar(token)) {
        const baseExpr = justEvaluated ? mainDisplay : expression;
        if (!baseExpr) {
          if (token === '−') {
            setExpression('−');
            setMainDisplay('−');
            setJustEvaluated(false);
          } else {
            setExpression(`0${token}`);
            setMainDisplay(`0${token}`);
            setJustEvaluated(false);
          }
          return;
        }

        const lastChar = baseExpr[baseExpr.length - 1];
        if (isOperatorChar(lastChar)) {
          // Allow unary minus after ×, ÷, ^
          if (token === '−' && (lastChar === '×' || lastChar === '÷' || lastChar === '^')) {
            const next = baseExpr + token;
            setExpression(next);
            setMainDisplay(next);
            setJustEvaluated(false);
            return;
          }
          const next = baseExpr.slice(0, -1) + token;
          setExpression(next);
          setMainDisplay(next);
          setJustEvaluated(false);
          return;
        }

        if (lastChar === '(' && token !== '−') {
          return;
        }

        const next = baseExpr + token;
        setExpression(next);
        setMainDisplay(next);
        setJustEvaluated(false);
        return;
      }

      // Handle decimal point
      if (token === '.') {
        const base = justEvaluated ? '0' : expression;
        const lastChar = base[base.length - 1];
        if (!base || isOperatorChar(lastChar) || lastChar === '(') {
          const next = base + '0.';
          setExpression(next);
          setMainDisplay(next);
          setJustEvaluated(false);
          return;
        }
        const seg = getLastNumberSegment(base);
        if (seg.value.includes('.')) {
          return;
        }
        const next = base + '.';
        setExpression(next);
        setMainDisplay(next);
        setJustEvaluated(false);
        return;
      }

      // Handle digits or constants/parens/postfix
      if (justEvaluated) {
        // Postfix (% or ! or ^3) continues from result
        if (token === '%' || token === '!' || token.startsWith('^') || token.startsWith('×')) {
          const next = mainDisplay + token;
          setExpression(next);
          setMainDisplay(next);
          setJustEvaluated(false);
          return;
        }
        setExpression(token);
        setMainDisplay(token);
        setJustEvaluated(false);
        return;
      }

      // Replace leading '0' only when typing another digit (except '0.' etc.)
      if (expression === '0' && /^[0-9]$/.test(token)) {
        setExpression(token);
        setMainDisplay(token);
        return;
      }

      const next = expression + token;
      setExpression(next);
      setMainDisplay(next);
    },
    [expression, justEvaluated, mainDisplay]
  );

  const handleAppendFunction = useCallback(
    (fnName: string) => {
      setError(null);
      if (justEvaluated) {
        const next = `${fnName}(${mainDisplay})`;
        setExpression(next);
        setMainDisplay(next);
        setJustEvaluated(false);
        return;
      }
      const next = expression === '0' ? `${fnName}(` : `${expression}${fnName}(`;
      setExpression(next);
      setMainDisplay(next);
    },
    [expression, justEvaluated, mainDisplay]
  );

  const handleBackspace = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      setExpression('');
      setMainDisplay('0');
      setJustEvaluated(false);
      return;
    }
    if (!expression || expression.length <= 1) {
      setExpression('');
      setMainDisplay('0');
      return;
    }

    // Remove entire function name + '(' if ending with e.g. 'sin(' or 'sqrt('
    const fnMatch = expression.match(/(asin|acos|atan|sin|cos|tan|sqrt|log|ln|abs)\($/);
    let next: string;
    if (fnMatch) {
      next = expression.slice(0, expression.length - fnMatch[0].length);
    } else {
      next = expression.slice(0, -1);
    }

    setExpression(next);
    setMainDisplay(next || '0');
  }, [expression, justEvaluated]);

  const handleToggleSign = useCallback(() => {
    setError(null);
    if (justEvaluated) {
      if (mainDisplay === '0') return;
      const toggled = mainDisplay.startsWith('-') ? mainDisplay.slice(1) : `-${mainDisplay}`;
      setMainDisplay(toggled);
      setExpression(toggled);
      return;
    }

    if (!expression) {
      setExpression('−');
      setMainDisplay('−');
      return;
    }

    const seg = getLastNumberSegment(expression);
    if (seg.value) {
      const prefix = expression.slice(0, seg.start);
      if (seg.value.startsWith('-')) {
        const next = prefix + seg.value.slice(1);
        setExpression(next);
        setMainDisplay(next || '0');
      } else if (prefix.endsWith('−')) {
        const next = prefix.slice(0, -1) + seg.value;
        setExpression(next);
        setMainDisplay(next || '0');
      } else {
        const next = `${prefix}(−${seg.value})`;
        setExpression(next);
        setMainDisplay(next);
      }
      return;
    }

    if (expression.startsWith('−') || expression.startsWith('-')) {
      const next = expression.slice(1);
      setExpression(next);
      setMainDisplay(next || '0');
    } else {
      const next = `−(${expression})`;
      setExpression(next);
      setMainDisplay(next);
    }
  }, [expression, justEvaluated, mainDisplay]);

  const handleEvaluate = useCallback(() => {
    const targetExpr = expression || mainDisplay;
    if (!targetExpr) return;

    const outcome = evaluateExpression(targetExpr, angleUnit);
    if (!outcome.ok) {
      setError(outcome.message);
      setJustEvaluated(false);
      return;
    }

    setError(null);
    setMainDisplay(outcome.formatted);
    setExpression(targetExpr);
    setJustEvaluated(true);

    // Record in history if it's an actual calculation (not just a plain single number)
    const isTrivial = targetExpr === outcome.formatted;
    if (!isTrivial) {
      const item: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        expression: targetExpr,
        result: outcome.formatted,
        timestamp: Date.now(),
      };
      setHistory((prev) => [item, ...prev].slice(0, 50));
    }
  }, [expression, mainDisplay, angleUnit]);

  const handleSquare = useCallback(() => {
    setError(null);
    const target = justEvaluated ? mainDisplay : expression || mainDisplay;
    const next = `(${target})^2`;
    const outcome = evaluateExpression(next, angleUnit);
    if (outcome.ok) {
      setExpression(next);
      setMainDisplay(outcome.formatted);
      setJustEvaluated(true);
      setHistory((prev) =>
        [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            expression: next,
            result: outcome.formatted,
            timestamp: Date.now(),
          },
          ...prev,
        ].slice(0, 50)
      );
    } else {
      setError(outcome.message);
    }
  }, [expression, justEvaluated, mainDisplay, angleUnit]);

  const handleReciprocal = useCallback(() => {
    setError(null);
    const target = justEvaluated ? mainDisplay : expression || mainDisplay;
    const next = `1÷(${target})`;
    const outcome = evaluateExpression(next, angleUnit);
    if (outcome.ok) {
      setExpression(next);
      setMainDisplay(outcome.formatted);
      setJustEvaluated(true);
      setHistory((prev) =>
        [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            expression: next,
            result: outcome.formatted,
            timestamp: Date.now(),
          },
          ...prev,
        ].slice(0, 50)
      );
    } else {
      setError(outcome.message);
    }
  }, [expression, justEvaluated, mainDisplay, angleUnit]);

  // Memory helpers
  const getCurrentNumericValue = useCallback((): number | null => {
    const outcome = evaluateExpression(justEvaluated ? mainDisplay : expression || mainDisplay, angleUnit);
    return outcome.ok ? outcome.value : null;
  }, [angleUnit, expression, justEvaluated, mainDisplay]);

  const handleMemoryClear = useCallback(() => setMemory(0), []);
  const handleMemoryRecall = useCallback(() => {
    const valStr = String(memory);
    setError(null);
    if (justEvaluated || !expression || expression === '0') {
      setExpression(valStr);
      setMainDisplay(valStr);
      setJustEvaluated(false);
    } else {
      const next = expression + valStr;
      setExpression(next);
      setMainDisplay(next);
    }
  }, [expression, justEvaluated, memory]);

  const handleMemoryAdd = useCallback(() => {
    const val = getCurrentNumericValue();
    if (val !== null) setMemory((m) => Number((m + val).toPrecision(12)));
  }, [getCurrentNumericValue]);

  const handleMemorySubtract = useCallback(() => {
    const val = getCurrentNumericValue();
    if (val !== null) setMemory((m) => Number((m - val).toPrecision(12)));
  }, [getCurrentNumericValue]);

  const handleMemoryStore = useCallback(() => {
    const val = getCurrentNumericValue();
    if (val !== null) setMemory(val);
  }, [getCurrentNumericValue]);

  const copyText = useCallback((text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
  }, []);

  const handleSelectHistory = useCallback((item: HistoryItem) => {
    setError(null);
    setExpression(item.expression);
    setMainDisplay(item.result);
    setJustEvaluated(true);
    setMobileHistoryOpen(false);
  }, []);

  // Full keyboard support (scoped to calculator view)
  useEffect(() => {
    if (activeTab !== 'calculator') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        flashKey(key);
        handleAppend(key);
      } else if (key === '.' || key === ',') {
        e.preventDefault();
        flashKey('dot');
        handleAppend('.');
      } else if (key === '+') {
        e.preventDefault();
        flashKey('add');
        handleAppend('+');
      } else if (key === '-') {
        e.preventDefault();
        flashKey('subtract');
        handleAppend('−');
      } else if (key === '*') {
        e.preventDefault();
        flashKey('multiply');
        handleAppend('×');
      } else if (key === '/') {
        e.preventDefault();
        flashKey('divide');
        handleAppend('÷');
      } else if (key === '^') {
        e.preventDefault();
        flashKey('pow');
        handleAppend('^');
      } else if (key === '%') {
        e.preventDefault();
        flashKey('percent');
        handleAppend('%');
      } else if (key === '(') {
        e.preventDefault();
        flashKey('lparen');
        handleAppend('(');
      } else if (key === ')') {
        e.preventDefault();
        flashKey('rparen');
        handleAppend(')');
      } else if (key === '!') {
        e.preventDefault();
        flashKey('fact');
        handleAppend('!');
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        flashKey('equals');
        handleEvaluate();
      } else if (key === 'Backspace') {
        e.preventDefault();
        flashKey('backspace');
        handleBackspace();
      } else if (key === 'Escape' || key === 'Delete') {
        e.preventDefault();
        flashKey('ac');
        handleClearAll();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, flashKey, handleAppend, handleBackspace, handleClearAll, handleEvaluate]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0b0e14] text-slate-900 dark:text-slate-100">
      {/* Top Bar — 3-zone clean contract */}
      <header className="border-b border-slate-200 dark:border-slate-800/90 bg-white/80 dark:bg-[#0e121a]/80 backdrop-blur-sm">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
            Kalkulyator
          </span>

          <nav className="flex items-center gap-6 text-sm font-medium" aria-label="Asosiy bo‘limlar">
            <button
              type="button"
              onClick={() => setActiveTab('calculator')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                activeTab === 'calculator'
                  ? 'border-amber-500 text-slate-900 dark:text-slate-50 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Kalkulyator
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('game')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                activeTab === 'game'
                  ? 'border-amber-500 text-slate-900 dark:text-slate-50 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              2048 O‘yini
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {activeTab === 'calculator' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowShortcuts((s) => !s)}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 whitespace-nowrap shrink-0 cursor-pointer"
                  aria-expanded={showShortcuts}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Klaviatura</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileHistoryOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label="Hisoblash tarixini ochish"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Tarix{history.length > 0 ? ` (${history.length})` : ''}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 shrink-0 cursor-pointer"
              aria-label={isDark ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
              title={isDark ? 'Yorug‘ rejim' : 'Tungi rejim'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
        {activeTab === 'game' ? (
          <Game2048 />
        ) : (
          <>
        {/* Workspace Toolbar: Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#141923] border border-slate-200/80 dark:border-slate-800"
            role="tablist"
            aria-label="Kalkulyator rejimi"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isScientific}
              onClick={() => setIsScientific(false)}
              className={`px-4 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                !isScientific
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1e2533] dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Oddiy
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isScientific}
              onClick={() => setIsScientific(true)}
              className={`px-4 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                isScientific
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1e2533] dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Ilmiy
            </button>
          </div>

          {showShortcuts && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
              <span>0–9 · Raqamlar</span>
              <span>+ − * / ^ · Amallar</span>
              <span>Enter · Hisoblash</span>
              <span>Backspace · O‘chirish</span>
              <span>Esc · AC</span>
            </div>
          )}
        </div>

        {/* Asymmetric Split Console: Calculator + Desktop History Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
          {/* Primary Calculator Instrument */}
          <section
            aria-label="Kalkulyator paneli"
            className={`${
              isScientific ? 'lg:col-span-8' : 'lg:col-span-7'
            } flex flex-col gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0f131b] p-4 sm:p-5`}
          >
            <DisplayScreen
              expression={expression}
              mainDisplay={mainDisplay}
              livePreview={livePreview}
              error={error}
              memory={memory}
              isScientific={isScientific}
              angleUnit={angleUnit}
              onToggleAngleUnit={() => setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'))}
              copied={copied}
              onCopy={() => copyText(mainDisplay)}
              justEvaluated={justEvaluated}
            />

            <Keypad
              isScientific={isScientific}
              isSecondFn={isSecondFn}
              angleUnit={angleUnit}
              activeKeyId={activeKeyId}
              memoryActive={memory !== 0}
              onToggleSecondFn={() => setIsSecondFn((s) => !s)}
              onToggleAngleUnit={() => setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'))}
              onAppend={handleAppend}
              onAppendFunction={handleAppendFunction}
              onClearAll={handleClearAll}
              onBackspace={handleBackspace}
              onToggleSign={handleToggleSign}
              onEvaluate={handleEvaluate}
              onMemoryClear={handleMemoryClear}
              onMemoryRecall={handleMemoryRecall}
              onMemoryAdd={handleMemoryAdd}
              onMemorySubtract={handleMemorySubtract}
              onMemoryStore={handleMemoryStore}
              onSquare={handleSquare}
              onReciprocal={handleReciprocal}
            />
          </section>

          {/* Desktop History Ledger */}
          <div className={`hidden lg:block ${isScientific ? 'lg:col-span-4' : 'lg:col-span-5'}`}>
            <HistoryPanel
              items={history}
              onSelectItem={handleSelectHistory}
              onCopyResult={copyText}
              onClearHistory={() => setHistory([])}
            />
          </div>
        </div>
          </>
        )}
      </main>

      {/* Mobile History Drawer */}
      {activeTab === 'calculator' && mobileHistoryOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Hisoblash tarixi"
        >
          <div className="w-full max-w-sm h-full bg-slate-50 dark:bg-[#0b0e14] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Hisoblash tarixi
              </span>
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Yopish"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <HistoryPanel
                items={history}
                onSelectItem={handleSelectHistory}
                onCopyResult={copyText}
                onClearHistory={() => setHistory([])}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
