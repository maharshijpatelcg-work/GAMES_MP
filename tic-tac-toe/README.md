# Tic-Tac-Toe

A modern Tic-Tac-Toe game built with Next.js, React and TypeScript.

## Game Modes

### 1. Two Players
- Two players can play on the same device.
- Enter names for Player X and Player O.
- Players take turns placing X and O.
- The first player to make three marks in a row wins.

### 2. Vs Computer
- Play against an AI opponent.
- Choose Low, Medium or High difficulty.
- High difficulty uses the Minimax algorithm.

## Features

- Premium dark-themed interface.
- Custom player names.
- Live scoreboard for wins and draws.
- Winning combination highlight.
- Restart round and reset scoreboard.
- Responsive design.
- Works locally without an online game server.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Lucide React

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production version |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run test:game` | Run game logic tests |

## Project Structure

```text
tic-tac-toe/
├── src/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   └── game/
│   │       ├── game-lobby.tsx
│   │       └── tic-tac-toe-game.tsx
│   └── lib/
│       └── game/
│           ├── tic-tac-toe.ts
│           └── tic-tac-toe.test.ts
├── package.json
└── README.md
```

## Author

Maharshi Patel
