"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  Check,
  Circle,
  Copy,
  DoorOpen,
  Globe2,
  LoaderCircle,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
  Wifi,
  Trophy,
  WifiOff,
  X,
} from "lucide-react";

import type {
  ClientToServerEvents,
  GameErrorPayload,
  GameStartedPayload,
  GameStatePayload,
  ServerToClientEvents,
} from "@/lib/game/multiplayer-protocol";

import type { Cell, GameOutcome, PlayerMark } from "@/lib/game/tic-tac-toe";

type TicTacToeSocket = Socket<
  ServerToClientEvents,
  ClientToServerEvents
>;

type OnlinePhase =
  | "connecting"
  | "offline"
  | "idle"
  | "searching"
  | "waiting"
  | "playing"
  | "finished"
  | "opponent-left";

export function OnlineMultiplayer() {
  const socketRef = useRef<TicTacToeSocket | null>(null);
  const hasConnectedRef = useRef(false);

  const [connected, setConnected] = useState(false);
  const [phase, setPhase] = useState<OnlinePhase>("connecting");

  const [roomCode, setRoomCode] = useState("");
  const [roomInput, setRoomInput] = useState("");

  const [game, setGame] = useState<GameStartedPayload | null>(null);
  const [board, setBoard] = useState<Cell[]>(() => Array(9).fill(null));
  const [mark, setMark] = useState<PlayerMark | null>(null);
  const [currentTurn, setCurrentTurn] = useState<PlayerMark>("X");
  const [outcome, setOutcome] = useState<GameOutcome>(null);
  const [winningLine, setWinningLine] = useState<number[]>([]);

  const [notice, setNotice] = useState(
    "Connecting to the Tic-Tac-Toe game server...",
  );

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const serverUrl =
      process.env.NEXT_PUBLIC_GAME_SERVER_URL?.trim() ||
      "http://localhost:4001";

    const socket: TicTacToeSocket = io(serverUrl, {
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 5,
      timeout: 10000,
    });

    socketRef.current = socket;

    function handleConnect() {
      const isReconnect = hasConnectedRef.current;
      hasConnectedRef.current = true;

      setConnected(true);

      if (isReconnect) {
        setPhase("idle");
        setGame(null);
        setRoomCode("");
        setMark(null);
        setBoard(Array(9).fill(null));
        setOutcome(null);
        setWinningLine([]);
        setNotice(
          "Connection restored. Your previous room ended. Start a new match.",
        );
      } else {
        setPhase("idle");
        setNotice("Connected. Choose how you want to play.");
      }
    }

    function handleDisconnect() {
      setConnected(false);

      setPhase((current) =>
        current === "playing" ||
        current === "finished" ||
        current === "waiting" ||
        current === "searching"
          ? "offline"
          : current,
      );

      setNotice("Connection lost. Trying to reconnect...");
    }

    function handleConnectError() {
      setConnected(false);
      setPhase("offline");
      setNotice(
        "Game server unavailable. Start the Node.js server on port 4001.",
      );
    }

    function handlePrivateCreated(payload: {
      roomCode: string;
      mark: "X";
    }) {
      setRoomCode(payload.roomCode);
      setMark(payload.mark);
      setPhase("waiting");
      setNotice("Private room created. Waiting for your friend to join.");
    }

    function handleSearching(payload: { message: string }) {
      setPhase("searching");
      setNotice(payload.message);
    }

    function handleCancelled(payload: { wasSearching: boolean }) {
      if (payload.wasSearching) {
        setPhase("idle");
        setNotice("Matchmaking search cancelled.");
      }
    }

    function handleStarted(payload: GameStartedPayload) {
      setGame(payload);
      setRoomCode(payload.roomCode);
      setMark(payload.mark);
      setBoard(payload.board);
      setCurrentTurn(payload.currentTurn);
      setOutcome(null);
      setWinningLine([]);
      setPhase("playing");
      setNotice(
        `Match found! You are Player ${payload.mark}.`,
      );
    }

    function handleGameState(payload: GameStatePayload) {
      setRoomCode(payload.roomCode);
      setBoard(payload.board);
      setCurrentTurn(payload.currentTurn);
      setOutcome(payload.outcome);
      setWinningLine(payload.winningLine ?? []);
      setPhase(payload.status === "finished" ? "finished" : "playing");
    }

    function handleGameError(payload: GameErrorPayload) {
      setNotice(payload.message);
    }

    function handleOpponentLeft(payload: { message: string }) {
      setPhase("opponent-left");
      setNotice(payload.message);
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);

    socket.on("private:created", handlePrivateCreated);
    socket.on("matchmaking:searching", handleSearching);
    socket.on("matchmaking:cancelled", handleCancelled);

    socket.on("game:started", handleStarted);
    socket.on("game:state", handleGameState);
    socket.on("game:error", handleGameError);
    socket.on("game:opponent-left", handleOpponentLeft);

    socket.connect();

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  function createRoom() {
    if (!socketRef.current?.connected || phase !== "idle") return;

    setNotice("Creating your private room...");
    socketRef.current.emit("private:create");
  }

  function joinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!socketRef.current?.connected || phase !== "idle") return;

    const code = roomInput.trim().toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setNotice("Enter a valid six-character room code.");
      return;
    }

    setNotice(`Joining room ${code}...`);

    socketRef.current.emit("private:join", {
      roomCode: code,
    });
  }

  function startQuickMatch() {
    if (!socketRef.current?.connected || phase !== "idle") return;

    setNotice("Looking for another player...");
    socketRef.current.emit("matchmaking:join");
  }

  function cancelSearch() {
    socketRef.current?.emit("matchmaking:cancel");
  }

  function leaveSession() {
    socketRef.current?.emit("game:leave");

    setGame(null);
    setRoomCode("");
    setRoomInput("");
    setMark(null);
    setBoard(Array(9).fill(null));
    setCurrentTurn("X");
    setOutcome(null);
    setWinningLine([]);
    setCopied(false);
    setPhase(connected ? "idle" : "offline");
    setNotice(
      connected
        ? "You left the session. Choose another game mode."
        : "Not connected to the game server.",
    );
  }

  function makeMove(index: number) {
    if (!socketRef.current?.connected) return;
    if (phase !== "playing" || outcome !== null) return;
    if (mark === null || currentTurn !== mark) return;
    if (board[index] !== null) return;

    socketRef.current.emit("game:move", { index });
  }

  function restartMatch() {
    if (!socketRef.current?.connected || phase !== "finished") return;

    socketRef.current.emit("game:restart");
    setNotice("Starting a new round...");
  }

  async function copyRoomCode() {
    if (!roomCode) return;

    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setNotice("Room code copied. Share it with your friend.");

      window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setNotice(`Share this room code with your friend: ${roomCode}`);
    }
  }

  const canMove =
    connected &&
    phase === "playing" &&
    outcome === null &&
    mark !== null &&
    currentTurn === mark;

  const resultMessage =
    outcome === "draw"
      ? "It's a draw. Well played!"
      : outcome === null
        ? currentTurn === mark
          ? "Your turn. Make your move."
          : "Opponent's turn. Waiting for their move."
        : outcome === mark
          ? "Victory! You won the match."
          : "Your opponent won this round.";

  return (
    <section className="selection-panel online-panel">
      <div className="online-panel-heading">
        <div>
          <span className="panel-kicker">ONLINE MULTIPLAYER</span>
          <h3>Find your next opponent.</h3>
          <p>Create a private room or challenge someone online.</p>
        </div>

        <span
          className={`online-connection-pill ${
            connected ? "online-connected" : "online-disconnected"
          }`}
        >
          {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
          {connected ? "SERVER ONLINE" : phase === "connecting" ? "CONNECTING" : "SERVER OFFLINE"}
        </span>
      </div>

      <div className="online-notice" role="status" aria-live="polite">
        {phase === "connecting" || phase === "searching" ? (
          <LoaderCircle size={16} className="online-loader" />
        ) : phase === "offline" ? (
          <WifiOff size={16} />
        ) : (
          <ShieldCheck size={16} />
        )}
        <span>{notice}</span>
      </div>

      {phase === "waiting" && roomCode && (
        <div className="online-waiting-card">
          <span className="online-card-kicker">PRIVATE ROOM CREATED</span>
          <h4>Waiting for your opponent</h4>
          <p>Share this six-character code with your friend.</p>

          <div className="online-room-code">
            <strong>{roomCode}</strong>
            <button type="button" onClick={copyRoomCode}>
              {copied ? <Check size={17} /> : <Copy size={17} />}
              {copied ? "COPIED" : "COPY CODE"}
            </button>
          </div>

          <div className="online-waiting-indicator">
            <span />
            ROOM OPEN · PLAYER X
          </div>

          <button
            className="online-secondary-button"
            type="button"
            onClick={leaveSession}
          >
            <ArrowLeft size={15} />
            Cancel room
          </button>
        </div>
      )}

      {(phase === "playing" || phase === "finished") && game && (
        <div className="online-active-game">
          <div className="online-match-header">
            <div>
              <span className="online-card-kicker">
                {game.mode === "random" ? "QUICK MATCH" : "PRIVATE MATCH"}
              </span>
              <strong>ROOM {roomCode}</strong>
            </div>

            <span className="online-your-mark">
              YOU PLAY AS <b>{mark}</b>
            </span>
          </div>

          <div className="online-player-strip">
            <div className={mark === "X" ? "online-player active" : "online-player"}>
              <span className="online-player-symbol"><X size={18} /></span>
              <span>
                <strong>{mark === "X" ? "YOU" : "OPPONENT"}</strong>
                <small>PLAYER X</small>
              </span>
            </div>

            <span className="online-versus">VS</span>

            <div className={mark === "O" ? "online-player active" : "online-player"}>
              <span className="online-player-symbol"><Circle size={17} /></span>
              <span>
                <strong>{mark === "O" ? "YOU" : "OPPONENT"}</strong>
                <small>PLAYER O</small>
              </span>
            </div>
          </div>

          <div className="game-board-area online-board-area">
            <div className="game-board-heading">
              <span>LIVE MULTIPLAYER GRID</span>
              <span>03 × 03</span>
            </div>

            <div className="game-board online-board" role="group" aria-label="Online Tic-tac-toe board">
              {board.map((cell, index) => {
                const isWinningCell = winningLine.includes(index);

                return (
                  <button
                    key={index}
                    type="button"
                    className={[
                      "game-cell",
                      "online-cell",
                      cell === "X" ? "game-cell-x" : "",
                      cell === "O" ? "game-cell-o" : "",
                      isWinningCell ? "game-cell-winner" : "",
                    ].filter(Boolean).join(" ")}
                    onClick={() => makeMove(index)}
                    disabled={!canMove || cell !== null}
                    aria-label={
                      cell
                        ? `Cell ${index + 1}: ${cell}`
                        : `Cell ${index + 1}: empty`
                    }
                  >
                    {cell === "X" && <X size={50} strokeWidth={2.1} />}
                    {cell === "O" && <Circle size={46} strokeWidth={2.1} />}
                    {cell === null && <span className="game-cell-placeholder" />}
                  </button>
                );
              })}
            </div>

            <div
              className={`game-status ${
                phase === "finished" ? "game-status-finished" : ""
              }`}
              aria-live="polite"
            >
              {outcome === mark && <Trophy size={17} />}
              {outcome !== null && outcome !== mark && outcome !== "draw" && (
                <Bot size={17} />
              )}
              {outcome === null && <span className="status-pulse" />}
              {outcome === "draw" && <Circle size={15} />}
              <span>{resultMessage}</span>
            </div>
          </div>

          <div className="online-game-actions">
            {phase === "finished" && (
              <button
                type="button"
                className="game-primary-action"
                onClick={restartMatch}
              >
                <RotateCcw size={16} />
                Rematch
              </button>
            )}

            <button
              type="button"
              className="game-secondary-action"
              onClick={leaveSession}
            >
              <DoorOpen size={16} />
              Leave match
            </button>
          </div>

          <div className="online-live-note">
            <Radio size={13} />
            MOVES ARE VALIDATED AND SYNCHRONIZED BY THE GAME SERVER
          </div>
        </div>
      )}

      {phase === "opponent-left" && (
        <div className="online-waiting-card">
          <span className="online-card-kicker">MATCH INTERRUPTED</span>
          <h4>Your opponent left the game.</h4>
          <p>You can return to the online lobby and find another player.</p>

          <button
            type="button"
            className="online-primary-button"
            onClick={leaveSession}
          >
            Back to online lobby
            <ArrowUpRight size={17} />
          </button>
        </div>
      )}

      {phase === "searching" && (
        <div className="online-search-card">
          <span className="online-search-animation">
            <Search size={24} />
          </span>
          <strong>Finding an opponent</strong>
          <p>We are looking for another available player.</p>
          <button
            type="button"
            className="online-secondary-button"
            onClick={cancelSearch}
          >
            Cancel search
          </button>
        </div>
      )}

      {phase !== "waiting" &&
        phase !== "searching" &&
        phase !== "playing" &&
        phase !== "finished" &&
        phase !== "opponent-left" && (
          <div className="online-controls">
            <div className="online-action-grid">
              <div className="online-action-card">
                <span className="online-action-icon">
                  <Users size={20} />
                </span>
                <span className="online-card-kicker">INVITE A FRIEND</span>
                <h4>Create private room</h4>
                <p>Generate a room code and share it with a friend.</p>

                <button
                  type="button"
                  className="online-primary-button"
                  onClick={createRoom}
                  disabled={!connected || phase !== "idle"}
                >
                  Create room
                  <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="online-action-card">
                <span className="online-action-icon">
                  <Globe2 size={20} />
                </span>
                <span className="online-card-kicker">PLAY WITH ANYONE</span>
                <h4>Random opponent</h4>
                <p>Get paired with another available player automatically.</p>

                <button
                  type="button"
                  className="online-primary-button"
                  onClick={startQuickMatch}
                  disabled={!connected || phase !== "idle"}
                >
                  <Search size={16} />
                  Quick match
                </button>
              </div>
            </div>

            <form className="online-join-form" onSubmit={joinRoom}>
              <div className="online-join-heading">
                <span className="online-action-icon">
                  <DoorOpen size={19} />
                </span>

                <div>
                  <h4>Join with room code</h4>
                  <p>Enter the code shared by your friend.</p>
                </div>
              </div>

              <div className="online-join-input-row">
                <input
                  aria-label="Room code"
                  value={roomInput}
                  onChange={(event) =>
                    setRoomInput(
                      event.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, 6),
                    )
                  }
                  placeholder="ENTER CODE"
                  maxLength={6}
                  autoComplete="off"
                  disabled={!connected || phase !== "idle"}
                />

                <button
                  type="submit"
                  className="online-primary-button"
                  disabled={!connected || phase !== "idle" || roomInput.trim().length !== 6}
                >
                  Join room
                  <ArrowUpRight size={16} />
                </button>
              </div>
            </form>
          </div>
        )}

      <div className="online-panel-footer">
        <span><ShieldCheck size={13} /> SERVER-VALIDATED MOVES</span>
        <span><Globe2 size={13} /> REAL-TIME MULTIPLAYER</span>
        <span><Users size={13} /> TWO PLAYERS PER ROOM</span>
      </div>
    </section>
  );
}







