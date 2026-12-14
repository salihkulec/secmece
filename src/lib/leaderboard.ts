import { prisma } from "./db";

export type LbRow = { id: string; username: string; handle: string | null; avatarId: string | null; isPublic: boolean; xp: number };
export type Board = { rows: LbRow[]; myRank: number | null; myXp: number | null };

const TAKE = 50;
const sel = { id: true, username: true, handle: true, avatarId: true, isPublic: true } as const;

/** Tüm zamanlar: kullanıcının toplam XP'sine göre */
export async function allTimeBoard(meId?: string): Promise<Board> {
  const [rows, me] = await Promise.all([
    prisma.user.findMany({ where: { bannedAt: null }, orderBy: [{ xp: "desc" }, { createdAt: "asc" }], take: TAKE, select: { ...sel, xp: true } }),
    meId ? prisma.user.findUnique({ where: { id: meId }, select: { xp: true, bannedAt: true } }) : null,
  ]);
  let myRank: number | null = null;
  if (me && !me.bannedAt) myRank = (await prisma.user.count({ where: { bannedAt: null, xp: { gt: me.xp } } })) + 1;
  return { rows, myRank, myXp: me?.xp ?? null };
}

/** Haftalık: son 7 günde kazanılan XP (XpLog kayıtlarından) */
export async function weeklyBoard(meId?: string): Promise<Board> {
  const since = new Date(Date.now() - 7 * 86_400_000);
  const grouped = await prisma.xpLog.groupBy({ by: ["userId"], where: { createdAt: { gte: since } }, _sum: { amount: true } });
  const sorted = grouped
    .map((g) => ({ userId: g.userId, xp: g._sum.amount ?? 0 }))
    .filter((g) => g.xp > 0)
    .sort((a, b) => b.xp - a.xp);

  const topIds = sorted.slice(0, TAKE).map((s) => s.userId);
  const users = topIds.length ? await prisma.user.findMany({ where: { id: { in: topIds }, bannedAt: null }, select: sel }) : [];
  const byId = new Map(users.map((u) => [u.id, u]));
  const rows: LbRow[] = sorted
    .slice(0, TAKE)
    .map((s) => {
      const u = byId.get(s.userId);
      return u ? { ...u, xp: s.xp } : null;
    })
    .filter((r): r is LbRow => !!r);

  let myRank: number | null = null;
  let myXp: number | null = null;
  if (meId) {
    const idx = sorted.findIndex((s) => s.userId === meId);
    if (idx >= 0) {
      myRank = idx + 1;
      myXp = sorted[idx].xp;
    }
  }
  return { rows, myRank, myXp };
}
