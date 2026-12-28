import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { duelImage, OG_SIZE } from "@/lib/og";

export const dynamic = "force-dynamic";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Turnuva önizlemesi";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await prisma.tournament.findUnique({
    where: { id },
    select: {
      title: true,
      playCount: true,
      items: { orderBy: [{ championships: "desc" }, { wins: "desc" }, { sort: "asc" }], take: 2, select: { name: true, imageId: true, color: true } },
      _count: { select: { items: true } },
    },
  });
  if (!t || t.items.length < 2) notFound();
  return duelImage({ title: t.title, kicker: `${t._count.items} seçenek, tek şampiyon`, left: t.items[0], right: t.items[1] });
}
