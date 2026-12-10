"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Bot,
  Circle,
  RotateCcw,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";

import {
  getComputerMove,
  getGameResult,
  getNextPlayer,
  getWinningLine,
  type Cell,
  type Difficulty,
  type GameOutcome,
  type PlayerMark,
} from "@/lib/game/tic-tac-toe";

interface TicTacToeGameProps {
  mode: "two-player" | "computer";
  difficulty: Difficulty;
  playerNames: { x: string; o: string };
  onExit: () => void;
}

interface Score {
  x: number;
  o: number;
  draws: number;
}

export function TicTacToeGame({
  mode,
  difficulty,
  playerNames,
  onExit,
}: TicTacToeGameProps) {
  const [board, setBoard] = useState<Cell[]>(() => Array(9).fill(null));
  const [currentTurn, setCurrentTurn] = useState<PlayerMark>("X");

  const [score, setScore] = useState<Score>({
    x: 0,
    o: 0,
    draws: 0,
  });

  const result = getGameResult(board);
  const winningLine = getWinningLine(board);
  const isTwoPlayer = mode === "two-player";

  const difficultyLabel =
    difficulty.charAt(0).toUpperCase() + difficulty.slice(1);

  function updateScore(outcome: Exclude<GameOutcome, null>) {
    setScore((current) => {
      if (outcome === "X") {
        return { ...current, x: current.x + 1 };
      }

      if (outcome === "O") {
        return { ...current, o: current.o + 1 };
      }

      return { ...current, draws: current.draws + 1 };
    });
  }

  function handleMove(index: number) {
    if (result !== null || board[index] !== null) return;

    // LOCAL TWO-PLAYER GAME
    if (isTwoPlayer) {
      const nextBoard = [...board];
      nextBoard[index] = currentTurn;

      const nextResult = getGameResult(nextBoard);

      setBoard(nextBoard);

      if (nextResult !== null) {
        updateScore(nextResult);
      } else {
        setCurrentTurn(getNextPlayer(currentTurn));
      }

      return;
    }

    // PLAYER VS COMPUTER
    const nextBoard = [...board];
    nextBoard[index] = "X";

    const humanResult = getGameResult(nextBoard);

    if (humanResult !== null) {
      setBoard(nextBoard);
      updateScore(humanResult);
      return;
    }

    const computerMove = getComputerMove(nextBoard, difficulty);

    if (computerMove === null) {
      setBoard(nextBoard);
      return;
    }

    nextBoard[computerMove] = "O";

    const finalResult = getGameResult(nextBoard);

    setBoard(nextBoard);

    if (finalResult !== null) {
      updateScore(finalResult);
    }
  }

  function restartGame() {
    setBoard(Array(9).fill(null));
    setCurrentTurn("X");
  }

  function resetSession() {
    setBoard(Array(9).fill(null));
    setCurrentTurn("X");
    setScore({ x: 0, o: 0, draws: 0 });
  }

  const status =
    result === "X"
      ? isTwoPlayer
        ? `${playerNames.x} wins this round!`
        : "Victory! You won this round."
      : result === "O"
        ? isTwoPlayer
          ? `${playerNames.o} wins this round!`
          : "The computer won this round."
        : result === "draw"
          ? "A draw. Nobody takes this round."
          : isTwoPlayer
            ? `${currentTurn === "X" ? playerNames.x : playerNames.o}'s turn. Make your move.`
            : "Your turn. Place your X.";

  const turnLabel =
    result !== null
      ? "ROUND FINISHED"
      : isTwoPlayer
        ? `${currentTurn === "X" ? playerNames.x.toUpperCase() : playerNames.o.toUpperCase()} · YOUR TURN`
        : "YOUR TURN · X";

  return (
    <main className="game-screen">
      <header className="game-topbar">
        <button className="game-back-button" type="button" onClick={onExit}>
          <ArrowLeft size={17} />
          Back to lobby
        </button>

        <div className="game-brand">
          <span className="brand-mark">
            <span />
            <span />
            <span />
            <span />
          </span>
          TIC-TAC-TOE
        </div>

        <div className="game-mode-label">
          {isTwoPlayer ? <Users size={15} /> : <Bot size={15} />}
          {isTwoPlayer ? "2 PLAYERS" : "VS COMPUTER"}
        </div>
      </header>

      <section className="game-container">
        <div className="game-intro">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            {isTwoPlayer ? "LOCAL MULTIPLAYER" : "THE STRATEGY ARENA"}
          </div>

          <h1>
            {isTwoPlayer ? "Pass & play" : "Your move"}
            <span>.</span>
          </h1>

          <p>
            {isTwoPlayer
              ? `${playerNames.x} vs ${playerNames.o}. Take turns and claim the victory.`
              : "Outsmart the machine. Protect your line. Take the victory."}
          </p>
        </div>

        <div className="game-meta-row">
          <div className="game-difficulty">
            <span className="game-meta-icon">
              {isTwoPlayer ? <Users size={15} /> : <Zap size={15} />}
            </span>
            <div>
              <small>{isTwoPlayer ? "GAME MODE" : "AI DIFFICULTY"}</small>
              <strong>{isTwoPlayer ? "Two Players" : difficultyLabel}</strong>
            </div>
          </div>

          <div className="game-turn-label">
            <span className={result ? "turn-dot turn-finished" : "turn-dot"} />
            {turnLabel}
          </div>
        </div>

        <div className="game-scoreboard">
          <div className="game-score-card score-human">
            <div className="score-card-label">
              <span className="score-mark score-mark-x"><X size={17} /></span>
              <span>{isTwoPlayer ? playerNames.x : "YOU"}</span>
            </div>
            <strong>{score.x.toString().padStart(2, "0")}</strong>
            <small>PLAYER X</small>
          </div>

          <div className="game-score-card score-draw">
            <div className="score-card-label">
              <span className="score-mark score-mark-draw">=</span>
              <span>DRAWS</span>
            </div>
            <strong>{score.draws.toString().padStart(2, "0")}</strong>
            <small>EVEN MATCHES</small>
          </div>

          <div className="game-score-card score-ai">
            <div className="score-card-label">
              <span className="score-mark score-mark-o"><Circle size={16} /></span>
              <span>{isTwoPlayer ? playerNames.o : "COMPUTER"}</span>
            </div>
            <strong>{score.o.toString().padStart(2, "0")}</strong>
            <small>PLAYER O</small>
          </div>
        </div>

        <div className="game-board-area">
          <div className="game-board-heading">
            <span>THE CLASSIC GRID</span>
            <span>03 × 03</span>
          </div>

          <div className="game-board" role="group" aria-label="Tic-tac-toe board">
            {board.map((cell, index) => {
              const isWinningCell = winningLine?.includes(index) ?? false;

              return (
                <button
                  type="button"
                  key={index}
                  className={[
                    "game-cell",
                    cell === "X" ? "game-cell-x" : "",
                    cell === "O" ? "game-cell-o" : "",
                    isWinningCell ? "game-cell-winner" : "",
                  ].filter(Boolean).join(" ")}
                  onClick={() => handleMove(index)}
                  disabled={result !== null || cell !== null}
                  aria-label={
                    cell
                      ? `Cell ${index + 1}: ${cell}`
                      : `Cell ${index + 1}: empty`
                  }
                >
                  {cell === "X" && <X size={53} strokeWidth={2.1} />}
                  {cell === "O" && <Circle size={48} strokeWidth={2.1} />}
                  {cell === null && <span className="game-cell-placeholder" />}
                </button>
              );
            })}
          </div>

          <div
            className={`game-status ${result !== null ? "game-status-finished" : ""}`}
            role="status"
            aria-live="polite"
          >
            {result === "X" && <Trophy size={17} />}
            {result === "O" && (
              isTwoPlayer ? <Trophy size={17} /> : <Bot size={17} />
            )}
            {result === "draw" && <Circle size={15} />}
            {result === null && <span className="status-pulse" />}
            <span>{status}</span>
          </div>
        </div>

        <div className="game-actions">
          <button className="game-primary-action" type="button" onClick={restartGame}>
            <RotateCcw size={17} />
            {result === null ? "Restart round" : "Play again"}
          </button>

          <button className="game-secondary-action" type="button" onClick={resetSession}>
            Reset scoreboard
          </button>
        </div>

        <div className="game-bottom-note">
          {isTwoPlayer ? (
            <>
              <span><X size={13} /> {playerNames.x.toUpperCase()} STARTS</span>
              <span><Circle size={13} /> {playerNames.o.toUpperCase()} FOLLOWS</span>
              <span><Users size={13} /> PASS THE DEVICE</span>
            </>
          ) : (
            <>
              <span><X size={13} /> YOU PLAY AS X</span>
              <span><Bot size={13} /> COMPUTER PLAYS O</span>
              <span><Trophy size={13} /> HIGH AI USES MINIMAX</span>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

