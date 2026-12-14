import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { XP } from "@/lib/level";
import { grantActivityXp } from "@/lib/xp";
import { notify } from "@/lib/notify";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({ body: z.string().trim().min(1, "Yorum boş olamaz").max(500, "Yorum en fazla 500 karakter olabilir") });

export const POST = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const { body: text } = await body(req, schema);
  const t = await prisma.tournament.findUnique({ where: { id }, select: { title: true, authorId: true } });
  if (!t) throw new ApiError(404, "Turnuva bulunamadı");

  // Basit taşma koruması: aynı kullanıcı 10 saniyede bir yorum yazabilir
  const last = await prisma.comment.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (last && Date.now() - last.createdAt.getTime() < 10_000) throw new ApiError(429, "Biraz yavaş: 10 saniye sonra tekrar dene");

  const c = await prisma.comment.create({ data: { tournamentId: id, userId: user.id, body: text } });
  await grantActivityXp(user.id, XP.comment);
  await notify({
    userId: t.authorId,
    actorId: user.id,
    type: "comment",
    text: `💬 ${user.username}, "${t.title}" turnuvana yorum yaptı: ${text.length > 80 ? `${text.slice(0, 80)}…` : text}`,
    link: `/t/${id}#yorumlar`,
  });
  return NextResponse.json({
    comment: { id: c.id, body: c.body, createdAt: c.createdAt.toISOString(), user: user.username, avatarId: user.avatarId, mine: true, own: true },
  });
});
