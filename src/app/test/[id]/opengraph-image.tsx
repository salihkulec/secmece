import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { duelImage, OG_SIZE } from "@/lib/og";

export const dynamic = "force-dynamic";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Test önizlemesi";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = await prisma.quiz.findUnique({
    where: { id },
    select: { title: true, type: true, coverId: true, results: { orderBy: { sort: "asc" }, take: 2, select: { title: true, imageId: true } }, _count: { select: { questions: true } } },
  });
  if (!q) notFound();
  const trivia = q.type === "TRIVIA";
  const [a, b] = q.results;
  return duelImage({
    title: q.title,
    kicker: `${trivia ? "Bilgi testi" : "Kişilik testi"} · ${q._count.questions} soru`,
    left: trivia || !a ? { name: "Biliyorum", color: "#c81f35", imageId: q.coverId } : { name: a.title, imageId: a.imageId },
    right: trivia || !b ? { name: "Emin misin?", color: "#1733c4" } : { name: b.title, imageId: b.imageId },
  });
}
