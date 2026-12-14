import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

// Kaydet / kaydı kaldır (aç-kapa)
export const POST = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const user = await requireUser();
  const exists = await prisma.tournament.count({ where: { id } });
  if (!exists) throw new ApiError(404, "Turnuva bulunamadı");
  const key = { userId_tournamentId: { userId: user.id, tournamentId: id } };
  const had = await prisma.bookmark.findUnique({ where: key });
  if (had) await prisma.bookmark.delete({ where: key });
  else await prisma.bookmark.create({ data: { userId: user.id, tournamentId: id } });
  return NextResponse.json({ saved: !had });
});
