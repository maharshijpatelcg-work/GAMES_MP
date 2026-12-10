"use client";

import Link from "next/link";
import { TicTacToeGame } from "@/components/game/tic-tac-toe-game";


import { useState } from "react";
import {
  ArrowUpRight,
  Bot,
  Circle,
  Cpu,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";

type GameMode = "two-player" | "computer" | null;
type Difficulty = "low" | "medium" | "high";

const difficulties: {
  id: Difficulty;
  label: string;
  subtitle: string;
  description: string;
}[] = [
  {
    id: "low",
    label: "Low",
    subtitle: "Relaxed",
    description: "A friendly opponent with simple moves.",
  },
  {
    id: "medium",
    label: "Medium",
    subtitle: "Balanced",
    description: "An opponent that looks for wins and blocks.",
  },
  {
    id: "high",
    label: "High",
    subtitle: "Expert",
    description: "A strategic opponent powered by Minimax.",
  },
];

const board = ["x", "o", "", "", "x", "o", "o", "", "x"];

export function GameLobby() {
  const [mode, setMode] = useState<GameMode>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [showGuide, setShowGuide] = useState(false);
  const [activeGameMode, setActiveGameMode] = useState<"two-player" | "computer" | null>(null);
  const [playerXName, setPlayerXName] = useState("");
  const [playerOName, setPlayerOName] = useState("");

  if (activeGameMode !== null) {
    return (
      <TicTacToeGame
        mode={activeGameMode}
        playerNames={{ x: playerXName.trim(), o: playerOName.trim() }}
        difficulty={difficulty}
        onExit={() => setActiveGameMode(null)}
      />
    );
  }

  return (
    <main className="site-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Tic-Tac-Toe home">
          <span className="brand-mark">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="brand-word">TIC-TAC-TOE</span>
        </Link>

        <div className="topbar-center">
          <span className="live-pulse" />
          STRATEGY ARENA
          <span className="topbar-separator">/</span>
          <span className="topbar-version">EDITION 01</span>
        </div>

        <button
          className="guide-button"
          type="button"
          onClick={() => setShowGuide(true)}
        >
          <Sparkles size={15} />
          <span>How to play</span>
        </button>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            THE CLASSIC, REIMAGINED
          </div>

          <h1>
            Think.
            <br />
            Place.
            <br />
            <span>Conquer.</span>
          </h1>

          <p className="hero-description">
            Three in a row is just the beginning.
            Play with a friend on one device or
            challenge an intelligent computer opponent.
          </p>

          <a className="hero-cta" href="#game-modes">
            Explore game modes
            <ArrowUpRight size={17} />
          </a>

          <div className="hero-stats">
            <div className="hero-stat">
              <span className="stat-icon"><Users size={15} /></span>
              <div>
                <strong>02</strong>
                <span>PLAYERS</span>
              </div>
            </div>

            <div className="stat-divider" />

            <div className="hero-stat">
              <span className="stat-icon"><Cpu size={15} /></span>
              <div>
                <strong>03</strong>
                <span>AI LEVELS</span>
              </div>
            </div>

            <div className="stat-divider" />

            <div className="hero-stat">
              <span className="stat-icon"><Trophy size={15} /></span>
              <div>
                <strong>∞</strong>
                <span>REMATCHES</span>
              </div>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />

          <div className="floating-label label-top">
            <span className="label-indicator" />
            GAME PREVIEW
          </div>

          <div className="board-card">
            <div className="board-card-top">
              <div>
                <span className="board-overline">CURRENT ARENA</span>
                <strong>Classic Grid</strong>
              </div>

              <span className="board-round">ROUND 01</span>
            </div>

            <div className="board-frame">
              <div
                className="tic-board"
                role="img"
                aria-label="Decorative tic-tac-toe board with X and O marks"
              >
                {board.map((cell, index) => (
                  <div
                    className={`board-cell ${cell ? `cell-${cell}` : ""}`}
                    key={index}
                  >
                    {cell === "x" && <X size={43} strokeWidth={2.3} />}
                    {cell === "o" && <Circle size={39} strokeWidth={2.3} />}
                    {!cell && <span className="empty-cell-dot" />}
                  </div>
                ))}
              </div>
            </div>

            <div className="board-card-bottom">
              <div className="board-player">
                <span className="player-symbol player-x"><X size={15} /></span>
                <span>PLAYER X</span>
              </div>

              <span className="board-vs">VS</span>

              <div className="board-player">
                <span className="player-symbol player-o"><Circle size={13} /></span>
                <span>PLAYER O</span>
              </div>
            </div>
          </div>

          <div className="floating-label label-bottom">
            <ShieldCheck size={14} />
            STRATEGY STARTS HERE
          </div>

          <div className="floating-orb orb-one" />
          <div className="floating-orb orb-two" />
        </div>
      </section>

      <section className="modes-section" id="game-modes">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              <span className="eyebrow-line" />
              CHOOSE YOUR EXPERIENCE
            </div>
            <h2>
              One game. <span>Two ways to play.</span>
            </h2>
          </div>
          <span className="section-count">01 — 02</span>
        </div>

        <div className="mode-grid">
          <button
            type="button"
            className={`mode-card ${mode === "two-player" ? "mode-selected" : ""}`}
            onClick={() => setMode(mode === "two-player" ? null : "two-player")}
            aria-pressed={mode === "two-player"}
          >
            <div className="mode-card-top">
              <span className="mode-icon">
                <Users size={22} />
              </span>
              <span className="mode-number">01 / LOCAL MULTIPLAYER</span>
            </div>

            <div className="mode-card-content">
              <span className="mode-tag"><span /> PLAY TOGETHER</span>
              <h3>2 Players</h3>
              <p>
                Play with a friend on the same device.
                Take turns placing X and O to get
                three marks in a row.
              </p>
            </div>

            <div className="mode-card-bottom">
              <span>START LOCAL MATCH</span>
              <span className="mode-arrow"><ArrowUpRight size={19} /></span>
            </div>
          </button>

          <button
            type="button"
            className={`mode-card computer-card ${mode === "computer" ? "mode-selected" : ""}`}
            onClick={() => setMode(mode === "computer" ? null : "computer")}
            aria-pressed={mode === "computer"}
          >
            <div className="mode-card-top">
              <span className="mode-icon computer-icon">
                <Bot size={23} />
              </span>
              <span className="mode-number">02 / SINGLE PLAYER</span>
            </div>

            <div className="mode-card-content">
              <span className="mode-tag"><span /> TEST YOUR STRATEGY</span>
              <h3>Play vs Computer</h3>
              <p>
                Face an intelligent opponent.
                Choose your difficulty, sharpen
                your moves and aim for victory.
              </p>
            </div>

            <div className="mode-card-bottom">
              <span>CHOOSE YOUR OPPONENT</span>
              <span className="mode-arrow"><ArrowUpRight size={19} /></span>
            </div>
          </button>
        </div>

                {mode === "two-player" && (
          <form
            className="selection-panel name-setup-panel"
            key="two-player"
            onSubmit={(event) => {
              event.preventDefault();

              if (!playerXName.trim() || !playerOName.trim()) {
                return;
              }

              setActiveGameMode("two-player");
            }}
          >
            <div className="panel-heading">
              <div>
                <span className="panel-kicker">LOCAL MULTIPLAYER</span>
                <h3>Who is playing today?</h3>
                <p>Enter both player names before starting the match.</p>
              </div>

              <span className="ai-status">
                <Users size={15} />
                SAME DEVICE
              </span>
            </div>

            <div className="player-name-grid">
              <div className="player-name-field">
                <label htmlFor="player-x-name">
                  <span className="name-mark name-mark-x">X</span>
                  Player X
                </label>

                <input
                  id="player-x-name"
                  type="text"
                  value={playerXName}
                  onChange={(event) => setPlayerXName(event.target.value)}
                  placeholder="Enter Player X name"
                  maxLength={20}
                  autoComplete="off"
                  required
                />
              </div>

              <div className="player-name-field">
                <label htmlFor="player-o-name">
                  <span className="name-mark name-mark-o">O</span>
                  Player O
                </label>

                <input
                  id="player-o-name"
                  type="text"
                  value={playerOName}
                  onChange={(event) => setPlayerOName(event.target.value)}
                  placeholder="Enter Player O name"
                  maxLength={20}
                  autoComplete="off"
                  required
                />
              </div>
            </div>

            <div className="panel-footnote">
              <ShieldCheck size={15} />
              Player X starts first. Player O plays after X.
            </div>

            <button
              type="submit"
              className="start-game-button"
              disabled={!playerXName.trim() || !playerOName.trim()}
            >
              Start match
              <span><ArrowUpRight size={17} /></span>
            </button>
          </form>
        )}

        {mode === "computer" && (
          <div className="selection-panel" key="computer">
            <div className="panel-heading">
              <div>
                <span className="panel-kicker">COMPUTER OPPONENT</span>
                <h3>Choose your challenge.</h3>
                <p>Three levels. One goal: win the game.</p>
              </div>
              <span className="ai-status">
                <Cpu size={15} />
                AI CONFIGURATION
              </span>
            </div>

            <div className="difficulty-grid">
              {difficulties.map((item, index) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setDifficulty(item.id)}
                  className={`difficulty-option ${difficulty === item.id ? "difficulty-active" : ""}`}
                  aria-pressed={difficulty === item.id}
                >
                  <span className="difficulty-number">0{index + 1}</span>
                  <strong>{item.label}</strong>
                  <span className="difficulty-subtitle">{item.subtitle}</span>
                  <small>{item.description}</small>
                  {difficulty === item.id && (
                    <span className="difficulty-check">SELECTED</span>
                  )}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="start-game-button"
              onClick={() => setActiveGameMode("computer")}
            >
              Start AI match
              <span><ArrowUpRight size={17} /></span>
            </button>

            <div className="panel-footnote">
              <Zap size={15} />
              {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} difficulty
              selected. Your computer opponent is ready.
            </div>
          </div>
        )}
      </section>

      <footer className="site-footer">
        <Link className="footer-brand" href="/">TIC-TAC-TOE</Link>
        <span>DESIGNED FOR THE LOVE OF THE GAME.</span>
        <span className="footer-right">THINK BEFORE YOU MOVE <X size={12} /></span>
      </footer>

      {showGuide && (
        <div className="guide-overlay">
          <section
            className="guide-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="guide-title"
          >
            <button
              className="guide-close"
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close instructions"
            >
              <X size={18} />
            </button>

            <span className="panel-kicker">THE RULES</span>
            <h2 id="guide-title">Simple to learn. Hard to master.</h2>
            <p>
              Take turns placing X and O on a 3 × 3 board.
              The first player to align three marks horizontally,
              vertically or diagonally wins.
            </p>

            <div className="guide-rules">
              <div><span className="guide-rule-icon"><X size={19} /></span> Player X starts first.</div>
              <div><span className="guide-rule-icon"><Circle size={16} /></span> Player O takes the next turn.</div>
              <div><span className="guide-rule-icon"><Trophy size={17} /></span> Align three marks to win.</div>
            </div>

            <button
              className="guide-done"
              type="button"
              onClick={() => setShowGuide(false)}
            >
              Got it
              <ArrowUpRight size={16} />
            </button>
          </section>
        </div>
      )}

      <div className="ambient-glow ambient-glow-one" />
      <div className="ambient-glow ambient-glow-two" />
    </main>
  );
}








