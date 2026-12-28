import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { duelImage, OG_SIZE } from "@/lib/og";

export const dynamic = "force-dynamic";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Tier list önizlemesi";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await prisma.tierTemplate.findUnique({
    where: { id },
    select: { title: true, items: { orderBy: { sort: "asc" }, take: 2, select: { name: true, imageId: true, color: true } }, _count: { select: { items: true } } },
  });
  if (!t || t.items.length < 2) notFound();
  return duelImage({ title: t.title, kicker: `Tier list · ${t._count.items} seçeneği sırala`, left: t.items[0], right: t.items[1] });
}
