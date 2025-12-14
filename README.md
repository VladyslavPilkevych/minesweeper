# Mines (Full‑Stack Minesweeper)

A small full‑stack Minesweeper game:

- **Backend:** Deno + Hono (HTTP API, game state lives on the server)
- **Frontend:** React + Vite (UI only, all actions are sent to the backend)

## Screenshots

<div>
  <h4>Game board:</h4>
  <img src="./images/board.png" width="460" alt="Game board" />
  <h4>Game board (status lost):</h4>
  <img src="./images/board-lost.png" width="460" alt="Game lost" />
  <h4>Game board (status won):</h4>
  <img src="./images/board-won.png" width="460" alt="Game won" />
</div>

## How it works (high level)

The frontend never “calculates the game” locally. It only sends actions like:

- start a new game (with the first click coordinates)
- reveal a cell
- toggle a flag

The backend owns the game state, updates it, and returns a **public** version of the board (no hidden mines while the game is still playing).

## Project structure

- `backend/` (Deno + Hono)
- `frontend/` (React + Vite)

## Run locally

### Backend

From the backend folder:

```bash
deno task dev
```

This uses:

- `deno run --allow-net src/main.ts`
- strict TypeScript with Deno libs enabled
- `hono` imported via `deno.json` imports map

### Frontend

From the frontend folder:

```bash
npm install
npm run dev
```

If you need to change the backend URL, configure it in your frontend code (or via a Vite proxy / env var if you added one).

## Game logic (server-side)

### Core idea

- The server stores a `GameState` with the full board including mine locations.
- The client receives only a `PublicGameState` where mines are hidden during `playing`.
- Mines are placed **after the first click** so the first click (and its neighbors) are safe.

## Data types (quick overview)

- `GameStatus`: `"playing" | "lost" | "won"`
- `Cell`: internal server cell (contains `hasMine`)
- `GameState`: full internal server state
- `PublicCell`: what the client is allowed to see
- `PublicGameState`: state returned to the client

## Functions (what each one does)

### `createEmptyBoard(width, height)`

Creates a `height x width` grid of `Cell` objects with default values:

- no mines
- not revealed
- not flagged
- `adjacentMines = 0`

### `inBounds(width, height, x, y)`

Returns `true` if `(x, y)` is inside the board, otherwise `false`.

Used everywhere before reading neighbors to avoid out-of-range access.

### `getNeighbors(width, height, x, y)`

Returns all valid neighbor coordinates around `(x, y)` (up to 8 cells).

It uses `inBounds` so edges/corners work safely.

### `createGame(id, width, height, mines, firstClickX, firstClickY)`

Creates a new `GameState` and performs these steps:

1. Build an empty board via `createEmptyBoard`
2. Mark a “forbidden zone” (the first clicked cell and its 8 neighbors)
3. Build a list of all allowed positions (not in forbidden zone)
4. Shuffle positions (random mine placement)
5. Place up to `mines` mines into the board
6. Calculate `adjacentMines` for every non-mine cell using `getNeighbors`
7. Create the `GameState`
8. Immediately reveal the first clicked cell by calling `revealCell`

Key result: the first click is always safe and can open an area.

### `revealCell(game, x, y)`

Reveals a cell and updates the game:

- If the game is not `playing`, does nothing
- If the cell is already revealed or flagged, does nothing
- If the cell is a mine:
  - set revealed
  - set status to `lost`
  - reveal all mines on the board
- If the cell is not a mine:
  - performs a stack-based flood fill:
    - reveal the clicked cell
    - if it has `adjacentMines === 0`, reveal neighboring empty cells (and continue)
- After revealing, it checks victory with `checkWin`
  - if won: status becomes `won` and all mines are auto-flagged

### `toggleFlag(game, x, y)`

Toggles a flag on a cell:

- only works while `playing`
- can’t flag an already revealed cell

### `checkWin(game)`

Returns `true` if all non-mine cells are revealed.

That is the win condition.

### `toPublicGameState(game)`

Transforms internal server state into a safe client response:

- `adjacentMines` is shown only for revealed non-mine cells
- mines are hidden while status is `playing`
- after `lost` or `won`, mines can be exposed to the client
- `isExploded` is marked for the mine cell that was revealed on loss

This is what the backend should return to the frontend after every action.

## Typical request flow (frontend -> backend)

A common flow looks like this:

1. User clicks a cell on an empty UI
2. Frontend sends a request to create a game, including `(firstClickX, firstClickY)`
3. Backend runs `createGame(...)`, reveals the first cell, returns `PublicGameState`
4. Next clicks:
   - frontend sends “reveal cell”
   - backend runs `revealCell(...)`, returns `PublicGameState`
5. Right click / flag action:
   - frontend sends “toggle flag”
   - backend runs `toggleFlag(...)`, returns `PublicGameState`

The frontend simply renders the returned `PublicGameState.board`.

---

If you add or change API endpoints, keep the rule: the client sends intent, the server updates state, the server returns `PublicGameState`.
