import { useState } from "react";
import type { PublicGameState, PublicCell } from "./api";
import { newGame, clickCell } from "./api";
import "./App.css";

const WIDTH = 9;
const HEIGHT = 9;
const MINES = 10;

type CellViewProps = {
  cell: PublicCell;
  onReveal: () => void;
  onToggleFlag: (e: React.MouseEvent) => void;
};

function CellView({ cell, onReveal, onToggleFlag }: CellViewProps) {
  let content = "";
  let className = "cell";

  if (cell.isRevealed) {
    className += " revealed";
    if (cell.isMine) {
      content = cell.isExploded ? "💥" : "💣";
    } else if (cell.adjacentMines) {
      content = String(cell.adjacentMines);
    }
  } else {
    if (cell.isFlagged) content = "🚩";
  }

  return (
    <div className={className} onClick={onReveal} onContextMenu={onToggleFlag}>
      {content}
    </div>
  );
}

function App() {
  const [game, setGame] = useState<PublicGameState | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCellClick = async (x: number, y: number) => {
    try {
      setError(null);
      if (!game) {
        setIsStarting(true);
        const g = await newGame(WIDTH, HEIGHT, MINES, x, y);
        setGame(g);
        setIsStarting(false);
        return;
      }
      if (game.status !== "playing") return;
      const updated = await clickCell(game.id, x, y, "reveal");
      setGame(updated);
    } catch (e) {
      setIsStarting(false);
      setError((e as Error).message);
    }
  };

  const handleCellRightClick = async (
    e: React.MouseEvent,
    x: number,
    y: number
  ) => {
    e.preventDefault();
    if (!game || game.status !== "playing") return;
    try {
      setError(null);
      const updated = await clickCell(game.id, x, y, "flag");
      setGame(updated);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleReset = () => {
    setGame(null);
    setError(null);
  };

  return (
    <div className="app">
      <div className="card">
        <h1 className="title">Minesweeper</h1>
        <div className="controls">
          <button onClick={handleReset} disabled={isStarting}>
            New game
          </button>
          <span className="status">
            Status: {game ? game.status : "waiting first click"}
          </span>
          {error && <span className="error">{error}</span>}
        </div>
        <div
          className="board"
          style={{
            gridTemplateColumns: `repeat(${WIDTH}, 32px)`,
            gridTemplateRows: `repeat(${HEIGHT}, 32px)`,
          }}
        >
          {Array.from({ length: HEIGHT }).map((_, y) =>
            Array.from({ length: WIDTH }).map((_, x) => {
              const cell =
                game?.board[y]?.[x] ??
                ({
                  x,
                  y,
                  isRevealed: false,
                  isFlagged: false,
                  adjacentMines: null,
                  isMine: false,
                  isExploded: false,
                } as PublicCell);
              return (
                <CellView
                  key={`${x}-${y}`}
                  cell={cell}
                  onReveal={() => handleCellClick(x, y)}
                  onToggleFlag={(e) => handleCellRightClick(e, x, y)}
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
