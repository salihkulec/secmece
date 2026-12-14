import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";

type Ctx = { params: Promise<{ id: string }> };

// Beğen / beğeniyi geri al (aç-kapa)
export const POST = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const t = await prisma.tournament.findUnique({ where: { id }, select: { title: true, authorId: true } });
  if (!t) throw new ApiError(404, "Turnuva bulunamadı");
  const key = { userId_tournamentId: { userId: user.id, tournamentId: id } };
  const had = await prisma.like.findUnique({ where: key });
  if (had) await prisma.like.delete({ where: key });
  else {
    const made = await prisma.like.create({ data: { userId: user.id, tournamentId: id } }).catch(() => null); // çift tıklamada ikinci istek
    if (made) await notify({ userId: t.authorId, actorId: user.id, type: "like", text: `❤️ ${user.username}, "${t.title}" turnuvanı beğendi`, link: `/t/${id}`, dedupe: true });
  }
  const count = await prisma.like.count({ where: { tournamentId: id } });
  return NextResponse.json({ liked: !had, count });
});
