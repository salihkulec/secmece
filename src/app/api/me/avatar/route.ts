import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { body, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { decodeImage } from "@/lib/images";
import { avatarSchema } from "@/lib/schemas";

// Profil fotoğrafı yükle (image: data URL) ya da kaldır (image: null)
export const POST = route(async (req) => {
  const user = await requireUser();
  const { image } = await body(req, avatarSchema);
  const img = image ? decodeImage(image, "Profil fotoğrafı", user) : null;

  const avatarId = await prisma.$transaction(async (tx) => {
    const created = img ? await tx.image.create({ data: img, select: { id: true } }) : null;
    await tx.user.update({ where: { id: user.id }, data: { avatarId: created?.id ?? null } });
    if (user.avatarId) await tx.image.deleteMany({ where: { id: user.avatarId } });
    return created?.id ?? null;
  });

  return NextResponse.json({ avatarId });
});
