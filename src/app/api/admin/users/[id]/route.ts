import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({
  action: z.enum(["admin", "unadmin", "ban", "unban"]),
  reason: z.string().trim().max(200).default(""),
});

// Admin: kullanıcıyı admin yap / adminliğini al / askıya al / askıyı kaldır
export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const me = await requireAdmin();
  const { action, reason } = await body(req, schema);
  const u = await prisma.user.findUnique({ where: { id }, select: { id: true, isAdmin: true } });
  if (!u) throw new ApiError(404, "Kullanıcı bulunamadı");
  if (u.id === me.id) throw new ApiError(400, "Kendi hesabında bu işlemi yapamazsın");

  if (action === "admin") await prisma.user.update({ where: { id }, data: { isAdmin: true } });
  if (action === "unadmin") await prisma.user.update({ where: { id }, data: { isAdmin: false } });
  if (action === "ban") {
    if (u.isAdmin) throw new ApiError(400, "Önce adminliğini kaldır");
    // askıya alınca açık oturumları da kapat
    await prisma.$transaction([
      prisma.user.update({ where: { id }, data: { bannedAt: new Date(), banReason: reason } }),
      prisma.session.deleteMany({ where: { userId: id } }),
    ]);
  }
  if (action === "unban") await prisma.user.update({ where: { id }, data: { bannedAt: null, banReason: "" } });
  return NextResponse.json({ ok: true });
});
