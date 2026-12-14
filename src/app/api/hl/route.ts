import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { hlGameSchema } from "@/lib/schemas";

// Yeni Yüksek mi Alçak mı türü (yalnızca admin)
export const POST = route(async (req) => {
  await requireAdmin();
  const data = await body(req, hlGameSchema);
  try {
    const g = await prisma.hLGame.create({ data, select: { id: true } });
    return NextResponse.json({ id: g.id });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ApiError(400, "Bu adres kısa adı başka bir türde kullanılıyor");
    throw e;
  }
});
