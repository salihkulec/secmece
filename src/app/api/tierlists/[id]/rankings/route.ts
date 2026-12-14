import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { tierRankingSchema } from "@/lib/schemas";
import { XP } from "@/lib/level";
import { grantActivityXp } from "@/lib/xp";
import { notify } from "@/lib/notify";

type Ctx = { params: Promise<{ id: string }> };

// Kullanıcının yaptığı tier list'i kaydet (yalnızca şablondaki seçenekler kaydedilir)
export const POST = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const data = await body(req, tierRankingSchema);

  const items = await prisma.tierItem.findMany({ where: { templateId: id }, select: { id: true } });
  if (!items.length) throw new ApiError(404, "Tier list bulunamadı");
  const valid = new Set(items.map((i) => i.id));
  const seen = new Set<string>();
  const tiers = data.tiers.map((t) => ({
    label: t.label,
    color: t.color,
    // bilinmeyen (ör. yalnızca indirmeye eklenen) ve tekrar eden seçenekleri at
    items: t.items.filter((x) => valid.has(x) && !seen.has(x) && (seen.add(x), true)),
  }));
  if (!seen.size) throw new ApiError(400, "Kaydetmek için en az bir seçeneği bir satıra yerleştir");

  // Basit taşma koruması
  const last = await prisma.tierRanking.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (last && Date.now() - last.createdAt.getTime() < 10_000) throw new ApiError(429, "Biraz yavaş: 10 saniye sonra tekrar dene");

  const [r, tpl] = await prisma.$transaction([
    prisma.tierRanking.create({ data: { templateId: id, userId: user.id, title: data.title, background: data.background, tiers } }),
    prisma.tierTemplate.update({ where: { id }, data: { rankingCount: { increment: 1 } }, select: { title: true, authorId: true } }),
  ]);
  await grantActivityXp(user.id, XP.saveTierList);
  await notify({ userId: tpl.authorId, actorId: user.id, type: "tierlist", text: `📊 ${user.username}, "${tpl.title}" şablonunla bir tier list yaptı`, link: `/tierlist/r/${r.id}` });
  return NextResponse.json({ id: r.id });
});
