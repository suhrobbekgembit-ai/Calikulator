import React from 'react';
import { Clock, Copy, Trash2 } from 'lucide-react';
import { formatDisplayWithSpaces } from '../utils/calculatorEngine';

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
}

interface HistoryPanelProps {
  items: HistoryItem[];
  onSelectItem: (item: HistoryItem) => void;
  onCopyResult: (result: string) => void;
  onClearHistory: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  items,
  onSelectItem,
  onCopyResult,
  onClearHistory,
}) => {
  const formatTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat('uz-UZ', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  return (
    <aside className="flex flex-col h-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151e] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <Clock className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Hisoblash tarixi
          </h2>
          {items.length > 0 && (
            <span className="text-xs font-mono-tabular text-slate-400 dark:text-slate-500">
              · {items.length}
            </span>
          )}
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Tozalash</span>
          </button>
        )}
      </div>

      {/* List or Empty State */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center px-6 py-16 h-full min-h-[260px]">
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center mb-3 text-slate-400 dark:text-slate-500">
              <Clock className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Tarix hozircha bo‘sh
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[220px] leading-relaxed">
              Hisob-kitoblarni bajarganingizda ularning natijalari shu yerda saqlanadi.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {items.map((item) => (
              <li
                key={item.id}
                className="group relative px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="flex-1 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-md cursor-pointer"
                    title="Hisoblagichga qayta yuklash"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500">
                        {formatTime(item.timestamp)}
                      </span>
                      <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 truncate max-w-[210px]">
                        {item.expression} =
                      </span>
                    </div>
                    <div className="text-lg font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 break-all">
                      {formatDisplayWithSpaces(item.result)}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onCopyResult(item.result)}
                    className="mt-1 p-1.5 rounded-md text-slate-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-slate-700 hover:bg-slate-200/70 dark:hover:text-slate-200 dark:hover:bg-slate-700/60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 shrink-0 cursor-pointer"
                    aria-label={`${item.result} natijasidan nusxa olish`}
                    title="Nusxa olish"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
};
