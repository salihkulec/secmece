import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import type { TierCardData } from "@/components/TierCard";

const select = {
  id: true,
  title: true,
  description: true,
  category: true,
  rankingCount: true,
  coverId: true,
  author: { select: { username: true, avatarId: true } },
  _count: { select: { items: true, likes: true } },
  items: { orderBy: { sort: "asc" }, take: 4, select: { name: true, color: true, imageId: true } },
} satisfies Prisma.TierTemplateSelect;

export async function listTierTemplates(opts: {
  q?: string;
  category?: string;
  sort?: "populer" | "yeni";
  page?: number;
  authorId?: string;
  perPage?: number;
  excludeId?: string;
  viewerId?: string;
}) {
  const per = opts.perPage ?? 24;
  const page = Math.max(1, opts.page ?? 1);
  const where: Prisma.TierTemplateWhereInput = {
    ...(opts.q ? { title: { contains: opts.q, mode: "insensitive" } } : {}),
    ...(opts.category ? { category: opts.category } : {}),
    ...(opts.authorId ? { authorId: opts.authorId } : {}),
    ...(opts.excludeId ? { id: { not: opts.excludeId } } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.tierTemplate.findMany({
      where,
      select,
      orderBy: opts.sort === "yeni" ? [{ createdAt: "desc" }] : [{ rankingCount: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * per,
      take: per,
    }),
    prisma.tierTemplate.count({ where }),
  ]);
  const likedIds = opts.viewerId && rows.length
    ? new Set((await prisma.tierLike.findMany({ where: { userId: opts.viewerId, templateId: { in: rows.map((r) => r.id) } }, select: { templateId: true } })).map((l) => l.templateId))
    : new Set<string>();
  const cards: TierCardData[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    rankingCount: r.rankingCount,
    coverId: r.coverId,
    itemCount: r._count.items,
    author: r.author?.username ?? null,
    authorAvatarId: r.author?.avatarId ?? null,
    preview: r.items,
    likeCount: r._count.likes,
    liked: likedIds.has(r.id),
  }));
  return { cards, total, page, pages: Math.max(1, Math.ceil(total / per)) };
}
