import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { REPORT_REASONS, REPORT_TARGETS, type ReportTarget } from "@/lib/reports";

const schema = z.object({
  targetType: z.enum(REPORT_TARGETS),
  targetId: z.string().min(1).max(40),
  reason: z.enum(REPORT_REASONS),
  note: z.string().trim().max(500).default(""),
});

async function exists(type: ReportTarget, id: string) {
  const where = { where: { id } };
  const n =
    type === "tournament"
      ? await prisma.tournament.count(where)
      : type === "quiz"
        ? await prisma.quiz.count(where)
        : type === "tierlist"
          ? await prisma.tierTemplate.count(where)
          : type === "comment"
            ? await prisma.comment.count(where)
            : await prisma.user.count(where);
  return n > 0;
}

// Şikayet gönder: giriş gerekli, aynı kişi aynı şeyi açık şikayet varken tekrar bildiremez
export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await body(req, schema);
  if (data.targetType === "user" && data.targetId === user.id) throw new ApiError(400, "Kendini şikayet edemezsin");
  if (!(await exists(data.targetType, data.targetId))) throw new ApiError(404, "Şikayet edilen şey bulunamadı");

  const last = await prisma.report.findFirst({ where: { reporterId: user.id }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (last && Date.now() - last.createdAt.getTime() < 30_000) throw new ApiError(429, "Biraz yavaş: 30 saniye sonra tekrar dene");
  const dup = await prisma.report.count({ where: { reporterId: user.id, targetType: data.targetType, targetId: data.targetId, status: "open" } });
  if (dup) throw new ApiError(400, "Bunu zaten şikayet ettin, inceleniyor");

  await prisma.report.create({ data: { ...data, reporterId: user.id } });
  return NextResponse.json({ ok: true });
});
