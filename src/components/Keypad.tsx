import React from 'react';
import { Delete } from 'lucide-react';
import { AngleUnit } from '../utils/calculatorEngine';

export interface KeyAction {
  id: string;
  label: React.ReactNode;
  ariaLabel: string;
  variant?: 'number' | 'utility' | 'operator' | 'equals' | 'scientific' | 'memory';
  colSpan?: number;
  isActive?: boolean;
  onClick: () => void;
}

interface KeypadProps {
  isScientific: boolean;
  isSecondFn: boolean;
  angleUnit: AngleUnit;
  activeKeyId: string | null;
  memoryActive: boolean;
  onToggleSecondFn: () => void;
  onToggleAngleUnit: () => void;
  onAppend: (value: string) => void;
  onAppendFunction: (fnName: string) => void;
  onClearAll: () => void;
  onBackspace: () => void;
  onToggleSign: () => void;
  onEvaluate: () => void;
  onMemoryClear: () => void;
  onMemoryRecall: () => void;
  onMemoryAdd: () => void;
  onMemorySubtract: () => void;
  onMemoryStore: () => void;
  onSquare: () => void;
  onReciprocal: () => void;
}

export const Keypad: React.FC<KeypadProps> = ({
  isScientific,
  isSecondFn,
  angleUnit,
  activeKeyId,
  memoryActive,
  onToggleSecondFn,
  onToggleAngleUnit,
  onAppend,
  onAppendFunction,
  onClearAll,
  onBackspace,
  onToggleSign,
  onEvaluate,
  onMemoryClear,
  onMemoryRecall,
  onMemoryAdd,
  onMemorySubtract,
  onMemoryStore,
  onSquare,
  onReciprocal,
}) => {
  const memoryKeys: KeyAction[] = [
    {
      id: 'mc',
      label: 'MC',
      ariaLabel: 'Xotirani tozalash',
      variant: 'memory',
      onClick: onMemoryClear,
    },
    {
      id: 'mr',
      label: 'MR',
      ariaLabel: 'Xotiradan chaqirish',
      variant: 'memory',
      isActive: memoryActive,
      onClick: onMemoryRecall,
    },
    {
      id: 'm+',
      label: 'M+',
      ariaLabel: 'Xotiraga qo‘shish',
      variant: 'memory',
      onClick: onMemoryAdd,
    },
    {
      id: 'm-',
      label: 'M−',
      ariaLabel: 'Xotiradan ayirish',
      variant: 'memory',
      onClick: onMemorySubtract,
    },
    {
      id: 'ms',
      label: 'MS',
      ariaLabel: 'Xotiraga saqlash',
      variant: 'memory',
      onClick: onMemoryStore,
    },
  ];

  const scientificKeys: KeyAction[] = [
    {
      id: '2nd',
      label: '2nd',
      ariaLabel: 'Ikkinchi darajali funksiyalar',
      variant: 'scientific',
      isActive: isSecondFn,
      onClick: onToggleSecondFn,
    },
    {
      id: 'deg',
      label: angleUnit,
      ariaLabel: 'Burchak o‘lchovi',
      variant: 'scientific',
      onClick: onToggleAngleUnit,
    },
    {
      id: 'sin',
      label: isSecondFn ? 'sin⁻¹' : 'sin',
      ariaLabel: isSecondFn ? 'Arksinus' : 'Sinus',
      variant: 'scientific',
      onClick: () => onAppendFunction(isSecondFn ? 'asin' : 'sin'),
    },
    {
      id: 'cos',
      label: isSecondFn ? 'cos⁻¹' : 'cos',
      ariaLabel: isSecondFn ? 'Arkkosinus' : 'Kosinus',
      variant: 'scientific',
      onClick: () => onAppendFunction(isSecondFn ? 'acos' : 'cos'),
    },
    {
      id: 'tan',
      label: isSecondFn ? 'tan⁻¹' : 'tan',
      ariaLabel: isSecondFn ? 'Arktangens' : 'Tangens',
      variant: 'scientific',
      onClick: () => onAppendFunction(isSecondFn ? 'atan' : 'tan'),
    },
    {
      id: 'sq',
      label: isSecondFn ? 'x³' : 'x²',
      ariaLabel: isSecondFn ? 'Kub' : 'Kvadrat',
      variant: 'scientific',
      onClick: () => (isSecondFn ? onAppend('^3') : onSquare()),
    },
    {
      id: 'pow',
      label: 'xʸ',
      ariaLabel: 'Daraja',
      variant: 'scientific',
      onClick: () => onAppend('^'),
    },
    {
      id: 'sqrt',
      label: '√x',
      ariaLabel: 'Kvadrat ildiz',
      variant: 'scientific',
      onClick: () => onAppendFunction('sqrt'),
    },
    {
      id: 'log',
      label: isSecondFn ? '10ˣ' : 'log',
      ariaLabel: isSecondFn ? '10 darajasi' : 'O‘nli logarifm',
      variant: 'scientific',
      onClick: () => (isSecondFn ? onAppend('10^') : onAppendFunction('log')),
    },
    {
      id: 'ln',
      label: isSecondFn ? 'eˣ' : 'ln',
      ariaLabel: isSecondFn ? 'Eksponenta' : 'Natural logarifm',
      variant: 'scientific',
      onClick: () => (isSecondFn ? onAppend('e^') : onAppendFunction('ln')),
    },
    {
      id: 'lparen',
      label: '(',
      ariaLabel: 'Ochiluvchi qavs',
      variant: 'scientific',
      onClick: () => onAppend('('),
    },
    {
      id: 'rparen',
      label: ')',
      ariaLabel: 'Yopiluvchi qavs',
      variant: 'scientific',
      onClick: () => onAppend(')'),
    },
    {
      id: 'inv',
      label: '1/x',
      ariaLabel: 'Teskari qiymat',
      variant: 'scientific',
      onClick: onReciprocal,
    },
    {
      id: 'fact',
      label: 'n!',
      ariaLabel: 'Faktorial',
      variant: 'scientific',
      onClick: () => onAppend('!'),
    },
    {
      id: 'abs',
      label: '|x|',
      ariaLabel: 'Modul',
      variant: 'scientific',
      onClick: () => onAppendFunction('abs'),
    },
    {
      id: 'pi',
      label: 'π',
      ariaLabel: 'Pi soni',
      variant: 'scientific',
      onClick: () => onAppend('π'),
    },
    {
      id: 'e',
      label: 'e',
      ariaLabel: 'Eyler soni',
      variant: 'scientific',
      onClick: () => onAppend('e'),
    },
    {
      id: 'exp',
      label: '×10ˣ',
      ariaLabel: 'Ilmiy daraja',
      variant: 'scientific',
      onClick: () => onAppend('×10^'),
    },
    {
      id: 'mod1',
      label: '(',
      ariaLabel: 'Qavs',
      variant: 'scientific',
      onClick: () => onAppend('('),
    },
    {
      id: 'mod2',
      label: ')',
      ariaLabel: 'Qavs',
      variant: 'scientific',
      onClick: () => onAppend(')'),
    },
  ];

  // Keep a clean 15-button (3x5 or 5x3) or 16-button scientific block without duplicates
  const cleanScientificKeys = scientificKeys.slice(0, 15).concat([
    {
      id: 'pi',
      label: 'π',
      ariaLabel: 'Pi soni',
      variant: 'scientific',
      onClick: () => onAppend('π'),
    },
    {
      id: 'e',
      label: 'e',
      ariaLabel: 'Eyler soni',
      variant: 'scientific',
      onClick: () => onAppend('e'),
    },
    {
      id: 'exp',
      label: '×10ˣ',
      ariaLabel: 'Ilmiy daraja',
      variant: 'scientific',
      onClick: () => onAppend('×10^'),
    },
    {
      id: 'percent-sci',
      label: '%',
      ariaLabel: 'Foiz',
      variant: 'scientific',
      onClick: () => onAppend('%'),
    },
    {
      id: 'sign-sci',
      label: '±',
      ariaLabel: 'Ishorani almashtirish',
      variant: 'scientific',
      onClick: onToggleSign,
    },
  ]);

  const standardKeys: KeyAction[] = [
    {
      id: 'ac',
      label: 'AC',
      ariaLabel: 'Barchasini tozalash',
      variant: 'utility',
      onClick: onClearAll,
    },
    {
      id: 'backspace',
      label: <Delete className="w-5 h-5" />,
      ariaLabel: 'Oxirgi belgini o‘chirish',
      variant: 'utility',
      onClick: onBackspace,
    },
    {
      id: 'percent',
      label: '%',
      ariaLabel: 'Foiz',
      variant: 'utility',
      onClick: () => onAppend('%'),
    },
    {
      id: 'divide',
      label: '÷',
      ariaLabel: 'Bo‘lish',
      variant: 'operator',
      onClick: () => onAppend('÷'),
    },
    {
      id: '7',
      label: '7',
      ariaLabel: 'Yetti',
      variant: 'number',
      onClick: () => onAppend('7'),
    },
    {
      id: '8',
      label: '8',
      ariaLabel: 'Sakkiz',
      variant: 'number',
      onClick: () => onAppend('8'),
    },
    {
      id: '9',
      label: '9',
      ariaLabel: 'To‘qqiz',
      variant: 'number',
      onClick: () => onAppend('9'),
    },
    {
      id: 'multiply',
      label: '×',
      ariaLabel: 'Ko‘paytirish',
      variant: 'operator',
      onClick: () => onAppend('×'),
    },
    {
      id: '4',
      label: '4',
      ariaLabel: 'To‘rt',
      variant: 'number',
      onClick: () => onAppend('4'),
    },
    {
      id: '5',
      label: '5',
      ariaLabel: 'Besh',
      variant: 'number',
      onClick: () => onAppend('5'),
    },
    {
      id: '6',
      label: '6',
      ariaLabel: 'Olti',
      variant: 'number',
      onClick: () => onAppend('6'),
    },
    {
      id: 'subtract',
      label: '−',
      ariaLabel: 'Ayirish',
      variant: 'operator',
      onClick: () => onAppend('−'),
    },
    {
      id: '1',
      label: '1',
      ariaLabel: 'Bir',
      variant: 'number',
      onClick: () => onAppend('1'),
    },
    {
      id: '2',
      label: '2',
      ariaLabel: 'Ikki',
      variant: 'number',
      onClick: () => onAppend('2'),
    },
    {
      id: '3',
      label: '3',
      ariaLabel: 'Uch',
      variant: 'number',
      onClick: () => onAppend('3'),
    },
    {
      id: 'add',
      label: '+',
      ariaLabel: 'Qo‘shish',
      variant: 'operator',
      onClick: () => onAppend('+'),
    },
    {
      id: 'sign',
      label: '±',
      ariaLabel: 'Musbat yoki manfiy ishora',
      variant: 'number',
      onClick: onToggleSign,
    },
    {
      id: '0',
      label: '0',
      ariaLabel: 'Nol',
      variant: 'number',
      onClick: () => onAppend('0'),
    },
    {
      id: 'dot',
      label: '.',
      ariaLabel: 'O‘nlik nuqta',
      variant: 'number',
      onClick: () => onAppend('.'),
    },
    {
      id: 'equals',
      label: '=',
      ariaLabel: 'Hisoblash',
      variant: 'equals',
      onClick: onEvaluate,
    },
  ];

  const getButtonStyle = (key: KeyAction) => {
    const isPressed = activeKeyId === key.id;
    const pressTransform = isPressed ? 'scale-[0.96]' : 'active:scale-[0.96]';

    switch (key.variant) {
      case 'equals':
        return `${pressTransform} bg-amber-500 hover:bg-amber-600 text-white dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-slate-950 font-semibold border border-amber-600/20 dark:border-amber-400/20`;
      case 'operator':
        return `${pressTransform} bg-amber-50/90 hover:bg-amber-100 text-amber-700 dark:bg-amber-500/12 dark:hover:bg-amber-500/20 dark:text-amber-400 font-semibold border border-amber-200/70 dark:border-amber-500/20 ${
          isPressed ? 'ring-2 ring-amber-400/50' : ''
        }`;
      case 'utility':
        return `${pressTransform} bg-slate-100 hover:bg-slate-200/80 text-slate-700 dark:bg-[#171c26] dark:hover:bg-[#1f2634] dark:text-slate-200 font-medium border border-slate-200/80 dark:border-slate-800 ${
          key.id === 'ac' ? 'text-rose-600 dark:text-rose-400' : ''
        }`;
      case 'scientific':
        return `${pressTransform} ${
          key.isActive
            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 border-slate-900 dark:border-slate-100'
            : 'bg-slate-100/80 hover:bg-slate-200/70 text-slate-700 dark:bg-[#141923] dark:hover:bg-[#1b2230] dark:text-slate-300 border-slate-200/80 dark:border-slate-800/90'
        } font-medium border text-xs sm:text-sm`;
      case 'memory':
        return `${pressTransform} ${
          key.isActive
            ? 'text-amber-600 dark:text-amber-400 font-semibold'
            : 'text-slate-500 dark:text-slate-400 font-medium'
        } bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70 text-xs`;
      case 'number':
      default:
        return `${pressTransform} bg-white hover:bg-slate-50 text-slate-900 dark:bg-[#181e2a] dark:hover:bg-[#202838] dark:text-slate-100 font-medium border border-slate-200/90 dark:border-slate-800 ${
          isPressed ? 'bg-slate-100 dark:bg-[#252e40]' : ''
        }`;
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Memory row */}
      <div className="grid grid-cols-5 gap-1.5 border-b border-slate-200/80 dark:border-slate-800/80 pb-2.5">
        {memoryKeys.map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={k.onClick}
            aria-label={k.ariaLabel}
            className={`h-9 rounded-lg font-mono-tabular transition-all duration-150 flex items-center justify-center whitespace-nowrap select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${getButtonStyle(
              k
            )}`}
          >
            {k.label}
          </button>
        ))}
      </div>

      {/* Main Keypad Grid */}
      <div className={`grid gap-3 ${isScientific ? 'grid-cols-1 md:grid-cols-9' : 'grid-cols-1'}`}>
        {isScientific && (
          <div className="md:col-span-5 grid grid-cols-5 gap-2">
            {cleanScientificKeys.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={k.onClick}
                aria-label={k.ariaLabel}
                className={`min-h-[46px] sm:min-h-[52px] rounded-xl font-mono-tabular transition-all duration-150 flex items-center justify-center whitespace-nowrap select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${getButtonStyle(
                  k
                )}`}
              >
                {k.label}
              </button>
            ))}
          </div>
        )}

        <div className={`${isScientific ? 'md:col-span-4' : ''} grid grid-cols-4 gap-2`}>
          {standardKeys.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={k.onClick}
              aria-label={k.ariaLabel}
              className={`min-h-[52px] sm:min-h-[58px] rounded-xl font-mono-tabular text-lg sm:text-xl transition-all duration-150 flex items-center justify-center whitespace-nowrap select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${getButtonStyle(
                k
              )}`}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
