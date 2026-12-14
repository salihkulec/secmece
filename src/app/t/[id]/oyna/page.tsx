import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { Player, type Mode } from "@/components/Player";
import type { Credit } from "@/lib/credit";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ mod?: string }> };

const MODE_PARAM: Record<string, Mode> = { agac: "bracket", "o-mu-bu-mu": "koth", kor: "blind", tierlist: "tier" };

const load = (id: string) =>
  prisma.tournament.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      coverId: true,
      playCount: true,
      author: { select: { username: true, handle: true, avatarId: true, xp: true, bio: true } },
      items: { orderBy: { sort: "asc" }, select: { id: true, name: true, color: true, imageId: true, image: { select: { credit: true } } } },
    },
  });

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = await load((await params).id);
  return { title: t?.title ?? "Turnuva" };
}

export default async function PlayPage({ params, searchParams }: P) {
  const [t, { mod }] = await Promise.all([load((await params).id), searchParams]);
  if (!t) notFound();
  const { items, ...info } = t;
  return (
    <section className="wrap pwrap">
      <Player t={info} initialMode={MODE_PARAM[mod ?? ""] ?? "bracket"} items={items.map(({ image, ...it }) => ({ ...it, credit: (image?.credit as Credit | null) ?? null }))} />
    </section>
  );
}
