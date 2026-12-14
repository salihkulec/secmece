import { NumberQuiz } from "@/components/NumberQuiz";
import { listHLGames } from "@/lib/hlQueries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sayı Tahmini" };

export default async function NumberQuizPage() {
  const games = (await listHLGames()).filter((g) => g.items.length >= 3).map(({ id: _i, sort: _s, updatedAt: _u, ...g }) => g);
  return (
    <section className="wrap hl">
      <h1>Sayı Tahmini</h1>
      {games.length ? <NumberQuiz games={games} /> : <p className="muted">Henüz soru yok. Hazır soruları yüklemek için: npm run db:seed</p>}
    </section>
  );
}
