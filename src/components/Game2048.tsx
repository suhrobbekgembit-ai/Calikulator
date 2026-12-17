import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Play,
  RotateCcw,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Board,
  cloneBoard,
  Direction,
  GameState,
  GameStats,
  getMaxTile,
  GridSize,
  hasMovesAvailable,
  initBoard,
  moveBoard,
} from '../utils/game2048';
import {
  playGameOverSound,
  playMergeSound,
  playMoveSound,
  playVictorySound,
} from '../utils/soundFx';

const GAME_STATS_KEY = 'uz_2048_stats_v1';
const GAME_SOUND_KEY = 'uz_2048_sound_v1';
const MAX_UNDOS = 3;

interface UndoSnapshot {
  board: Board;
  score: number;
  moves: number;
}

const DEFAULT_STATS: GameStats = {
  bestScore4: 0,
  bestScore5: 0,
  gamesPlayed: 0,
  highestTile: 0,
};

function getTileClasses(value: number): string {
  switch (value) {
    case 0:
      return 'bg-slate-200/70 dark:bg-[#171c26] text-transparent';
    case 2:
      return 'bg-white dark:bg-[#222938] text-slate-900 dark:text-slate-100 border border-slate-200/90 dark:border-slate-700/70';
    case 4:
      return 'bg-slate-100 dark:bg-[#2a3345] text-slate-900 dark:text-slate-100 border border-slate-300/70 dark:border-slate-600/70';
    case 8:
      return 'bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/30';
    case 16:
      return 'bg-amber-200 dark:bg-amber-500/35 text-amber-950 dark:text-amber-200 border border-amber-400/60 dark:border-amber-500/40';
    case 32:
      return 'bg-orange-400 dark:bg-orange-500 text-white border border-orange-500/30';
    case 64:
      return 'bg-orange-500 dark:bg-orange-600 text-white border border-orange-600/30';
    case 128:
      return 'bg-amber-500 dark:bg-amber-500 text-white dark:text-slate-950 border border-amber-600/20';
    case 256:
      return 'bg-amber-600 dark:bg-amber-400 text-white dark:text-slate-950 border border-amber-700/20';
    case 512:
      return 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 border border-emerald-700/20';
    case 1024:
      return 'bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 border border-cyan-700/20';
    case 2048:
    default:
      return 'bg-slate-900 dark:bg-slate-100 text-amber-400 dark:text-slate-950 border border-amber-500/60';
  }
}

function getTileFontSize(value: number, gridSize: GridSize): string {
  const digits = String(value).length;
  if (gridSize === 5) {
    if (digits >= 4) return 'text-base sm:text-lg';
    if (digits === 3) return 'text-lg sm:text-xl';
    return 'text-xl sm:text-2xl';
  }
  if (digits >= 4) return 'text-lg sm:text-2xl';
  if (digits === 3) return 'text-2xl sm:text-3xl';
  return 'text-2xl sm:text-4xl';
}

export const Game2048: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gridSize, setGridSize] = useState<GridSize>(4);
  const [board, setBoard] = useState<Board>(() => initBoard(4).board);
  const [score, setScore] = useState<number>(0);
  const [lastGain, setLastGain] = useState<number>(0);
  const [moves, setMoves] = useState<number>(0);
  const [undosLeft, setUndosLeft] = useState<number>(MAX_UNDOS);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [hasWonThisRun, setHasWonThisRun] = useState<boolean>(false);
  const [mergedCells, setMergedCells] = useState<Set<string>>(new Set());
  const [spawnedCell, setSpawnedCell] = useState<string | null>(null);
  const [boardTick, setBoardTick] = useState<number>(0);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(GAME_SOUND_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [stats, setStats] = useState<GameStats>(() => {
    try {
      const saved = localStorage.getItem(GAME_STATS_KEY);
      if (!saved) return DEFAULT_STATS;
      const parsed = JSON.parse(saved);
      return { ...DEFAULT_STATS, ...parsed };
    } catch {
      return DEFAULT_STATS;
    }
  });

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const gainTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(GAME_STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  useEffect(() => {
    try {
      localStorage.setItem(GAME_SOUND_KEY, String(soundEnabled));
    } catch {
      // ignore
    }
  }, [soundEnabled]);

  const bestScore = gridSize === 4 ? stats.bestScore4 : stats.bestScore5;

  const startNewGame = useCallback(
    (targetSize: GridSize = gridSize) => {
      const initial = initBoard(targetSize);
      setGridSize(targetSize);
      setBoard(initial.board);
      setScore(0);
      setLastGain(0);
      setMoves(0);
      setUndosLeft(MAX_UNDOS);
      setUndoStack([]);
      setHasWonThisRun(false);
      setMergedCells(new Set());
      setSpawnedCell(initial.spawnedCell);
      setBoardTick((t) => t + 1);
      setGameState('PLAYING');
      setStats((prev) => ({
        ...prev,
        gamesPlayed: prev.gamesPlayed + 1,
        highestTile: Math.max(prev.highestTile, getMaxTile(initial.board)),
      }));
    },
    [gridSize]
  );

  const handleMove = useCallback(
    (dir: Direction) => {
      if (gameState !== 'PLAYING') return;

      const result = moveBoard(board, dir);
      if (!result.moved) return;

      setUndoStack((prev) => [
        ...prev.slice(-(MAX_UNDOS - 1)),
        { board: cloneBoard(board), score, moves },
      ]);

      const nextScore = score + result.scoreGained;
      const nextMoves = moves + 1;
      const maxTileNow = getMaxTile(result.board);

      setBoard(result.board);
      setScore(nextScore);
      setMoves(nextMoves);
      setMergedCells(result.mergedCells);
      setSpawnedCell(result.spawnedCell);
      setBoardTick((t) => t + 1);

      if (result.scoreGained > 0) {
        setLastGain(result.scoreGained);
        if (gainTimerRef.current) window.clearTimeout(gainTimerRef.current);
        gainTimerRef.current = window.setTimeout(() => setLastGain(0), 700);
        playMergeSound(soundEnabled, result.maxMergedValue);
      } else {
        playMoveSound(soundEnabled);
      }

      setStats((prev) => ({
        ...prev,
        bestScore4: gridSize === 4 ? Math.max(prev.bestScore4, nextScore) : prev.bestScore4,
        bestScore5: gridSize === 5 ? Math.max(prev.bestScore5, nextScore) : prev.bestScore5,
        highestTile: Math.max(prev.highestTile, maxTileNow),
      }));

      if (!hasWonThisRun && maxTileNow >= 2048) {
        setHasWonThisRun(true);
        setGameState('VICTORY');
        playVictorySound(soundEnabled);
        return;
      }

      if (!hasMovesAvailable(result.board)) {
        setGameState('GAME_OVER');
        playGameOverSound(soundEnabled);
      }
    },
    [board, gameState, gridSize, hasWonThisRun, moves, score, soundEnabled]
  );

  const handleUndo = useCallback(() => {
    if (gameState !== 'PLAYING' || undoStack.length === 0 || undosLeft <= 0) return;
    const prev = undoStack[undoStack.length - 1];
    setBoard(prev.board);
    setScore(prev.score);
    setMoves(prev.moves);
    setUndoStack((s) => s.slice(0, -1));
    setUndosLeft((u) => u - 1);
    setMergedCells(new Set());
    setSpawnedCell(null);
  }, [gameState, undoStack, undosLeft]);

  // Keyboard support (Arrow keys + WASD)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          handleMove('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          handleMove('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          handleMove('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          handleMove('RIGHT');
          break;
        case 'z':
        case 'Z':
          e.preventDefault();
          handleUndo();
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, handleMove, handleUndo]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    const minSwipe = 28;
    if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      handleMove(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      handleMove(dy > 0 ? 'DOWN' : 'UP');
    }
  };

  const currentMaxTile = getMaxTile(board);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
      {/* Main Game Arena */}
      <section
        aria-label="2048 o‘yin maydoni"
        className="lg:col-span-7 flex flex-col gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0f131b] p-4 sm:p-6"
      >
        {/* Top Game HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151e] px-3.5 py-2 min-w-[92px]">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Ball
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg sm:text-xl font-mono-tabular font-bold text-slate-900 dark:text-slate-50">
                  {score}
                </span>
                {lastGain > 0 && (
                  <span className="text-xs font-mono-tabular font-semibold text-amber-600 dark:text-amber-400">
                    +{lastGain}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151e] px-3.5 py-2 min-w-[92px]">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Rekord ({gridSize}×{gridSize})
              </div>
              <div className="text-lg sm:text-xl font-mono-tabular font-bold text-amber-600 dark:text-amber-400">
                {bestScore}
              </div>
            </div>

            <div className="hidden sm:block rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151e] px-3.5 py-2">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Yurishlar
              </div>
              <div className="text-lg sm:text-xl font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                {moves}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {gameState === 'PLAYING' && (
              <button
                type="button"
                onClick={handleUndo}
                disabled={undoStack.length === 0 || undosLeft <= 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1c2331] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                title="Oxirgi yurishni bekor qilish (Z)"
              >
                <Undo2 className="w-4 h-4" />
                <span>Orqaga ({undosLeft})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              aria-label={soundEnabled ? 'Ovozni o‘chirish' : 'Ovozni yoqish'}
              title={soundEnabled ? 'Ovoz yoqilgan' : 'Ovoz o‘chirilgan'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {gameState !== 'TITLE_MENU' && (
              <button
                type="button"
                onClick={() => startNewGame(gridSize)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Qayta</span>
              </button>
            )}
          </div>
        </div>

        {/* Board Stage */}
        <div className="relative flex-1 flex items-center justify-center py-2">
          <div
            className="relative w-full max-w-[440px] aspect-square rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-200/80 dark:bg-[#11151e] p-3 touch-none select-none"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Grid Cells */}
            <div
              className={`grid w-full h-full gap-2.5 ${
                gridSize === 5 ? 'grid-cols-5 grid-rows-5' : 'grid-cols-4 grid-rows-4'
              }`}
            >
              {board.map((row, r) =>
                row.map((val, c) => {
                  const key = `${r}-${c}`;
                  const isMerged = mergedCells.has(key);
                  const isSpawned = spawnedCell === key;
                  return (
                    <div
                      key={`${key}-${isSpawned || isMerged ? boardTick : 'static'}`}
                      className={`rounded-xl flex items-center justify-center font-mono-tabular font-bold transition-colors duration-150 ${getTileClasses(
                        val
                      )} ${getTileFontSize(val, gridSize)} ${
                        isMerged ? 'animate-tile-merge' : isSpawned ? 'animate-tile-pop' : ''
                      }`}
                    >
                      {val !== 0 ? val : ''}
                    </div>
                  );
                })
              )}
            </div>

            {/* TITLE_MENU Overlay */}
            {gameState === 'TITLE_MENU' && (
              <div className="absolute inset-0 z-10 rounded-2xl bg-white/95 dark:bg-[#0f131b]/95 backdrop-blur-xs p-6 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-mono-tabular text-amber-600 dark:text-amber-400 font-semibold tracking-wide">
                  Mantiqiy Boshqotirma
                </span>
                <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  2048 O‘yini
                </h1>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 max-w-xs leading-relaxed">
                  Bir xil raqamli plitkalarni strelkalar yoki barmoq bilan surib birlashtiring va{' '}
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                    2048
                  </span>{' '}
                  sonini hosil qiling.
                </p>

                {/* Grid Size Selector */}
                <div className="mt-5 flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#171c26] border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setGridSize(4)}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      gridSize === 4
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#222938] dark:text-slate-50'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    4×4 Klassik
                  </button>
                  <button
                    type="button"
                    onClick={() => setGridSize(5)}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      gridSize === 5
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#222938] dark:text-slate-50'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    5×5 Keng maydon
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => startNewGame(gridSize)}
                  className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white dark:text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>O‘yinni boshlash</span>
                </button>
              </div>
            )}

            {/* VICTORY Overlay */}
            {gameState === 'VICTORY' && (
              <div className="absolute inset-0 z-10 rounded-2xl bg-slate-950/85 backdrop-blur-xs p-6 flex flex-col items-center justify-center text-center text-white">
                <div className="w-12 h-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mb-3">
                  <Trophy className="w-6 h-6" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold">2048 ga yetdingiz!</h2>
                <p className="mt-2 text-sm text-slate-300 font-mono-tabular">
                  Ball: {score} · Yurishlar: {moves}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGameState('PLAYING')}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Davom etish
                  </button>
                  <button
                    type="button"
                    onClick={() => startNewGame(gridSize)}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Qayta o‘ynash
                  </button>
                </div>
              </div>
            )}

            {/* GAME_OVER Overlay */}
            {gameState === 'GAME_OVER' && (
              <div className="absolute inset-0 z-10 rounded-2xl bg-slate-950/85 backdrop-blur-xs p-6 flex flex-col items-center justify-center text-center text-white">
                <h2 className="text-2xl sm:text-3xl font-bold">O‘yin tugadi</h2>
                <p className="mt-2 text-sm text-slate-300">
                  Boshqa yurish qolmadi. Yaxshi natija!
                </p>
                <div className="mt-4 flex items-center gap-6 font-mono-tabular text-sm text-slate-200">
                  <div>
                    <div className="text-xs text-slate-400">Ball</div>
                    <div className="text-xl font-bold text-amber-400">{score}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Eng katta plitka</div>
                    <div className="text-xl font-bold">{currentMaxTile}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Yurishlar</div>
                    <div className="text-xl font-bold">{moves}</div>
                  </div>
                </div>
                <div className="mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => startNewGame(gridSize)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Qayta o‘ynash</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGameState('TITLE_MENU')}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Menyu
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Side Ledger: Controls, Progress & Personal Stats */}
      <aside className="lg:col-span-5 flex flex-col gap-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151e] p-5">
        {/* Directional Pad for Mouse / Touch */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Boshqaruv tugmalari
            </h2>
            <button
              type="button"
              onClick={() => setGameState('TITLE_MENU')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              Rejimni o‘zgartirish
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 max-w-[204px] mx-auto py-2">
            <div />
            <button
              type="button"
              onClick={() => handleMove('UP')}
              disabled={gameState !== 'PLAYING'}
              aria-label="Tepaga surish"
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 active:scale-95 dark:bg-[#181e2a] dark:hover:bg-[#222a3a] flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <div />
            <button
              type="button"
              onClick={() => handleMove('LEFT')}
              disabled={gameState !== 'PLAYING'}
              aria-label="Chapga surish"
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 active:scale-95 dark:bg-[#181e2a] dark:hover:bg-[#222a3a] flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleMove('DOWN')}
              disabled={gameState !== 'PLAYING'}
              aria-label="Pastga surish"
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 active:scale-95 dark:bg-[#181e2a] dark:hover:bg-[#222a3a] flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleMove('RIGHT')}
              disabled={gameState !== 'PLAYING'}
              aria-label="O‘ngga surish"
              className="h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 active:scale-95 dark:bg-[#181e2a] dark:hover:bg-[#222a3a] flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
          <p className="mt-1 text-center text-xs text-slate-500 dark:text-slate-400">
            Klaviatura: Strelkalar (↑ ↓ ← →) yoki W A S D · Z (Orqaga)
          </p>
        </div>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Statistics */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Shaxsiy statistika
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-600 dark:text-slate-400">Joriy eng katta plitka</span>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {currentMaxTile}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-600 dark:text-slate-400">Rekord (4×4)</span>
              <span className="font-mono-tabular font-semibold text-amber-600 dark:text-amber-400">
                {stats.bestScore4}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-600 dark:text-slate-400">Rekord (5×5)</span>
              <span className="font-mono-tabular font-semibold text-amber-600 dark:text-amber-400">
                {stats.bestScore5}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-600 dark:text-slate-400">Tarixdagi eng katta plitka</span>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {stats.highestTile || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-600 dark:text-slate-400">O‘ynalgan o‘yinlar</span>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                {stats.gamesPlayed}
              </span>
            </div>
          </div>
        </div>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Short Strategy Tip */}
        <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Maslahat:</span> Eng
          katta sonli plitkani burchakda ushlab turing va yonidagi qatorni tartib bilan to‘ldiring.
        </div>
      </aside>
    </div>
  );
};
