import { prisma } from "./db";
import { dayNumber } from "./words";

export type DuelSide = { name: string; imageId: string | null };
export type DuelView = {
  day: number;
  no: number;
  title: string;
  tournamentId: string;
  sides: [DuelSide, DuelSide];
  total: number;
  /** oy verdiyse seçimi ve oylar; vermediyse sonucu görmez */
  mine: 0 | 1 | null;
  votes: [number, number] | null;
  yesterday: { name: string; percent: number } | null;
};

/** "Günün kelimesi" ile aynı sayaç */
export const duelNo = (day: number) => day - 20799;

/** Güne göre hep aynı sonucu veren küçük rastgele üreteç */
function seeded(day: number) {
  let s = (day * 2654435761) >>> 0;
  return (n: number) => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return s % n;
  };
}

const approvedImage = { image: { is: { status: "approved" } } };

async function createDuel(day: number) {
  const last = await prisma.dailyDuel.findFirst({ where: { day: { lt: day } }, orderBy: { day: "desc" }, select: { tournamentId: true } });
  let pool = await prisma.tournament.findMany({ where: { items: { some: approvedImage } }, select: { id: true }, orderBy: { id: "asc" } });
  if (pool.length > 1) pool = pool.filter((t) => t.id !== last?.tournamentId); // iki gün üst üste aynı turnuva gelmesin
  const rnd = seeded(day);
  while (pool.length) {
    const [t] = pool.splice(rnd(pool.length), 1);
    const items = await prisma.item.findMany({ where: { tournamentId: t.id, ...approvedImage }, select: { name: true, imageId: true }, orderBy: { id: "asc" } });
    if (items.length < 2) continue;
    const [a] = items.splice(rnd(items.length), 1);
    const [b] = items.splice(rnd(items.length), 1);
    // iki istek aynı anda oluşturursa ilki kalır
    await prisma.dailyDuel.createMany({ data: { day, tournamentId: t.id, aName: a.name, aImageId: a.imageId, bName: b.name, bImageId: b.imageId }, skipDuplicates: true });
    return;
  }
}

const find = (day: number) => prisma.dailyDuel.findUnique({ where: { day }, include: { tournament: { select: { title: true } } } });

async function countVotes(day: number): Promise<[number, number]> {
  const rows = await prisma.duelVote.groupBy({ by: ["side"], where: { day }, _count: { side: true } });
  const n = (s: number) => rows.find((r) => r.side === s)?._count.side ?? 0;
  return [n(0), n(1)];
}

export async function dailyDuel(voter: string | null): Promise<DuelView | null> {
  const day = dayNumber();
  let d = await find(day);
  if (!d) {
    await createDuel(day);
    d = await find(day);
  }
  if (!d) return null; // resimli turnuva yok
  const [votes, vote, alive, prev, prevVotes] = await Promise.all([
    countVotes(day),
    voter ? prisma.duelVote.findUnique({ where: { day_voter: { day, voter } }, select: { side: true } }) : null,
    prisma.image.findMany({ where: { id: { in: [d.aImageId, d.bImageId].filter((x): x is string => !!x) }, status: "approved" }, select: { id: true } }),
    find(day - 1),
    countVotes(day - 1),
  ]);
  const ok = new Set(alive.map((x) => x.id)); // sonradan silinen resim yerine isim kartı göster
  const img = (id: string | null) => (id && ok.has(id) ? id : null);
  const prevTotal = prevVotes[0] + prevVotes[1];
  const mine = vote ? (vote.side === 1 ? 1 : 0) : null;
  return {
    day,
    no: duelNo(day),
    title: d.tournament.title,
    tournamentId: d.tournamentId,
    sides: [
      { name: d.aName, imageId: img(d.aImageId) },
      { name: d.bName, imageId: img(d.bImageId) },
    ],
    total: votes[0] + votes[1],
    mine,
    votes: mine === null ? null : votes,
    yesterday:
      prev && prevTotal && prevVotes[0] !== prevVotes[1]
        ? { name: prevVotes[0] > prevVotes[1] ? prev.aName : prev.bName, percent: Math.round((Math.max(...prevVotes) / prevTotal) * 100) }
        : null,
  };
}

/** Oy verir; aynı kişi ikinci kez oy verirse ilk oyu geçerli kalır. */
export async function voteDuel(voter: string, side: 0 | 1) {
  await prisma.duelVote.createMany({ data: { day: dayNumber(), voter, side }, skipDuplicates: true });
}
