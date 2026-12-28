import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { canManage, requireUser } from "@/lib/auth";
import { decodeImage } from "@/lib/images";
import { tournamentSchema } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

async function ownTournament(id: string) {
  const user = await requireUser();
  const t = await prisma.tournament.findUnique({ where: { id }, select: { authorId: true, coverId: true } });
  if (!t) throw new ApiError(404, "Turnuva bulunamadı");
  if (!canManage(user, t.authorId)) throw new ApiError(403, "Bu turnuvayı yalnızca oluşturan kişi değiştirebilir");
  return { ...t, user };
}

// Düzenleme: başlık, açıklama, kategori ve seçenekler (ad, resim, ekleme, silme, sıra)
export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const own = await ownTournament(id);
  const { user } = own;
  const data = await body(req, tournamentSchema);
  const cover = data.cover ? decodeImage(data.cover, "Kapak", user) : null;
  const replaceCover = cover !== null || data.cover === null;

  const current = await prisma.item.findMany({ where: { tournamentId: id }, select: { id: true, imageId: true } });
  const byId = new Map(current.map((c) => [c.id, c]));
  for (const it of data.items) {
    if (it.id && !byId.has(it.id)) throw new ApiError(400, "Seçeneklerden biri bu turnuvaya ait değil");
  }
  const keep = new Set(data.items.map((it) => it.id).filter(Boolean));
  const removed = current.filter((c) => !keep.has(c.id));

  // Resimleri işlem başlamadan doğrula (hatalı resimde hiçbir şey değişmesin)
  const decoded = data.items.map((it) =>
    it.image ? { ...decodeImage(it.image, `"${it.name}"`, user), ...(it.credit ? { credit: it.credit } : {}) } : null,
  );

  await prisma.$transaction(
    async (tx) => {
      const coverImg = cover ? await tx.image.create({ data: cover, select: { id: true } }) : null;
      await tx.tournament.update({
        where: { id },
        data: {
          title: data.title,
          description: data.description,
          category: data.category,
          ...(replaceCover ? { coverId: coverImg?.id ?? null } : {}),
        },
      });
      const orphanImages: string[] = removed.map((r) => r.imageId).filter((x): x is string => !!x);
      if (replaceCover && own.coverId) orphanImages.push(own.coverId);
      if (removed.length) await tx.item.deleteMany({ where: { id: { in: removed.map((r) => r.id) } } });

      for (const [i, it] of data.items.entries()) {
        const img = decoded[i] ? await tx.image.create({ data: decoded[i]!, select: { id: true } }) : null;
        if (it.id) {
          const old = byId.get(it.id)!;
          const replaceImage = img !== null || it.image === null;
          if (replaceImage && old.imageId) orphanImages.push(old.imageId);
          await tx.item.update({
            where: { id: it.id },
            data: { name: it.name, sort: i, ...(replaceImage ? { imageId: img?.id ?? null } : {}) },
          });
        } else {
          await tx.item.create({ data: { tournamentId: id, name: it.name, sort: i, imageId: img?.id } });
        }
      }
      if (orphanImages.length) await tx.image.deleteMany({ where: { id: { in: orphanImages } } });
    },
    { timeout: 120_000 },
  );

  return NextResponse.json({ id });
});

// Silme: seçenekler, oynamalar, yorumlar zincirleme silinir; resimler elle silinir.
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const own = await ownTournament(id);
  const imgs = await prisma.item.findMany({ where: { tournamentId: id, imageId: { not: null } }, select: { imageId: true } });
  const ids = imgs.map((i) => i.imageId!);
  if (own.coverId) ids.push(own.coverId);
  await prisma.$transaction([
    prisma.tournament.delete({ where: { id } }),
    prisma.image.deleteMany({ where: { id: { in: ids } } }),
  ]);
  return NextResponse.json({ ok: true });
});
