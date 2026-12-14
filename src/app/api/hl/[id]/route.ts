import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { hlGameSchema } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

async function exists(id: string) {
  const g = await prisma.hLGame.findUnique({ where: { id }, select: { id: true } });
  if (!g) throw new ApiError(404, "Tür bulunamadı");
}

export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  await requireAdmin();
  await exists(id);
  const data = await body(req, hlGameSchema);
  try {
    await prisma.hLGame.update({ where: { id }, data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ApiError(400, "Bu adres kısa adı başka bir türde kullanılıyor");
    throw e;
  }
  return NextResponse.json({ id });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  await requireAdmin();
  await exists(id);
  await prisma.hLGame.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
