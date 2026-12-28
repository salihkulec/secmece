import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { body, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { decodeImage } from "@/lib/images";
import { tierTemplateSchema } from "@/lib/schemas";
import { XP } from "@/lib/level";
import { grantXp } from "@/lib/xp";

// Yeni tier list şablonu
export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await body(req, tierTemplateSchema);

  const decoded = data.items.map((it) =>
    it.image ? { ...decodeImage(it.image, `"${it.name}"`, user), ...(it.credit ? { credit: it.credit } : {}) } : null,
  );
  const cover = data.cover ? decodeImage(data.cover, "Kapak", user) : null;

  const t = await prisma.$transaction(
    async (tx) => {
      const coverImg = cover ? await tx.image.create({ data: cover, select: { id: true } }) : null;
      const tpl = await tx.tierTemplate.create({
        data: {
          title: data.title,
          description: data.description,
          category: data.category,
          tiers: data.tiers,
          authorId: user.id,
          coverId: coverImg?.id,
        },
      });
      for (const [i, it] of data.items.entries()) {
        const img = decoded[i] ? await tx.image.create({ data: decoded[i]!, select: { id: true } }) : null;
        await tx.tierItem.create({ data: { templateId: tpl.id, name: it.name, sort: i, imageId: img?.id } });
      }
      return tpl;
    },
    { timeout: 120_000 },
  );

  await grantXp(user.id, XP.createGame);
  return NextResponse.json({ id: t.id });
});
