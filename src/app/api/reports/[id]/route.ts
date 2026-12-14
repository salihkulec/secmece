import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({ status: z.enum(["open", "resolved", "dismissed"]) });

// Admin: şikayeti çözüldü / yoksayıldı olarak işaretle. Aynı hedefe ait diğer açık şikayetler de kapanır.
export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  await requireAdmin();
  const { status } = await body(req, schema);
  const r = await prisma.report.findUnique({ where: { id } });
  if (!r) throw new ApiError(404, "Şikayet bulunamadı");
  if (status === "open") await prisma.report.update({ where: { id }, data: { status } });
  else await prisma.report.updateMany({ where: { targetType: r.targetType, targetId: r.targetId, status: "open" }, data: { status } });
  return NextResponse.json({ ok: true });
});
