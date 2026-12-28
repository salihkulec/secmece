import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

const PAGES = ["/", "/turnuvalar", "/testler", "/tierlist", "/yuksek-alcak", "/sayi-tahmin", "/kelime", "/parti", "/cografya", "/liderlik"];
const TAKE = 12_000; // bir site haritasında en fazla 50.000 adres olabilir

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const q = { select: { id: true, createdAt: true }, orderBy: { createdAt: "desc" as const }, take: TAKE };
  const [tours, quizzes, tiers, users] = await Promise.all([
    prisma.tournament.findMany(q),
    prisma.quiz.findMany(q),
    prisma.tierTemplate.findMany(q),
    prisma.user.findMany({
      where: {
        isPublic: true,
        bannedAt: null,
        handle: { not: null },
        OR: [{ tournaments: { some: {} } }, { quizzes: { some: {} } }, { tierLists: { some: {} } }],
      },
      select: { handle: true },
      take: TAKE,
    }),
  ]);
  const row = (prefix: string) => (x: { id: string; createdAt: Date }) => ({ url: `${SITE_URL}${prefix}/${x.id}`, lastModified: x.createdAt });
  return [
    ...PAGES.map((p) => ({ url: `${SITE_URL}${p === "/" ? "" : p}`, changeFrequency: "daily" as const })),
    ...tours.map(row("/t")),
    ...quizzes.map(row("/test")),
    ...tiers.map(row("/tierlist")),
    ...users.map((u) => ({ url: `${SITE_URL}/u/${u.handle}` })),
  ];
}
