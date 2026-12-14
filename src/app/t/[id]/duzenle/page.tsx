import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { canManage, getUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/bracket";
import { CreateForm } from "@/components/CreateForm";
import type { Credit } from "@/lib/credit";

export const dynamic = "force-dynamic";
export const metadata = { title: "Turnuvayı düzenle" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect(`/giris?next=/t/${id}/duzenle`);
  const t = await prisma.tournament.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      coverId: true,
      authorId: true,
      items: { orderBy: { sort: "asc" }, select: { id: true, name: true, color: true, imageId: true, image: { select: { credit: true } } } },
    },
  });
  if (!t) notFound();
  if (!canManage(user, t.authorId)) redirect(`/t/${id}`);
  const { authorId: _a, items, ...rest } = t;
  const initial = {
    ...rest,
    items: items.map(({ image, ...it }) => ({ ...it, credit: (image?.credit as Credit | null) ?? null })),
  };
  return (
    <section className="wrap">
      <CreateForm categories={CATEGORIES} initial={initial} />
    </section>
  );
}
