import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { body, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { decodeImage } from "@/lib/images";
import { tournamentSchema } from "@/lib/schemas";
import { XP } from "@/lib/level";
import { grantXp } from "@/lib/xp";

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await body(req, tournamentSchema);

  const decoded = data.items.map((it, i) => {
    if (!it.image) return { name: it.name, sort: i, img: null };
    return { name: it.name, sort: i, img: { ...decodeImage(it.image, `"${it.name}"`, user), ...(it.credit ? { credit: it.credit } : {}) } };
  });

  const cover = data.cover ? decodeImage(data.cover, "Kapak", user) : null;

  const t = await prisma.$transaction(async (tx) => {
    const coverImg = cover ? await tx.image.create({ data: cover, select: { id: true } }) : null;
    const tour = await tx.tournament.create({
      data: { title: data.title, description: data.description, category: data.category, authorId: user.id, coverId: coverImg?.id },
    });
    for (const it of decoded) {
      const img = it.img ? await tx.image.create({ data: it.img, select: { id: true } }) : null;
      await tx.item.create({ data: { tournamentId: tour.id, name: it.name, sort: it.sort, imageId: img?.id } });
    }
    return tour;
  }, { timeout: 120_000 });

  await grantXp(user.id, XP.createGame);
  return NextResponse.json({ id: t.id });
});
