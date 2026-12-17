import React from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import { AngleUnit, formatDisplayWithSpaces } from '../utils/calculatorEngine';

interface DisplayScreenProps {
  expression: string;
  mainDisplay: string;
  livePreview: string | null;
  error: string | null;
  memory: number;
  isScientific: boolean;
  angleUnit: AngleUnit;
  onToggleAngleUnit: () => void;
  copied: boolean;
  onCopy: () => void;
  justEvaluated: boolean;
}

export const DisplayScreen: React.FC<DisplayScreenProps> = ({
  expression,
  mainDisplay,
  livePreview,
  error,
  memory,
  isScientific,
  angleUnit,
  onToggleAngleUnit,
  copied,
  onCopy,
  justEvaluated,
}) => {
  const formattedMain = error ? error : formatDisplayWithSpaces(mainDisplay);

  const length = formattedMain.length;
  const mainSizeClass = error
    ? 'text-xl sm:text-2xl text-rose-600 dark:text-rose-400'
    : length > 18
      ? 'text-2xl sm:text-3xl'
      : length > 12
        ? 'text-3xl sm:text-4xl'
        : 'text-4xl sm:text-5xl';

  return (
    <div
      className="relative flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151e] p-4 sm:p-5 min-h-[164px] sm:min-h-[184px]"
      aria-live="polite"
    >
      {/* Top instrument status & quick actions strip */}
      <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-3 min-w-0">
          {isScientific && (
            <button
              type="button"
              onClick={onToggleAngleUnit}
              className="px-2 py-1 rounded-md font-mono-tabular font-semibold text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 whitespace-nowrap shrink-0 cursor-pointer"
              title="Burchak o‘lchov birligini almashtirish"
            >
              {angleUnit}
            </button>
          )}
          {memory !== 0 && (
            <span className="font-mono-tabular text-xs text-amber-600 dark:text-amber-400 truncate">
              M = {formatDisplayWithSpaces(String(memory))}
            </span>
          )}
          {!isScientific && memory === 0 && (
            <span className="text-xs text-slate-400 dark:text-slate-500 select-none">
              Aniq hisoblagich
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onCopy}
          disabled={Boolean(error)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Natijadan nusxa olish"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-600 dark:text-emerald-400">Nusxalandi</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Nusxa</span>
            </>
          )}
        </button>
      </div>

      {/* Expression & Primary Readout */}
      <div className="mt-3 flex flex-col items-end gap-1.5 overflow-hidden">
        <div
          className="w-full text-right font-mono-tabular text-sm sm:text-base text-slate-500 dark:text-slate-400 min-h-[1.5rem] overflow-x-auto custom-scrollbar whitespace-nowrap"
          title={expression}
        >
          {expression ? (justEvaluated ? `${expression} =` : expression) : '\u00A0'}
        </div>

        <div className="w-full flex items-center justify-end gap-2 min-h-[3.25rem]">
          {error && <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />}
          <div
            className={`font-mono-tabular font-semibold tracking-tight text-right break-all leading-tight transition-all duration-150 ${mainSizeClass} ${
              error ? '' : 'text-slate-900 dark:text-slate-50'
            }`}
          >
            {formattedMain}
          </div>
        </div>

        {/* Live preview before pressing '=' */}
        <div className="w-full text-right font-mono-tabular text-xs sm:text-sm text-slate-400 dark:text-slate-500 min-h-[1.25rem] truncate">
          {!error && livePreview !== null && !justEvaluated
            ? `= ${formatDisplayWithSpaces(livePreview)}`
            : '\u00A0'}
        </div>
      </div>
    </div>
  );
};
