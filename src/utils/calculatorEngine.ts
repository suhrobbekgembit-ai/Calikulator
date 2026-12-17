export type AngleUnit = 'DEG' | 'RAD';

export interface EvaluationResult {
  ok: true;
  value: number;
  formatted: string;
}

export interface EvaluationError {
  ok: false;
  message: string;
}

export type EvalOutcome = EvaluationResult | EvaluationError;

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'percent' }
  | { type: 'factorial' };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  'π': Math.PI,
  e: Math.E,
};

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'log',
  'ln',
  'sqrt',
  'abs',
]);

function normalizeExpression(raw: string): string {
  return raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√\(/g, 'sqrt(')
    .replace(/√(\d+(\.\d+)?)/g, 'sqrt($1)')
    .replace(/√/g, 'sqrt')
    .replace(/,/g, '.')
    .trim();
}

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Number (including decimals and scientific notation like 1e-5 or 2.5e+8)
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let hasDot = false;
      while (i < expr.length && (/[0-9]/.test(expr[i]) || (expr[i] === '.' && !hasDot))) {
        if (expr[i] === '.') hasDot = true;
        numStr += expr[i];
        i++;
      }

      // Check for scientific notation e.g., 1e-7 or 1e+7 (only when followed by +/- or digit)
      if (
        i < expr.length &&
        (expr[i] === 'e' || expr[i] === 'E') &&
        ((i + 1 < expr.length && /[0-9]/.test(expr[i + 1])) ||
          (i + 2 < expr.length && (expr[i + 1] === '+' || expr[i + 1] === '-') && /[0-9]/.test(expr[i + 2])))
      ) {
        numStr += expr[i];
        i++;
        if (expr[i] === '+' || expr[i] === '-') {
          numStr += expr[i];
          i++;
        }
        while (i < expr.length && /[0-9]/.test(expr[i])) {
          numStr += expr[i];
          i++;
        }
      }

      const parsed = Number(numStr);
      if (Number.isNaN(parsed)) {
        throw new Error('Noto‘g‘ri son');
      }
      tokens.push({ type: 'number', value: parsed });
      continue;
    }

    // Identifiers (functions & constants like pi, π, e, sin, sqrt)
    if (/[a-zA-Zπ]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[a-zA-Zπ]/.test(expr[i])) {
        ident += expr[i];
        i++;
      }
      const lower = ident.toLowerCase();
      if (lower in CONSTANTS) {
        tokens.push({ type: 'number', value: CONSTANTS[lower] });
      } else if (FUNCTIONS.has(lower)) {
        tokens.push({ type: 'ident', value: lower });
      } else {
        throw new Error(`Noma'lum funksiya: ${ident}`);
      }
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    if (ch === '%') {
      tokens.push({ type: 'percent' });
      i++;
      continue;
    }

    if (ch === '!') {
      tokens.push({ type: 'factorial' });
      i++;
      continue;
    }

    if (['+', '-', '*', '/', '^'].includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    throw new Error(`Noto‘g‘ri belgi: ${ch}`);
  }

  // Insert implicit multiplication where appropriate:
  // number ( , number ident , ) ( , ) number , ) ident , % ( , % number , ! ( , ! number
  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    const prev = expanded[expanded.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        prev.type === 'percent' ||
        prev.type === 'factorial';
      const currStartsValue =
        curr.type === 'number' || curr.type === 'ident' || curr.type === 'lparen';
      if (prevEndsValue && currStartsValue) {
        expanded.push({ type: 'op', value: '*' });
      }
    }
    expanded.push(curr);
  }

  return expanded;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('Faktorial faqat manfiy bo‘lmagan butun sonlar uchun');
  }
  if (n > 170) {
    throw new Error('Cheksizlik');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

function cleanTrigNoise(val: number): number {
  if (Math.abs(val) < 1e-12) return 0;
  return val;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return 'Xato';
  }
  if (Object.is(value, -0) || value === 0) {
    return '0';
  }

  const abs = Math.abs(value);
  // Use scientific notation for very large or very small numbers
  if (abs >= 1e12 || (abs > 0 && abs < 1e-9)) {
    return value
      .toExponential(8)
      .replace(/(\.\d*?[1-9])0+e/, '$1e')
      .replace(/\.0+e/, 'e');
  }

  // Round to 12 significant digits to eliminate IEEE-754 noise (e.g. 0.1 + 0.2)
  const rounded = Number(value.toPrecision(12));
  const str = String(rounded);

  // Format integer part with thin spaces? Better to keep plain copy-friendly digits or narrow spaces only in UI.
  // Keeping plain number string makes editing & copying seamless.
  return str;
}

export function formatDisplayWithSpaces(numStr: string): string {
  if (!numStr || numStr.includes('e') || numStr.includes('E') || Number.isNaN(Number(numStr))) {
    return numStr;
  }
  const isNegative = numStr.startsWith('-');
  const unsigned = isNegative ? numStr.slice(1) : numStr;
  const [intPart, decPart] = unsigned.split('.');
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const prefix = isNegative ? '−' : '';
  return decPart !== undefined ? `${prefix}${groupedInt}.${decPart}` : `${prefix}${groupedInt}`;
}

export function evaluateExpression(rawExpr: string, angleUnit: AngleUnit = 'DEG'): EvalOutcome {
  try {
    const normalized = normalizeExpression(rawExpr);
    if (!normalized) {
      return { ok: true, value: 0, formatted: '0' };
    }

    // Auto-close unmatched left parentheses for convenience
    let openCount = 0;
    let closeCount = 0;
    for (const ch of normalized) {
      if (ch === '(') openCount++;
      else if (ch === ')') closeCount++;
    }
    const balanced =
      openCount > closeCount ? normalized + ')'.repeat(openCount - closeCount) : normalized;

    const tokens = tokenize(balanced);
    if (tokens.length === 0) {
      return { ok: true, value: 0, formatted: '0' };
    }

    let pos = 0;
    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    function parseAddSub(): number {
      let left = parseMulDiv();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        // Check if right operand is a standalone percentage (e.g. 200 + 15%)
        const startPos = pos;
        const right = parseMulDiv();
        const consumedPercentDirectly =
          tokens[pos - 1]?.type === 'percent' && pos - startPos === 2 && tokens[startPos]?.type === 'number';
        if (consumedPercentDirectly) {
          const pctValue = left * right; // right is already divided by 100
          left = op === '+' ? left + pctValue : left - pctValue;
        } else {
          left = op === '+' ? left + right : left - right;
        }
      }
      return left;
    }

    function parseMulDiv(): number {
      let left = parseUnary();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseUnary();
        if (op === '*') {
          left *= right;
        } else {
          if (right === 0) {
            throw new Error('Nolga bo‘lib bo‘lmaydi');
          }
          left /= right;
        }
      }
      return left;
    }

    function parseUnary(): number {
      const t = peek();
      if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const val = parseUnary();
        return t.value === '-' ? -val : val;
      }
      return parsePower();
    }

    function parsePower(): number {
      const base = parsePostfix();
      const t = peek();
      if (t?.type === 'op' && t.value === '^') {
        consume();
        const exponent = parseUnary();
        return Math.pow(base, exponent);
      }
      return base;
    }

    function parsePostfix(): number {
      let val = parsePrimary();
      while (peek()?.type === 'percent' || peek()?.type === 'factorial') {
        const t = consume();
        if (t.type === 'percent') {
          val = val / 100;
        } else if (t.type === 'factorial') {
          val = factorial(val);
        }
      }
      return val;
    }

    function parsePrimary(): number {
      const t = peek();
      if (!t) {
        throw new Error('Noto‘g‘ri ifoda');
      }

      if (t.type === 'number') {
        consume();
        return t.value;
      }

      if (t.type === 'ident') {
        const fn = (consume() as { type: 'ident'; value: string }).value;
        if (peek()?.type !== 'lparen') {
          throw new Error(`Qavs kutilmoqda: ${fn}(...)`);
        }
        consume(); // '('
        const arg = parseAddSub();
        if (peek()?.type !== 'rparen') {
          throw new Error('Yopiluvchi qavs yetishmayapti');
        }
        consume(); // ')'
        return applyFunction(fn, arg, angleUnit);
      }

      if (t.type === 'lparen') {
        consume();
        const val = parseAddSub();
        if (peek()?.type !== 'rparen') {
          throw new Error('Yopiluvchi qavs yetishmayapti');
        }
        consume();
        return val;
      }

      throw new Error('Noto‘g‘ri ifoda');
    }

    const result = parseAddSub();
    if (pos < tokens.length) {
      throw new Error('Noto‘g‘ri ifoda');
    }

    if (!Number.isFinite(result)) {
      return { ok: false, message: Number.isNaN(result) ? 'Noto‘g‘ri ifoda' : 'Cheksizlik' };
    }

    return {
      ok: true,
      value: result,
      formatted: formatNumber(result),
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Xato yuz berdi',
    };
  }
}

function applyFunction(fn: string, arg: number, angleUnit: AngleUnit): number {
  const toRad = (v: number) => (angleUnit === 'DEG' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleUnit === 'DEG' ? (v * 180) / Math.PI : v);

  switch (fn) {
    case 'sin':
      return cleanTrigNoise(Math.sin(toRad(arg)));
    case 'cos':
      return cleanTrigNoise(Math.cos(toRad(arg)));
    case 'tan': {
      const cosVal = cleanTrigNoise(Math.cos(toRad(arg)));
      if (cosVal === 0) {
        throw new Error('Aniqlanmagan (tan 90°)');
      }
      return cleanTrigNoise(Math.tan(toRad(arg)));
    }
    case 'asin':
      if (arg < -1 || arg > 1) throw new Error('Aniqlanish sohasi [-1, 1]');
      return fromRad(Math.asin(arg));
    case 'acos':
      if (arg < -1 || arg > 1) throw new Error('Aniqlanish sohasi [-1, 1]');
      return fromRad(Math.acos(arg));
    case 'atan':
      return fromRad(Math.atan(arg));
    case 'log':
      if (arg <= 0) throw new Error('Logarifm musbat son uchun');
      return Math.log10(arg);
    case 'ln':
      if (arg <= 0) throw new Error('Logarifm musbat son uchun');
      return Math.log(arg);
    case 'sqrt':
      if (arg < 0) throw new Error('Manfiy sondan ildiz olib bo‘lmaydi');
      return Math.sqrt(arg);
    case 'abs':
      return Math.abs(arg);
    default:
      throw new Error(`Noma'lum funksiya: ${fn}`);
  }
}
