import { prisma } from "./db";
import type { HLItem, HLMode } from "./hlData";

export type HLGameRow = HLMode & { id: string; sort: number; updatedAt: Date };

const cleanItems = (v: unknown): HLItem[] =>
  Array.isArray(v)
    ? v.filter((x): x is HLItem => Array.isArray(x) && typeof x[0] === "string" && typeof x[1] === "number" && Number.isFinite(x[1]))
    : [];

export async function listHLGames(): Promise<HLGameRow[]> {
  const rows = await prisma.hLGame.findMany({ orderBy: [{ sort: "asc" }, { createdAt: "asc" }] });
  return rows.map(({ createdAt: _c, items, ...r }) => ({ ...r, items: cleanItems(items) }));
}

export async function getHLGame(id: string): Promise<HLGameRow | null> {
  const r = await prisma.hLGame.findUnique({ where: { id } });
  if (!r) return null;
  const { createdAt: _c, items, ...rest } = r;
  return { ...rest, items: cleanItems(items) };
}
