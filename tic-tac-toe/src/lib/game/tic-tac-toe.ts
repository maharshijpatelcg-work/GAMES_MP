export type PlayerMark = "X" | "O";
export type Cell = PlayerMark | null;
export type Difficulty = "low" | "medium" | "high";
export type GameOutcome = PlayerMark | "draw" | null;

const WINNING_LINES: readonly (readonly number[])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function getAvailableMoves(board: readonly Cell[]): number[] {
  return board.reduce<number[]>((moves, cell, index) => {
    if (cell === null) moves.push(index);
    return moves;
  }, []);
}

export function getWinningLine(
  board: readonly Cell[],
): readonly number[] | null {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    const mark = board[a];

    if (mark !== null && mark === board[b] && mark === board[c]) {
      return line;
    }
  }

  return null;
}

export function getGameResult(board: readonly Cell[]): GameOutcome {
  const winningLine = getWinningLine(board);

  if (winningLine !== null) {
    const winner = board[winningLine[0]];
    return winner;
  }

  if (board.every((cell) => cell !== null)) {
    return "draw";
  }

  return null;
}

function findWinningMove(
  board: readonly Cell[],
  player: PlayerMark,
): number | null {
  for (const index of getAvailableMoves(board)) {
    const candidate = [...board];
    candidate[index] = player;

    if (getGameResult(candidate) === player) {
      return index;
    }
  }

  return null;
}

function getMediumMove(board: readonly Cell[]): number | null {
  // First: win immediately when possible.
  const winningMove = findWinningMove(board, "O");

  if (winningMove !== null) return winningMove;

  // Second: prevent the human player from winning.
  const blockingMove = findWinningMove(board, "X");

  if (blockingMove !== null) return blockingMove;

  const available = getAvailableMoves(board);

  // Third: take the center.
  if (available.includes(4)) return 4;

  // Fourth: prefer corners, then edges.
  const preferredMoves = [0, 2, 6, 8, 1, 3, 5, 7];

  return preferredMoves.find((index) => available.includes(index)) ?? null;
}

function minimax(
  board: Cell[],
  isMaximizing: boolean,
  depth: number,
): number {
  const result = getGameResult(board);

  if (result === "O") return 10 - depth;
  if (result === "X") return depth - 10;
  if (result === "draw") return 0;

  const available = getAvailableMoves(board);

  if (isMaximizing) {
    let bestScore = -Infinity;

    for (const index of available) {
      board[index] = "O";
      const score = minimax(board, false, depth + 1);
      board[index] = null;

      bestScore = Math.max(bestScore, score);
    }

    return bestScore;
  }

  let bestScore = Infinity;

  for (const index of available) {
    board[index] = "X";
    const score = minimax(board, true, depth + 1);
    board[index] = null;

    bestScore = Math.min(bestScore, score);
  }

  return bestScore;
}

export function getComputerMove(
  board: readonly Cell[],
  difficulty: Difficulty,
): number | null {
  if (getGameResult(board) !== null) return null;

  const available = getAvailableMoves(board);

  if (available.length === 0) return null;

  // LOW: choose any valid empty position.
  if (difficulty === "low") {
    return available[Math.floor(Math.random() * available.length)];
  }

  // MEDIUM: use immediate win, block and positional strategy.
  if (difficulty === "medium") {
    return getMediumMove(board);
  }

  // HIGH: use Minimax to choose an optimal move.
  const mutableBoard = [...board];
  let bestScore = -Infinity;
  let bestMove: number | null = null;

  for (const index of available) {
    mutableBoard[index] = "O";

    const score = minimax(mutableBoard, false, 0);

    mutableBoard[index] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMove = index;
    }
  }

  return bestMove;
}

export function getNextPlayer(currentPlayer: PlayerMark): PlayerMark {
  return currentPlayer === "X" ? "O" : "X";
}
