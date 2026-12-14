import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import type { QuizCardData } from "@/components/QuizCard";

const select = {
  id: true,
  type: true,
  title: true,
  description: true,
  category: true,
  playCount: true,
  coverId: true,
  author: { select: { username: true, avatarId: true } },
  _count: { select: { questions: true, likes: true } },
} satisfies Prisma.QuizSelect;

export async function listQuizzes(opts: {
  q?: string;
  category?: string;
  type?: "PERSONALITY" | "TRIVIA";
  sort?: "populer" | "yeni" | "trend";
  page?: number;
  authorId?: string;
  perPage?: number;
  excludeId?: string;
  viewerId?: string;
}) {
  const per = opts.perPage ?? 24;
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.QuizWhereInput = {
    ...(opts.q ? { title: { contains: opts.q, mode: "insensitive" } } : {}),
    ...(opts.category ? { category: opts.category } : {}),
    ...(opts.type ? { type: opts.type } : {}),
    ...(opts.authorId ? { authorId: opts.authorId } : {}),
    ...(opts.excludeId ? { id: { not: opts.excludeId } } : {}),
  };
  let rows: Prisma.QuizGetPayload<{ select: typeof select }>[];
  let total: number;
  if (opts.sort === "trend") {
    // Trend: son 7 günde en çok çözülenler, eşitlikte toplam çözülme sayısı
    const since = new Date(Date.now() - 7 * 86_400_000);
    const [recent, all] = await Promise.all([
      prisma.quizPlay.groupBy({ by: ["quizId"], where: { createdAt: { gte: since }, quiz: where }, _count: { quizId: true } }),
      prisma.quiz.findMany({ where, select: { id: true, playCount: true, createdAt: true } }),
    ]);
    const hot = new Map(recent.map((r) => [r.quizId, r._count.quizId]));
    const ids = all
      .sort((a, b) => (hot.get(b.id) ?? 0) - (hot.get(a.id) ?? 0) || b.playCount - a.playCount || +b.createdAt - +a.createdAt)
      .slice((page - 1) * per, page * per)
      .map((x) => x.id);
    const found = await prisma.quiz.findMany({ where: { id: { in: ids } }, select });
    const byId = new Map(found.map((r) => [r.id, r]));
    rows = ids.map((id) => byId.get(id)!).filter(Boolean);
    total = all.length;
  } else {
    [rows, total] = await Promise.all([
      prisma.quiz.findMany({
        where,
        select,
        orderBy: opts.sort === "yeni" ? [{ createdAt: "desc" }] : [{ playCount: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * per,
        take: per,
      }),
      prisma.quiz.count({ where }),
    ]);
  }
  const likedIds = opts.viewerId && rows.length
    ? new Set((await prisma.quizLike.findMany({ where: { userId: opts.viewerId, quizId: { in: rows.map((r) => r.id) } }, select: { quizId: true } })).map((l) => l.quizId))
    : new Set<string>();
  const cards: QuizCardData[] = rows.map((r) => ({
    id: r.id,
    type: r.type,
    title: r.title,
    description: r.description,
    category: r.category,
    playCount: r.playCount,
    coverId: r.coverId,
    questionCount: r._count.questions,
    author: r.author?.username ?? null,
    authorAvatarId: r.author?.avatarId ?? null,
    likeCount: r._count.likes,
    liked: likedIds.has(r.id),
  }));
  return { cards, total, page, pages: Math.max(1, Math.ceil(total / per)) };
}
