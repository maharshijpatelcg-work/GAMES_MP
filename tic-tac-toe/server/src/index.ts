import { createGameServer } from "./game-server";

const port = Number(process.env.PORT ?? 4001);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

const allowedOrigins = (
  process.env.CLIENT_ORIGIN ?? "http://localhost:3000,http://localhost:3001,http://localhost:3010,http://127.0.0.1:3000,http://127.0.0.1:3001,http://127.0.0.1:3010"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const { httpServer } = createGameServer({
  allowedOrigins,
});

httpServer.listen(port, () => {
  console.info(`Tic-Tac-Toe game server listening on port ${port}`);
  console.info(`Health check: http://localhost:${port}/health`);
  console.info(`Allowed frontend origins: ${allowedOrigins.join(", ")}`);
});

