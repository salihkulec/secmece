import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { QuizPlayer } from "@/components/QuizPlayer";
import { QuizCard } from "@/components/QuizCard";
import { LikeButton } from "@/components/LikeButton";
import { listQuizzes } from "@/lib/quizQueries";
import { canManage, getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const q = await prisma.quiz.findUnique({ where: { id: (await params).id }, select: { title: true, description: true } });
  return { title: q?.title ?? "Test", description: q?.description || undefined };
}

export default async function QuizPage({ params }: P) {
  const { id } = await params;
  const user = await getUser();
  // Doğru cevaplar ve cevap-sonuç eşleşmeleri tarayıcıya gönderilmez; sonuç sunucuda hesaplanır.
  const q = await prisma.quiz.findUnique({
    where: { id },
    select: {
      id: true,
      type: true,
      title: true,
      description: true,
      category: true,
      playCount: true,
      coverId: true,
      authorId: true,
      author: { select: { username: true } },
      questions: {
        orderBy: { sort: "asc" },
        select: { id: true, text: true, imageId: true, answers: { orderBy: { sort: "asc" }, select: { id: true, text: true } } },
      },
      _count: { select: { results: true, likes: true } },
    },
  });
  if (!q) notFound();
  const [liked, similar] = await Promise.all([
    user ? prisma.quizLike.count({ where: { userId: user.id, quizId: id } }) : Promise.resolve(0),
    listQuizzes({ category: q.category, excludeId: id, perPage: 6, viewerId: user?.id }),
  ]);
  return (
    <section className="wrap">
      <QuizPlayer
        quiz={{
          id: q.id,
          type: q.type,
          title: q.title,
          description: q.description,
          category: q.category,
          playCount: q.playCount,
          coverId: q.coverId,
          author: q.author?.username ?? null,
          resultCount: q._count.results,
        }}
        isOwner={canManage(user, q.authorId)}
        canReport={!!user && user.id !== q.authorId}
        questions={q.questions}
      />

      <div className="qlike">
        <LikeButton id={q.id} url={`/api/quizzes/${q.id}/like`} initialLiked={liked > 0} initialCount={q._count.likes} loggedIn={!!user} big />
        <span className="muted">Bu testi beğendin mi? Beğenin sahibine bildirim gider.</span>
      </div>

      {similar.cards.length > 0 && (
        <section className="qsimilar">
          <h2>Benzer testler</h2>
          <div className="cards">
            {similar.cards.map((c) => (
              <QuizCard key={c.id} q={c} loggedIn={!!user} />
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
