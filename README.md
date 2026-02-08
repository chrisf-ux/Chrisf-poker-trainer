# Poker Trainer

Interactive Texas Hold'em training app with GTO (Game Theory Optimal) feedback.

## Quick Start

```bash
npm start
```

No dependencies required — runs on Node.js (v18+) with zero npm packages.

## How It Works

1. A random poker hand scenario is dealt (your cards, board, position, stack sizes, villain action)
2. You decide what to do: **fold**, **call**, **raise**, **check**, or **all-in**
3. Optionally explain your reasoning (e.g., `raise — strong hand in position`)
4. The app tells you the GTO-optimal play and explains why
5. Your reasoning is critiqued with specific feedback on what to improve

## Features

- **Preflop training** with position-based opening ranges (UTG through BB)
- **Postflop training** on flop, turn, and river with pot odds calculations
- **GTO strategy engine** covering open raises, 3-bets, facing bets, semi-bluffs, and more
- **Draw analysis** — flush draws, straight draws, gutshots, overcards
- **Hand evaluation** — full 5-card hand ranking from high card to royal flush
- **Session stats** — tracks accuracy, streaks, and gives end-of-session feedback

## Input Format

Type your action followed by your reasoning, separated by ` — `, ` - `, or `because`:

```
raise — I have a premium hand and want to build the pot
fold because I'm out of position with a weak hand
call - good pot odds with my flush draw
```

Or just type the action: `fold`, `call`, `raise`, `check`, `all-in`

Shortcuts: `f`, `c`, `r`, `x`, `ai`

## Running Tests

```bash
npm test
```

## Architecture

```
src/
├── index.js          # Interactive CLI and game loop
├── cards.js          # Card/deck utilities
├── evaluator.js      # Hand evaluation and draw analysis
├── scenarios.js      # Random scenario generation
├── gto.js            # GTO strategy engine and critique system
├── cards.test.js     # Card utility tests
├── evaluator.test.js # Hand evaluator tests
└── gto.test.js       # GTO engine tests
```
