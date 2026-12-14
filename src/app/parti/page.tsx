import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { PartyLobbyForms } from "@/components/PartyForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Parti" };

export default async function PartyHome() {
  const user = await getUser();
  const quizzes = user
    ? await prisma.quiz.findMany({
        where: { type: "TRIVIA", questions: { some: {} } },
        orderBy: [{ playCount: "desc" }, { createdAt: "desc" }],
        take: 100,
        select: { id: true, title: true, _count: { select: { questions: true } } },
      })
    : [];
  return (
    <section className="wrap hl">
      <h1>🎉 Parti</h1>
      <p className="muted" style={{ margin: 0, maxWidth: "56ch" }}>
        Arkadaşlarınla aynı bilgi testini aynı anda oyna. Herkes kendi telefonundan ya da bilgisayarından kodla katılır; hızlı ve doğru cevap
        daha çok puan getirir, her sorudan sonra puan tablosu çıkar.
      </p>
      <PartyLobbyForms loggedIn={!!user} username={user?.username ?? ""} quizzes={quizzes.map((q) => ({ id: q.id, title: q.title, count: q._count.questions }))} />
    </section>
  );
}
