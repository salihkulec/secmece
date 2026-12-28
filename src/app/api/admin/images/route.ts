import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { body, route } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { notify } from "@/lib/notify";

const schema = z.object({ ids: z.array(z.string().min(1).max(40)).min(1, "Önce resim seç").max(500), action: z.enum(["approve", "reject"]) });

// Admin: onay bekleyen resimleri yayınla ya da reddet; yükleyene tek bildirim gider
export const POST = route(async (req) => {
  await requireAdmin();
  const { ids, action } = await body(req, schema);
  const where = { id: { in: ids }, status: "pending" };
  const list = await prisma.image.findMany({ where, select: { uploaderId: true } });
  await prisma.image.updateMany({ where, data: { status: action === "approve" ? "approved" : "rejected" } });

  const per = new Map<string, number>();
  for (const x of list) if (x.uploaderId) per.set(x.uploaderId, (per.get(x.uploaderId) ?? 0) + 1);
  for (const [userId, n] of per) {
    await notify({
      userId,
      type: "moderation",
      text: action === "approve" ? `✅ ${n} resmin onaylandı, artık herkes görebilir.` : `🚫 ${n} resmin kurallara uymadığı için onaylanmadı.`,
      link: "/benim",
    });
  }
  return NextResponse.json({ ok: true, count: list.length });
});
