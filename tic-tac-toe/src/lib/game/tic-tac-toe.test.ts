import assert from "node:assert/strict";
import { test } from "node:test";

import {
  getAvailableMoves,
  getComputerMove,
  getGameResult,
  getNextPlayer,
  getWinningLine,
  type Cell,
} from "./tic-tac-toe";

test("initial board has nine available moves", () => {
  const board: Cell[] = Array(9).fill(null);

  assert.equal(getAvailableMoves(board).length, 9);
  assert.equal(getGameResult(board), null);
});

test("detects horizontal X winner", () => {
  const board: Cell[] = [
    "X", "X", "X",
    "O", null, "O",
    null, null, null,
  ];

  assert.equal(getGameResult(board), "X");
  assert.deepEqual(getWinningLine(board), [0, 1, 2]);
});

test("detects vertical O winner", () => {
  const board: Cell[] = [
    "X", "O", "X",
    "X", "O", null,
    null, "O", null,
  ];

  assert.equal(getGameResult(board), "O");
  assert.deepEqual(getWinningLine(board), [1, 4, 7]);
});

test("detects diagonal winner", () => {
  const board: Cell[] = [
    "X", "O", "O",
    null, "X", null,
    "O", null, "X",
  ];

  assert.equal(getGameResult(board), "X");
  assert.deepEqual(getWinningLine(board), [0, 4, 8]);
});

test("detects a draw correctly", () => {
  const board: Cell[] = [
    "X", "O", "X",
    "X", "O", "O",
    "O", "X", "X",
  ];

  assert.equal(getGameResult(board), "draw");
  assert.equal(getWinningLine(board), null);
});

test("LOW AI always chooses an empty cell", () => {
  const board: Cell[] = [
    "X", null, null,
    null, "O", null,
    null, null, null,
  ];

  const original = [...board];
  const move = getComputerMove(board, "low");

  assert.notEqual(move, null);
  assert.equal(board[move!], null);
  assert.deepEqual(board, original);
});

test("MEDIUM AI takes an immediate winning move", () => {
  const board: Cell[] = [
    "O", "O", null,
    "X", "X", null,
    null, null, null,
  ];

  assert.equal(getComputerMove(board, "medium"), 2);
});

test("MEDIUM AI blocks an immediate human win", () => {
  const board: Cell[] = [
    "X", "X", null,
    "O", null, null,
    null, null, null,
  ];

  assert.equal(getComputerMove(board, "medium"), 2);
});

test("HIGH AI takes an immediate winning move", () => {
  const board: Cell[] = [
    "O", "O", null,
    "X", "X", null,
    null, null, null,
  ];

  assert.equal(getComputerMove(board, "high"), 2);
});

test("HIGH AI blocks an immediate human win", () => {
  const board: Cell[] = [
    "X", "X", null,
    "O", null, null,
    null, null, null,
  ];

  assert.equal(getComputerMove(board, "high"), 2);
});

test("AI returns null when the game is already finished", () => {
  const board: Cell[] = [
    "X", "X", "X",
    "O", "O", null,
    null, null, null,
  ];

  assert.equal(getComputerMove(board, "low"), null);
  assert.equal(getComputerMove(board, "medium"), null);
  assert.equal(getComputerMove(board, "high"), null);
});

test("HIGH AI cannot be forced to lose from an empty board", () => {
  function humanCanForceWin(board: Cell[]): boolean {
    const result = getGameResult(board);

    if (result === "X") return true;
    if (result !== null) return false;

    for (const humanMove of getAvailableMoves(board)) {
      const nextBoard = [...board];
      nextBoard[humanMove] = "X";

      if (getGameResult(nextBoard) === "X") {
        return true;
      }

      if (getGameResult(nextBoard) !== null) {
        continue;
      }

      const computerMove = getComputerMove(nextBoard, "high");

      if (computerMove === null) continue;

      nextBoard[computerMove] = "O";

      if (humanCanForceWin(nextBoard)) {
        return true;
      }
    }

    return false;
  }

  assert.equal(humanCanForceWin(Array(9).fill(null)), false);
});

test("local two-player mode switches from X to O", () => {
  assert.equal(getNextPlayer("X"), "O");
});

test("local two-player mode switches from O back to X", () => {
  assert.equal(getNextPlayer("O"), "X");
});
