import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { canManage, getUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/bracket";
import { QuizBuilder } from "@/components/QuizBuilder";

export const dynamic = "force-dynamic";
export const metadata = { title: "Testi düzenle" };

export default async function EditQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect(`/giris?next=/test/${id}/duzenle`);
  // Doğru cevaplar ve sonuç eşleşmeleri yalnızca testin sahibine gösterilir
  const q = await prisma.quiz.findUnique({
    where: { id },
    select: {
      id: true,
      type: true,
      title: true,
      description: true,
      category: true,
      coverId: true,
      authorId: true,
      results: { orderBy: { sort: "asc" }, select: { id: true, title: true, description: true, imageId: true, minScore: true } },
      questions: {
        orderBy: { sort: "asc" },
        select: {
          id: true,
          text: true,
          imageId: true,
          answers: { orderBy: { sort: "asc" }, select: { id: true, text: true, correct: true, resultId: true } },
        },
      },
    },
  });
  if (!q) notFound();
  if (!canManage(user, q.authorId)) redirect(`/test/${id}`);
  const { authorId: _a, ...initial } = q;
  return (
    <section className="wrap">
      <QuizBuilder categories={CATEGORIES} initial={initial} />
    </section>
  );
}
