const API_URL = "http://localhost:8000";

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
  status: "playing" | "lost" | "won";
  board: PublicCell[][];
};

export async function newGame(
  width: number,
  height: number,
  mines: number,
  firstClickX: number,
  firstClickY: number
): Promise<PublicGameState> {
  const res = await fetch(`${API_URL}/api/new-game`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      width,
      height,
      mines,
      firstClick: { x: firstClickX, y: firstClickY },
    }),
  });
  if (!res.ok) throw new Error("Failed to create game");
  return res.json();
}

export async function clickCell(
  gameId: string,
  x: number,
  y: number,
  action: "reveal" | "flag"
): Promise<PublicGameState> {
  const res = await fetch(`${API_URL}/api/click`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gameId, x, y, action }),
  });
  if (!res.ok) throw new Error("Failed to click");
  return res.json();
}
