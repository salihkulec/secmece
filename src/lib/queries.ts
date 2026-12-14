import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import type { CardData } from "@/components/TournamentCard";

const cardSelect = (viewerId?: string) =>
  ({
    id: true,
    title: true,
    description: true,
    category: true,
    playCount: true,
    coverId: true,
    author: { select: { username: true, avatarId: true } },
    _count: { select: { items: true, likes: true, comments: true } },
    items: { orderBy: { sort: "asc" }, take: 4, select: { name: true, color: true, imageId: true } },
    // izleyenin beğenip beğenmediği (giriş yapılmamışsa hiç eşleşmeyen bir koşul)
    likes: { where: { userId: viewerId ?? "__yok__" }, select: { userId: true }, take: 1 },
  }) satisfies Prisma.TournamentSelect;

type Row = Prisma.TournamentGetPayload<{ select: ReturnType<typeof cardSelect> }>;

const toCard = (r: Row): CardData => ({
  id: r.id,
  title: r.title,
  description: r.description,
  category: r.category,
  playCount: r.playCount,
  coverId: r.coverId,
  itemCount: r._count.items,
  likeCount: r._count.likes,
  commentCount: r._count.comments,
  liked: r.likes.length > 0,
  author: r.author?.username ?? null,
  authorAvatarId: r.author?.avatarId ?? null,
  preview: r.items,
});

export async function listTournaments(opts: {
  q?: string;
  category?: string;
  sort?: "populer" | "yeni" | "begeni";
  page?: number;
  authorId?: string;
  bookmarkedBy?: string;
  excludeId?: string;
  viewerId?: string;
  perPage?: number;
}) {
  const per = opts.perPage ?? 24;
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.TournamentWhereInput = {
    ...(opts.q ? { title: { contains: opts.q, mode: "insensitive" } } : {}),
    ...(opts.category ? { category: opts.category } : {}),
    ...(opts.authorId ? { authorId: opts.authorId } : {}),
    ...(opts.bookmarkedBy ? { bookmarks: { some: { userId: opts.bookmarkedBy } } } : {}),
    ...(opts.excludeId ? { id: { not: opts.excludeId } } : {}),
  };
  const orderBy: Prisma.TournamentOrderByWithRelationInput[] =
    opts.sort === "yeni"
      ? [{ createdAt: "desc" }]
      : opts.sort === "begeni"
        ? [{ likes: { _count: "desc" } }, { playCount: "desc" }]
        : [{ playCount: "desc" }, { createdAt: "desc" }];
  const [rows, total] = await Promise.all([
    prisma.tournament.findMany({ where, select: cardSelect(opts.viewerId), orderBy, skip: (page - 1) * per, take: per }),
    prisma.tournament.count({ where }),
  ]);
  return { cards: rows.map(toCard), total, page, pages: Math.max(1, Math.ceil(total / per)) };
}

/** Son 7 günde en çok oynanan turnuvalar; yetmezse toplam oynanmaya göre tamamlanır */
export async function trendTournaments(take: number, viewerId?: string) {
  const since = new Date(Date.now() - 7 * 86_400_000);
  const hot = await prisma.play.groupBy({
    by: ["tournamentId"],
    where: { createdAt: { gte: since } },
    _count: { tournamentId: true },
    orderBy: { _count: { tournamentId: "desc" } },
    take,
  });
  const ids = hot.map((h) => h.tournamentId);
  const [hotRows, fill] = await Promise.all([
    ids.length ? prisma.tournament.findMany({ where: { id: { in: ids } }, select: cardSelect(viewerId) }) : Promise.resolve([]),
    ids.length < take
      ? prisma.tournament.findMany({ where: { id: { notIn: ids } }, select: cardSelect(viewerId), orderBy: [{ playCount: "desc" }, { createdAt: "desc" }], take: take - ids.length })
      : Promise.resolve([]),
  ]);
  const byId = new Map(hotRows.map((r) => [r.id, r]));
  return [...ids.map((id) => byId.get(id)).filter((r): r is Row => !!r), ...fill].map(toCard);
}
