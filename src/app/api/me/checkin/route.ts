import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { istanbulDay, XP } from "@/lib/level";
import { notifyLevelUp } from "@/lib/notify";

// Günlük giriş ödülü: İstanbul saatine göre günde bir kez +10 XP
export const POST = route(async () => {
  const user = await requireUser();
  const today = istanbulDay(new Date());
  if (user.lastCheckIn && istanbulDay(user.lastCheckIn) === today) throw new ApiError(429, "Bugünkü ödülünü zaten aldın");
  // aynı anda gelen iki isteğe karşı: yalnızca son giriş hâlâ aynıysa güncelle
  const r = await prisma.user.updateMany({
    where: { id: user.id, lastCheckIn: user.lastCheckIn },
    data: { lastCheckIn: new Date(), xp: { increment: XP.checkIn } },
  });
  if (!r.count) throw new ApiError(429, "Bugünkü ödülünü zaten aldın");
  await prisma.xpLog.create({ data: { userId: user.id, amount: XP.checkIn, reason: "checkin" } }).catch(() => null);
  await notifyLevelUp(user.id, user.xp, user.xp + XP.checkIn);
  return NextResponse.json({ xp: user.xp + XP.checkIn });
});
