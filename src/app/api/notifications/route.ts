import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Son bildirimler ve okunmamış sayısı
export const GET = route(async () => {
  const user = await requireUser();
  const [list, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, type: true, text: true, link: true, read: true, createdAt: true, actor: { select: { username: true, avatarId: true } } },
    }),
    prisma.notification.count({ where: { userId: user.id, read: false } }),
  ]);
  return NextResponse.json({ list, unread });
});

// Hepsini okundu yap
export const POST = route(async () => {
  const user = await requireUser();
  await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
  return NextResponse.json({ ok: true });
});

// Hepsini sil
export const DELETE = route(async () => {
  const user = await requireUser();
  await prisma.notification.deleteMany({ where: { userId: user.id } });
  return NextResponse.json({ ok: true });
});
