import { GameState } from "./game.ts";

const games = new Map<string, GameState>();

export function saveGame(game: GameState) {
  games.set(game.id, game);
}

export function getGame(id: string): GameState | undefined {
  return games.get(id);
}

export function deleteGame(id: string) {
  games.delete(id);
}
