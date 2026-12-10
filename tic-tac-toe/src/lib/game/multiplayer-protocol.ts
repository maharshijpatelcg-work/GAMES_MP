import type {
  Cell,
  GameOutcome,
  PlayerMark,
} from "./tic-tac-toe";

export type OnlineMode = "private" | "random";
export type OnlineGameStatus = "waiting" | "playing" | "finished";

export interface GameStartedPayload {
  roomCode: string;
  mode: OnlineMode;
  mark: PlayerMark;
  opponentMark: PlayerMark;
  board: Cell[];
  currentTurn: PlayerMark;
  status: "playing";
}

export interface GameStatePayload {
  roomCode: string;
  board: Cell[];
  currentTurn: PlayerMark;
  outcome: GameOutcome;
  winningLine: number[] | null;
  status: "playing" | "finished";
}

export interface GameErrorPayload {
  code: string;
  message: string;
}

export interface ClientToServerEvents {
  "private:create": () => void;
  "private:join": (payload: { roomCode: string }) => void;
  "matchmaking:join": () => void;
  "matchmaking:cancel": () => void;
  "game:move": (payload: { index: number }) => void;
  "game:restart": () => void;
  "game:leave": () => void;
}

export interface ServerToClientEvents {
  "private:created": (payload: {
    roomCode: string;
    mark: "X";
  }) => void;

  "matchmaking:searching": (payload: {
    message: string;
  }) => void;

  "matchmaking:cancelled": (payload: {
    wasSearching: boolean;
  }) => void;

  "game:started": (payload: GameStartedPayload) => void;
  "game:state": (payload: GameStatePayload) => void;

  "game:error": (payload: GameErrorPayload) => void;

  "game:opponent-left": (payload: {
    message: string;
  }) => void;
}

export type InterServerEvents = Record<string, never>;
export type SocketData = Record<string, never>;
