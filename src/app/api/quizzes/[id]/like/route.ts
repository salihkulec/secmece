import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";

type Ctx = { params: Promise<{ id: string }> };

// Testi beğen / geri al (aç-kapa)
export const POST = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const q = await prisma.quiz.findUnique({ where: { id }, select: { title: true, authorId: true } });
  if (!q) throw new ApiError(404, "Test bulunamadı");
  const key = { userId_quizId: { userId: user.id, quizId: id } };
  const had = await prisma.quizLike.findUnique({ where: key });
  if (had) await prisma.quizLike.delete({ where: key });
  else {
    const made = await prisma.quizLike.create({ data: { userId: user.id, quizId: id } }).catch(() => null);
    if (made) await notify({ userId: q.authorId, actorId: user.id, type: "like", text: `❤️ ${user.username}, "${q.title}" testini beğendi`, link: `/test/${id}`, dedupe: true });
  }
  const count = await prisma.quizLike.count({ where: { quizId: id } });
  return NextResponse.json({ liked: !had, count });
});
