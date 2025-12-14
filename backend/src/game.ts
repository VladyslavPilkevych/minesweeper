export type GameStatus = "playing" | "lost" | "won";

export type Cell = {
  x: number;
  y: number;
  hasMine: boolean;
  adjacentMines: number;
  isRevealed: boolean;
  isFlagged: boolean;
};

export type GameState = {
  id: string;
  width: number;
  height: number;
  mines: number;
  board: Cell[][];
  status: GameStatus;
  createdAt: number;
};

export type PublicCell = {
  x: number;
  y: number;
  isRevealed: boolean;
  isFlagged: boolean;
  adjacentMines: number | null;
  isMine: boolean;
  isExploded: boolean;
};

export type PublicGameState = {
  id: string;
  width: number;
  height: number;
  status: GameStatus;
  board: PublicCell[][];
};

export function createEmptyBoard(width: number, height: number): Cell[][] {
  const board: Cell[][] = [];
  for (let y = 0; y < height; y++) {
    const row: Cell[] = [];
    for (let x = 0; x < width; x++) {
      row.push({
        x,
        y,
        hasMine: false,
        adjacentMines: 0,
        isRevealed: false,
        isFlagged: false,
      });
    }
    board.push(row);
  }
  return board;
}

function inBounds(
  width: number,
  height: number,
  x: number,
  y: number
): boolean {
  return x >= 0 && x < width && y >= 0 && y < height;
}

function getNeighbors(
  width: number,
  height: number,
  x: number,
  y: number
): [number, number][] {
  const coords: [number, number][] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (inBounds(width, height, nx, ny)) {
        coords.push([nx, ny]);
      }
    }
  }
  return coords;
}

export function createGame(
  id: string,
  width: number,
  height: number,
  mines: number,
  firstClickX: number,
  firstClickY: number
): GameState {
  const board = createEmptyBoard(width, height);
  const forbidden = new Set<string>();

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = firstClickX + dx;
      const ny = firstClickY + dy;
      if (inBounds(width, height, nx, ny)) {
        forbidden.add(`${nx},${ny}`);
      }
    }
  }

  const allPositions: [number, number][] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!forbidden.has(`${x},${y}`)) {
        allPositions.push([x, y]);
      }
    }
  }

  for (let i = allPositions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = allPositions[i];
    allPositions[i] = allPositions[j];
    allPositions[j] = tmp;
  }

  const minesToPlace = Math.min(mines, allPositions.length);
  for (let i = 0; i < minesToPlace; i++) {
    const [x, y] = allPositions[i];
    board[y][x].hasMine = true;
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = board[y][x];
      if (cell.hasMine) {
        cell.adjacentMines = 0;
        continue;
      }
      const neighbors = getNeighbors(width, height, x, y);
      let count = 0;
      for (const [nx, ny] of neighbors) {
        if (board[ny][nx].hasMine) count++;
      }
      cell.adjacentMines = count;
    }
  }

  const game: GameState = {
    id,
    width,
    height,
    mines: minesToPlace,
    board,
    status: "playing",
    createdAt: Date.now(),
  };

  revealCell(game, firstClickX, firstClickY);

  return game;
}

export function revealCell(game: GameState, x: number, y: number): GameState {
  if (game.status !== "playing") return game;
  const cell = game.board[y][x];
  if (cell.isRevealed || cell.isFlagged) return game;

  if (cell.hasMine) {
    cell.isRevealed = true;
    game.status = "lost";
    for (let yy = 0; yy < game.height; yy++) {
      for (let xx = 0; xx < game.width; xx++) {
        const c = game.board[yy][xx];
        if (c.hasMine) c.isRevealed = true;
      }
    }
    return game;
  }

  const stack: Cell[] = [cell];

  while (stack.length > 0) {
    const current = stack.pop() as Cell;
    if (current.isRevealed || current.isFlagged) continue;
    current.isRevealed = true;
    if (current.adjacentMines === 0) {
      const neighbors = getNeighbors(
        game.width,
        game.height,
        current.x,
        current.y
      );
      for (const [nx, ny] of neighbors) {
        const neighbor = game.board[ny][nx];
        if (!neighbor.isRevealed && !neighbor.isFlagged && !neighbor.hasMine) {
          stack.push(neighbor);
        }
      }
    }
  }

  if (checkWin(game)) {
    game.status = "won";
    for (let yy = 0; yy < game.height; yy++) {
      for (let xx = 0; xx < game.width; xx++) {
        const c = game.board[yy][xx];
        if (c.hasMine) c.isFlagged = true;
      }
    }
  }

  return game;
}

export function toggleFlag(game: GameState, x: number, y: number): GameState {
  if (game.status !== "playing") return game;
  const cell = game.board[y][x];
  if (cell.isRevealed) return game;
  cell.isFlagged = !cell.isFlagged;
  return game;
}

function checkWin(game: GameState): boolean {
  for (let y = 0; y < game.height; y++) {
    for (let x = 0; x < game.width; x++) {
      const cell = game.board[y][x];
      if (!cell.hasMine && !cell.isRevealed) {
        return false;
      }
    }
  }
  return true;
}

export function toPublicGameState(game: GameState): PublicGameState {
  const board: PublicCell[][] = [];
  for (let y = 0; y < game.height; y++) {
    const row: PublicCell[] = [];
    for (let x = 0; x < game.width; x++) {
      const cell = game.board[y][x];
      const isExploded =
        cell.hasMine && cell.isRevealed && game.status === "lost";
      row.push({
        x: cell.x,
        y: cell.y,
        isRevealed: cell.isRevealed,
        isFlagged: cell.isFlagged,
        isMine: cell.hasMine && game.status !== "playing",
        isExploded,
        adjacentMines:
          cell.isRevealed && !cell.hasMine ? cell.adjacentMines : null,
      });
    }
    board.push(row);
  }
  return {
    id: game.id,
    width: game.width,
    height: game.height,
    status: game.status,
    board,
  };
}
