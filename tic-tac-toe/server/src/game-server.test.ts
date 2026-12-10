import assert from "node:assert/strict";
import { test } from "node:test";

import { io as createClient } from "socket.io-client";

import type {
  GameErrorPayload,
  GameStartedPayload,
  GameStatePayload,
} from "../../src/lib/game/multiplayer-protocol";

import { createGameServer } from "./game-server";

type TestSocket = ReturnType<typeof createClient>;
type TestServer = ReturnType<typeof createGameServer>;

async function startTestServer(): Promise<{
  app: TestServer;
  url: string;
}> {
  const app = createGameServer({
    allowedOrigins: ["http://localhost:3000"],
  });

  await new Promise<void>((resolve, reject) => {
    app.httpServer.once("error", reject);

    app.httpServer.listen(0, "127.0.0.1", () => {
      resolve();
    });
  });

  const address = app.httpServer.address();

  if (!address || typeof address === "string") {
    await new Promise<void>((resolve) => app.io.close(() => resolve()));
    throw new Error("Could not determine the test server address.");
  }

  return {
    app,
    url: `http://127.0.0.1:${address.port}`,
  };
}

async function connectClient(url: string): Promise<TestSocket> {
  const socket = createClient(url, {
    transports: ["websocket"],
    reconnection: false,
    timeout: 5000,
  });

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.disconnect();
      reject(new Error("Socket client connection timed out."));
    }, 5000);

    socket.once("connect", () => {
      clearTimeout(timer);
      resolve();
    });

    socket.once("connect_error", (error) => {
      clearTimeout(timer);
      socket.disconnect();
      reject(error);
    });
  });

  return socket;
}

function waitForEvent<T>(
  socket: TestSocket,
  event: string,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timed out waiting for socket event: ${event}`));
    }, 5000);

    const handler = (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    };

    socket.once(event, handler);
  });
}

async function closeTestServer(
  app: TestServer,
  clients: TestSocket[],
) {
  for (const client of clients) {
    client.disconnect();
  }

  await new Promise<void>((resolve) => {
    app.io.close(() => resolve());
  });
}

test("Quick Match pairs two players and synchronizes validated moves", async () => {
  const { app, url } = await startTestServer();
  const clients: TestSocket[] = [];

  try {
    const playerX = await connectClient(url);
    const playerO = await connectClient(url);

    clients.push(playerX, playerO);

    const searchingPromise = waitForEvent<{ message: string }>(
      playerX,
      "matchmaking:searching",
    );

    playerX.emit("matchmaking:join");

    const searching = await searchingPromise;

    assert.match(searching.message, /searching/i);

    const startedXPromise = waitForEvent<GameStartedPayload>(
      playerX,
      "game:started",
    );

    const startedOPromise = waitForEvent<GameStartedPayload>(
      playerO,
      "game:started",
    );

    playerO.emit("matchmaking:join");

    const [startedX, startedO] = await Promise.all([
      startedXPromise,
      startedOPromise,
    ]);

    assert.equal(startedX.mode, "random");
    assert.equal(startedO.mode, "random");
    assert.equal(startedX.roomCode, startedO.roomCode);
    assert.equal(startedX.mark, "X");
    assert.equal(startedO.mark, "O");
    assert.equal(startedX.status, "playing");

    const firstMovePromise = waitForEvent<GameStatePayload>(
      playerX,
      "game:state",
    );

    playerX.emit("game:move", { index: 0 });

    const firstState = await firstMovePromise;

    assert.equal(firstState.board[0], "X");
    assert.equal(firstState.currentTurn, "O");

    const invalidTurnPromise = waitForEvent<GameErrorPayload>(
      playerX,
      "game:error",
    );

    playerX.emit("game:move", { index: 1 });

    const turnError = await invalidTurnPromise;

    assert.equal(turnError.code, "NOT_YOUR_TURN");

    const secondMovePromise = waitForEvent<GameStatePayload>(
      playerO,
      "game:state",
    );

    playerO.emit("game:move", { index: 4 });

    const secondState = await secondMovePromise;

    assert.equal(secondState.board[4], "O");
    assert.equal(secondState.currentTurn, "X");
  } finally {
    await closeTestServer(app, clients);
  }
});

test("Private room creation and joining start a two-player match", async () => {
  const { app, url } = await startTestServer();
  const clients: TestSocket[] = [];

  try {
    const host = await connectClient(url);
    const guest = await connectClient(url);

    clients.push(host, guest);

    const createdPromise = waitForEvent<{
      roomCode: string;
      mark: "X";
    }>(host, "private:created");

    host.emit("private:create");

    const created = await createdPromise;

    assert.match(created.roomCode, /^[A-HJ-NP-Z2-9]{6}$/);
    assert.equal(created.mark, "X");

    const hostStartedPromise = waitForEvent<GameStartedPayload>(
      host,
      "game:started",
    );

    const guestStartedPromise = waitForEvent<GameStartedPayload>(
      guest,
      "game:started",
    );

    guest.emit("private:join", {
      roomCode: created.roomCode,
    });

    const [hostStarted, guestStarted] = await Promise.all([
      hostStartedPromise,
      guestStartedPromise,
    ]);

    assert.equal(hostStarted.roomCode, created.roomCode);
    assert.equal(guestStarted.roomCode, created.roomCode);

    assert.equal(hostStarted.mode, "private");
    assert.equal(guestStarted.mode, "private");

    assert.equal(hostStarted.mark, "X");
    assert.equal(guestStarted.mark, "O");
  } finally {
    await closeTestServer(app, clients);
  }
});

test("A player can cancel an active matchmaking search", async () => {
  const { app, url } = await startTestServer();
  const clients: TestSocket[] = [];

  try {
    const player = await connectClient(url);

    clients.push(player);

    const searchingPromise = waitForEvent<{ message: string }>(
      player,
      "matchmaking:searching",
    );

    player.emit("matchmaking:join");

    await searchingPromise;

    const cancelledPromise = waitForEvent<{
      wasSearching: boolean;
    }>(player, "matchmaking:cancelled");

    player.emit("matchmaking:cancel");

    const result = await cancelledPromise;

    assert.equal(result.wasSearching, true);
  } finally {
    await closeTestServer(app, clients);
  }
});
