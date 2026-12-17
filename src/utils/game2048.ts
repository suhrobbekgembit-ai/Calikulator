export type GridSize = 4 | 5;
export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
export type GameState = 'TITLE_MENU' | 'PLAYING' | 'VICTORY' | 'GAME_OVER';

export type Board = number[][];

export interface MoveResult {
  board: Board;
  moved: boolean;
  scoreGained: number;
  maxMergedValue: number;
  mergedCells: Set<string>;
  spawnedCell: string | null;
}

export interface GameStats {
  bestScore4: number;
  bestScore5: number;
  gamesPlayed: number;
  highestTile: number;
}

export function createEmptyBoard(size: GridSize): Board {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

export function getEmptyCells(board: Board): Array<{ r: number; c: number }> {
  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) {
        cells.push({ r, c });
      }
    }
  }
  return cells;
}

export function spawnRandomTile(board: Board): { board: Board; spawnedCell: string | null } {
  const empty = getEmptyCells(board);
  if (empty.length === 0) {
    return { board, spawnedCell: null };
  }
  const next = cloneBoard(board);
  const pick = empty[Math.floor(Math.random() * empty.length)];
  next[pick.r][pick.c] = Math.random() < 0.9 ? 2 : 4;
  return { board: next, spawnedCell: `${pick.r}-${pick.c}` };
}

export function initBoard(size: GridSize): { board: Board; spawnedCell: string | null } {
  const empty = createEmptyBoard(size);
  const first = spawnRandomTile(empty);
  return spawnRandomTile(first.board);
}

function slideAndMergeLine(line: number[]): {
  line: number[];
  scoreGained: number;
  mergedIndices: number[];
  maxMerged: number;
} {
  const nonZero = line.filter((v) => v !== 0);
  const result: number[] = [];
  const mergedIndices: number[] = [];
  let scoreGained = 0;
  let maxMerged = 0;

  let i = 0;
  while (i < nonZero.length) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const merged = nonZero[i] * 2;
      result.push(merged);
      mergedIndices.push(result.length - 1);
      scoreGained += merged;
      if (merged > maxMerged) maxMerged = merged;
      i += 2;
    } else {
      result.push(nonZero[i]);
      i += 1;
    }
  }

  while (result.length < line.length) {
    result.push(0);
  }

  return { line: result, scoreGained, mergedIndices, maxMerged };
}

export function moveBoard(board: Board, direction: Direction): MoveResult {
  const size = board.length;
  const next = createEmptyBoard(size as GridSize);
  const mergedCells = new Set<string>();
  let totalScoreGained = 0;
  let maxMergedValue = 0;
  let moved = false;

  for (let i = 0; i < size; i++) {
    const line: number[] = [];
    for (let j = 0; j < size; j++) {
      if (direction === 'LEFT') line.push(board[i][j]);
      else if (direction === 'RIGHT') line.push(board[i][size - 1 - j]);
      else if (direction === 'UP') line.push(board[j][i]);
      else line.push(board[size - 1 - j][i]);
    }

    const { line: slid, scoreGained, mergedIndices, maxMerged } = slideAndMergeLine(line);
    totalScoreGained += scoreGained;
    if (maxMerged > maxMergedValue) maxMergedValue = maxMerged;

    for (let j = 0; j < size; j++) {
      const val = slid[j];
      let r = 0;
      let c = 0;
      if (direction === 'LEFT') {
        r = i;
        c = j;
      } else if (direction === 'RIGHT') {
        r = i;
        c = size - 1 - j;
      } else if (direction === 'UP') {
        r = j;
        c = i;
      } else {
        r = size - 1 - j;
        c = i;
      }

      next[r][c] = val;
      if (next[r][c] !== board[r][c]) {
        moved = true;
      }
      if (mergedIndices.includes(j)) {
        mergedCells.add(`${r}-${c}`);
      }
    }
  }

  if (!moved) {
    return {
      board,
      moved: false,
      scoreGained: 0,
      maxMergedValue: 0,
      mergedCells,
      spawnedCell: null,
    };
  }

  const spawned = spawnRandomTile(next);
  return {
    board: spawned.board,
    moved: true,
    scoreGained: totalScoreGained,
    maxMergedValue,
    mergedCells,
    spawnedCell: spawned.spawnedCell,
  };
}

export function getMaxTile(board: Board): number {
  let max = 0;
  for (const row of board) {
    for (const val of row) {
      if (val > max) max = val;
    }
  }
  return max;
}

export function hasMovesAvailable(board: Board): boolean {
  const size = board.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const val = board[r][c];
      if (val === 0) return true;
      if (r + 1 < size && board[r + 1][c] === val) return true;
      if (c + 1 < size && board[r][c + 1] === val) return true;
    }
  }
  return false;
}
