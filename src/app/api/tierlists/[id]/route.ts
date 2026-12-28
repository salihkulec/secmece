import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { canManage, requireUser } from "@/lib/auth";
import { decodeImage } from "@/lib/images";
import { tierTemplateSchema } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

async function own(id: string) {
  const user = await requireUser();
  const t = await prisma.tierTemplate.findUnique({ where: { id }, select: { authorId: true, coverId: true } });
  if (!t) throw new ApiError(404, "Tier list bulunamadı");
  if (!canManage(user, t.authorId)) throw new ApiError(403, "Bu tier list'i yalnızca oluşturan kişi değiştirebilir");
  return { ...t, user };
}

// Düzenleme: bilgiler, varsayılan satırlar ve seçenekler. Silinen seçenekler kayıtlı listelerde artık gösterilmez.
export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const cur = await own(id);
  const { user } = cur;
  const data = await body(req, tierTemplateSchema);
  const cover = data.cover ? decodeImage(data.cover, "Kapak", user) : null;
  const replaceCover = cover !== null || data.cover === null;

  const current = await prisma.tierItem.findMany({ where: { templateId: id }, select: { id: true, imageId: true } });
  const byId = new Map(current.map((c) => [c.id, c]));
  for (const it of data.items) if (it.id && !byId.has(it.id)) throw new ApiError(400, "Seçeneklerden biri bu tier list'e ait değil");
  const keep = new Set(data.items.map((it) => it.id).filter(Boolean));
  const removed = current.filter((c) => !keep.has(c.id));
  const decoded = data.items.map((it) =>
    it.image ? { ...decodeImage(it.image, `"${it.name}"`, user), ...(it.credit ? { credit: it.credit } : {}) } : null,
  );

  await prisma.$transaction(
    async (tx) => {
      const orphans: string[] = removed.map((r) => r.imageId).filter((x): x is string => !!x);
      const coverImg = cover ? await tx.image.create({ data: cover, select: { id: true } }) : null;
      if (replaceCover && cur.coverId) orphans.push(cur.coverId);
      await tx.tierTemplate.update({
        where: { id },
        data: {
          title: data.title,
          description: data.description,
          category: data.category,
          tiers: data.tiers,
          ...(replaceCover ? { coverId: coverImg?.id ?? null } : {}),
        },
      });
      if (removed.length) await tx.tierItem.deleteMany({ where: { id: { in: removed.map((r) => r.id) } } });
      for (const [i, it] of data.items.entries()) {
        const img = decoded[i] ? await tx.image.create({ data: decoded[i]!, select: { id: true } }) : null;
        if (it.id) {
          const old = byId.get(it.id)!;
          const replace = img !== null || it.image === null;
          if (replace && old.imageId) orphans.push(old.imageId);
          await tx.tierItem.update({ where: { id: it.id }, data: { name: it.name, sort: i, ...(replace ? { imageId: img?.id ?? null } : {}) } });
        } else {
          await tx.tierItem.create({ data: { templateId: id, name: it.name, sort: i, imageId: img?.id } });
        }
      }
      if (orphans.length) await tx.image.deleteMany({ where: { id: { in: orphans } } });
    },
    { timeout: 120_000 },
  );
  return NextResponse.json({ id });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const cur = await own(id);
  const imgs = await prisma.tierItem.findMany({ where: { templateId: id, imageId: { not: null } }, select: { imageId: true } });
  const ids = imgs.map((i) => i.imageId!);
  if (cur.coverId) ids.push(cur.coverId);
  await prisma.$transaction([prisma.tierTemplate.delete({ where: { id } }), prisma.image.deleteMany({ where: { id: { in: ids } } })]);
  return NextResponse.json({ ok: true });
});
