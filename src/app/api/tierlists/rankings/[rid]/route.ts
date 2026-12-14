import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, route } from "@/lib/api";
import { canManage, requireUser } from "@/lib/auth";

type Ctx = { params: Promise<{ rid: string }> };

// Kayıtlı listeyi yalnızca sahibi silebilir
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { rid } = await params;
  const user = await requireUser();
  const r = await prisma.tierRanking.findUnique({ where: { id: rid }, select: { userId: true, templateId: true } });
  if (!r) throw new ApiError(404, "Liste bulunamadı");
  if (!canManage(user, r.userId)) throw new ApiError(403, "Bu listeyi yalnızca sahibi silebilir");
  await prisma.$transaction([
    prisma.tierRanking.delete({ where: { id: rid } }),
    prisma.tierTemplate.update({ where: { id: r.templateId }, data: { rankingCount: { decrement: 1 } } }),
  ]);
  return NextResponse.json({ ok: true });
});
