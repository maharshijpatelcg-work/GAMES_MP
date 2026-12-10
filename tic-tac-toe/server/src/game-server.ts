import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { Server, type Socket } from "socket.io";
import { z } from "zod";

import {
  getGameResult,
  getWinningLine,
  type Cell,
  type GameOutcome,
  type PlayerMark,
} from "../../src/lib/game/tic-tac-toe";

import type {
  ClientToServerEvents,
  GameStatePayload,
  GameStartedPayload,
  InterServerEvents,
  OnlineGameStatus,
  OnlineMode,
  ServerToClientEvents,
  SocketData,
} from "../../src/lib/game/multiplayer-protocol";

type GameSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

type GameIO = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

interface OnlineRoom {
  roomCode: string;
  mode: OnlineMode;
  players: Partial<Record<PlayerMark, string>>;
  board: Cell[];
  currentTurn: PlayerMark;
  outcome: GameOutcome;
  status: OnlineGameStatus;
}

interface GameServerOptions {
  allowedOrigins?: string[];
}

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const joinRoomSchema = z.object({
  roomCode: z.string().trim().length(6).transform((value) => value.toUpperCase()),
});

const moveSchema = z.object({
  index: z.number().int().min(0).max(8),
});

export function createGameServer(options: GameServerOptions = {}) {
  const allowedOrigins = options.allowedOrigins ?? [
    "http://localhost:3000",
  ];

  const httpServer = createServer((request, response) => {
    if (request.method === "GET" && request.url === "/health") {
      response.writeHead(200, {
        "content-type": "application/json; charset=utf-8",
      });

      response.end(JSON.stringify({
        status: "ok",
        service: "gridzero-game-server",
      }));

      return;
    }

    response.writeHead(404, {
      "content-type": "application/json; charset=utf-8",
    });

    response.end(JSON.stringify({
      error: "Not found",
    }));
  });

  const io: GameIO = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
    },
  });

  const rooms = new Map<string, OnlineRoom>();
  const socketRooms = new Map<string, string>();

  const matchmakingQueue: string[] = [];
  const queuedSockets = new Set<string>();

  function sendError(
    socket: GameSocket,
    code: string,
    message: string,
  ) {
    socket.emit("game:error", { code, message });
  }

  function createRoomCode(): string {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      let code = "";

      for (let index = 0; index < 6; index += 1) {
        code += ROOM_ALPHABET[randomInt(ROOM_ALPHABET.length)];
      }

      if (!rooms.has(code)) {
        return code;
      }
    }

    throw new Error("Unable to generate a unique room code.");
  }

  function createEmptyRoom(mode: OnlineMode): OnlineRoom {
    return {
      roomCode: createRoomCode(),
      mode,
      players: {},
      board: Array<Cell>(9).fill(null),
      currentTurn: "X",
      outcome: null,
      status: "waiting",
    };
  }

  function getPlayerMark(
    room: OnlineRoom,
    socketId: string,
  ): PlayerMark | null {
    if (room.players.X === socketId) return "X";
    if (room.players.O === socketId) return "O";

    return null;
  }

  function makeStatePayload(room: OnlineRoom): GameStatePayload {
    const winningLine = getWinningLine(room.board);

    return {
      roomCode: room.roomCode,
      board: [...room.board],
      currentTurn: room.currentTurn,
      outcome: room.outcome,
      winningLine: winningLine ? [...winningLine] : null,
      status: room.status === "finished" ? "finished" : "playing",
    };
  }

  function broadcastState(room: OnlineRoom) {
    io.to(room.roomCode).emit(
      "game:state",
      makeStatePayload(room),
    );
  }

  function activateRoom(
    room: OnlineRoom,
    playerX: GameSocket,
    playerO: GameSocket,
  ) {
    room.players = {
      X: playerX.id,
      O: playerO.id,
    };

    room.board = Array<Cell>(9).fill(null);
    room.currentTurn = "X";
    room.outcome = null;
    room.status = "playing";

    rooms.set(room.roomCode, room);

    socketRooms.set(playerX.id, room.roomCode);
    socketRooms.set(playerO.id, room.roomCode);

    playerX.join(room.roomCode);
    playerO.join(room.roomCode);

    const basePayload = {
      roomCode: room.roomCode,
      mode: room.mode,
      board: [...room.board],
      currentTurn: room.currentTurn,
      status: "playing" as const,
    };

    const payloadX: GameStartedPayload = {
      ...basePayload,
      mark: "X",
      opponentMark: "O",
    };

    const payloadO: GameStartedPayload = {
      ...basePayload,
      mark: "O",
      opponentMark: "X",
    };

    playerX.emit("game:started", payloadX);
    playerO.emit("game:started", payloadO);
  }

  function removeFromQueue(socketId: string) {
    queuedSockets.delete(socketId);

    let index = matchmakingQueue.indexOf(socketId);

    while (index !== -1) {
      matchmakingQueue.splice(index, 1);
      index = matchmakingQueue.indexOf(socketId);
    }
  }

  function getWaitingOpponent(currentSocketId: string): GameSocket | undefined {
    while (matchmakingQueue.length > 0) {
      const candidateId = matchmakingQueue.shift();

      if (!candidateId) continue;

      queuedSockets.delete(candidateId);

      if (candidateId === currentSocketId) continue;
      if (socketRooms.has(candidateId)) continue;

      const candidate = io.sockets.sockets.get(candidateId);

      if (candidate) {
        return candidate;
      }
    }

    return undefined;
  }

  function closeRoomForSocket(socketId: string) {
    const roomCode = socketRooms.get(socketId);

    if (!roomCode) return;

    socketRooms.delete(socketId);

    const room = rooms.get(roomCode);

    if (!room) return;

    const opponentId =
      room.players.X === socketId
        ? room.players.O
        : room.players.X;

    if (opponentId) {
      socketRooms.delete(opponentId);

      const opponent = io.sockets.sockets.get(opponentId);

      if (opponent) {
        opponent.leave(roomCode);

        opponent.emit("game:opponent-left", {
          message: "Your opponent has left the match.",
        });
      }
    }

    const departingSocket = io.sockets.sockets.get(socketId);
    departingSocket?.leave(roomCode);

    rooms.delete(roomCode);
  }

  io.on("connection", (socket) => {
    // --------------------------------------------------------
    // CREATE PRIVATE ROOM
    // --------------------------------------------------------

    socket.on("private:create", () => {
      if (socketRooms.has(socket.id) || queuedSockets.has(socket.id)) {
        sendError(
          socket,
          "ALREADY_IN_SESSION",
          "Leave your current session before creating another room.",
        );
        return;
      }

      const room = createEmptyRoom("private");

      room.players.X = socket.id;

      rooms.set(room.roomCode, room);
      socketRooms.set(socket.id, room.roomCode);

      socket.join(room.roomCode);

      socket.emit("private:created", {
        roomCode: room.roomCode,
        mark: "X",
      });
    });

    // --------------------------------------------------------
    // JOIN PRIVATE ROOM
    // --------------------------------------------------------

    socket.on("private:join", (payload) => {
      const parsed = joinRoomSchema.safeParse(payload);

      if (!parsed.success) {
        sendError(
          socket,
          "INVALID_ROOM_CODE",
          "Enter a valid six-character room code.",
        );
        return;
      }

      if (socketRooms.has(socket.id) || queuedSockets.has(socket.id)) {
        sendError(
          socket,
          "ALREADY_IN_SESSION",
          "Leave your current session before joining another room.",
        );
        return;
      }

      const room = rooms.get(parsed.data.roomCode);

      if (!room || room.mode !== "private") {
        sendError(
          socket,
          "ROOM_NOT_FOUND",
          "This room does not exist or is no longer available.",
        );
        return;
      }

      if (room.status !== "waiting" || room.players.O) {
        sendError(
          socket,
          "ROOM_FULL",
          "This room already has two players.",
        );
        return;
      }

      const hostSocket = room.players.X
        ? io.sockets.sockets.get(room.players.X)
        : undefined;

      if (!hostSocket) {
        rooms.delete(room.roomCode);

        sendError(
          socket,
          "ROOM_NOT_FOUND",
          "The room creator has disconnected.",
        );
        return;
      }

      activateRoom(room, hostSocket, socket);
    });

    // --------------------------------------------------------
    // RANDOM QUICK MATCH
    // --------------------------------------------------------

    socket.on("matchmaking:join", () => {
      if (socketRooms.has(socket.id)) {
        sendError(
          socket,
          "ALREADY_IN_SESSION",
          "Leave your current match before searching again.",
        );
        return;
      }

      if (queuedSockets.has(socket.id)) {
        socket.emit("matchmaking:searching", {
          message: "Still searching for an opponent...",
        });
        return;
      }

      const opponent = getWaitingOpponent(socket.id);

      if (!opponent) {
        matchmakingQueue.push(socket.id);
        queuedSockets.add(socket.id);

        socket.emit("matchmaking:searching", {
          message: "Searching for an available opponent...",
        });

        return;
      }

      const room = createEmptyRoom("random");

      // First queued player gets X.
      // Newly matched player gets O.
      activateRoom(room, opponent, socket);
    });

    // --------------------------------------------------------
    // CANCEL QUICK MATCH SEARCH
    // --------------------------------------------------------

    socket.on("matchmaking:cancel", () => {
      const wasSearching = queuedSockets.has(socket.id);

      if (wasSearching) {
        removeFromQueue(socket.id);
      }

      socket.emit("matchmaking:cancelled", {
        wasSearching,
      });
    });

    // --------------------------------------------------------
    // SERVER-AUTHORITATIVE GAME MOVES
    // --------------------------------------------------------

    socket.on("game:move", (payload) => {
      const parsed = moveSchema.safeParse(payload);

      if (!parsed.success) {
        sendError(
          socket,
          "INVALID_MOVE",
          "The selected board position is invalid.",
        );
        return;
      }

      const roomCode = socketRooms.get(socket.id);
      const room = roomCode ? rooms.get(roomCode) : undefined;

      if (!room || room.status !== "playing") {
        sendError(
          socket,
          "MATCH_NOT_ACTIVE",
          "There is no active match for this player.",
        );
        return;
      }

      const mark = getPlayerMark(room, socket.id);

      if (!mark) {
        sendError(
          socket,
          "NOT_A_PLAYER",
          "You are not a participant in this match.",
        );
        return;
      }

      if (room.currentTurn !== mark) {
        sendError(
          socket,
          "NOT_YOUR_TURN",
          "Please wait for your opponent's move.",
        );
        return;
      }

      const index = parsed.data.index;

      if (room.board[index] !== null) {
        sendError(
          socket,
          "CELL_OCCUPIED",
          "This board position is already occupied.",
        );
        return;
      }

      room.board[index] = mark;
      room.outcome = getGameResult(room.board);

      if (room.outcome !== null) {
        room.status = "finished";
      } else {
        room.currentTurn = mark === "X" ? "O" : "X";
      }

      broadcastState(room);
    });

    // --------------------------------------------------------
    // RESTART MATCH
    // --------------------------------------------------------

    socket.on("game:restart", () => {
      const roomCode = socketRooms.get(socket.id);
      const room = roomCode ? rooms.get(roomCode) : undefined;

      if (!room || room.status === "waiting") {
        sendError(
          socket,
          "MATCH_NOT_ACTIVE",
          "An active match is required to restart.",
        );
        return;
      }

      if (!getPlayerMark(room, socket.id)) {
        sendError(
          socket,
          "NOT_A_PLAYER",
          "You are not a participant in this match.",
        );
        return;
      }

      room.board = Array<Cell>(9).fill(null);
      room.currentTurn = "X";
      room.outcome = null;
      room.status = "playing";

      broadcastState(room);
    });

    // --------------------------------------------------------
    // LEAVE MATCH
    // --------------------------------------------------------

    socket.on("game:leave", () => {
      removeFromQueue(socket.id);
      closeRoomForSocket(socket.id);
    });

    // --------------------------------------------------------
    // DISCONNECT CLEANUP
    // --------------------------------------------------------

    socket.on("disconnect", () => {
      removeFromQueue(socket.id);
      closeRoomForSocket(socket.id);
    });
  });

  return {
    httpServer,
    io,
  };
}
