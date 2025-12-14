import { Hono } from "hono";
import type { Context } from "hono";
import { cors } from "hono/cors";
import {
  createGame,
  revealCell,
  toggleFlag,
  toPublicGameState,
} from "./game.ts";
import { saveGame, getGame } from "./store.ts";

type NewGameBody = {
  width: number;
  height: number;
  mines: number;
  firstClick: {
    x: number;
    y: number;
  };
};

type ClickBody = {
  gameId: string;
  x: number;
  y: number;
  action: "reveal" | "flag";
};

const app = new Hono();

app.use("/api/*", cors());

app.get("/health", (c: Context) => c.text("ok"));

app.post("/api/new-game", async (c: Context) => {
  const body = (await c.req.json()) as NewGameBody;
  const { width, height, mines, firstClick } = body;

  if (!width || !height || !mines) {
    return c.json({ error: "Invalid params" }, 400);
  }

  const id = crypto.randomUUID();
  const game = createGame(id, width, height, mines, firstClick.x, firstClick.y);
  saveGame(game);

  return c.json(toPublicGameState(game));
});

app.post("/api/click", async (c: Context) => {
  const body = (await c.req.json()) as ClickBody;
  const { gameId, x, y, action } = body;

  const game = getGame(gameId);
  if (!game) {
    return c.json({ error: "Game not found" }, 404);
  }

  if (action === "reveal") {
    revealCell(game, x, y);
  } else if (action === "flag") {
    toggleFlag(game, x, y);
  } else {
    return c.json({ error: "Invalid action" }, 400);
  }

  saveGame(game);

  return c.json(toPublicGameState(game));
});

app.get("/api/game/:id", (c: Context) => {
  const id = c.req.param("id");
  const game = getGame(id);
  if (!game) {
    return c.json({ error: "Game not found" }, 404);
  }
  return c.json(toPublicGameState(game));
});

Deno.serve(app.fetch);
