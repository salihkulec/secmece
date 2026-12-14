import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, route } from "@/lib/api";
import { canManage, requireUser } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

// Yorumu yazan kişi, içeriğin (turnuva/tier list) sahibi ya da admin silebilir
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const c = await prisma.comment.findUnique({
    where: { id },
    select: { userId: true, tournament: { select: { authorId: true } }, tierTemplate: { select: { authorId: true } } },
  });
  if (!c) throw new ApiError(404, "Yorum bulunamadı");
  const ownerId = c.tournament?.authorId ?? c.tierTemplate?.authorId ?? null;
  if (!canManage(user, c.userId) && !canManage(user, ownerId)) throw new ApiError(403, "Bu yorumu silemezsin");
  await prisma.comment.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
