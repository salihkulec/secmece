import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";

type Ctx = { params: Promise<{ id: string }> };

// Tier list'i beğen / geri al (aç-kapa)
export const POST = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const t = await prisma.tierTemplate.findUnique({ where: { id }, select: { title: true, authorId: true } });
  if (!t) throw new ApiError(404, "Tier list bulunamadı");
  const key = { userId_templateId: { userId: user.id, templateId: id } };
  const had = await prisma.tierLike.findUnique({ where: key });
  if (had) await prisma.tierLike.delete({ where: key });
  else {
    const made = await prisma.tierLike.create({ data: { userId: user.id, templateId: id } }).catch(() => null);
    if (made) await notify({ userId: t.authorId, actorId: user.id, type: "like", text: `❤️ ${user.username}, "${t.title}" tier list'ini beğendi`, link: `/tierlist/${id}`, dedupe: true });
  }
  const count = await prisma.tierLike.count({ where: { templateId: id } });
  return NextResponse.json({ liked: !had, count });
});
