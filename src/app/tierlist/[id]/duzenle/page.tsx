import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { canManage, getUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/bracket";
import type { Credit } from "@/lib/credit";
import type { TierRow } from "@/lib/tier";
import { CreateForm } from "@/components/CreateForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tier list düzenle" };

export default async function EditTierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect(`/giris?next=/tierlist/${id}/duzenle`);
  const t = await prisma.tierTemplate.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      coverId: true,
      tiers: true,
      authorId: true,
      items: { orderBy: { sort: "asc" }, select: { id: true, name: true, color: true, imageId: true, image: { select: { credit: true } } } },
    },
  });
  if (!t) notFound();
  if (!canManage(user, t.authorId)) redirect(`/tierlist/${id}`);
  const initial = {
    id: t.id,
    title: t.title,
    description: t.description,
    category: t.category,
    coverId: t.coverId,
    tiers: t.tiers as TierRow[],
    items: t.items.map(({ image, ...it }) => ({ ...it, credit: (image?.credit as Credit | null) ?? null })),
  };
  return (
    <section className="wrap">
      <CreateForm categories={CATEGORIES} kind="tierlist" initial={initial} />
    </section>
  );
}
