import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { ago } from "@/lib/time";
import { roundName } from "@/lib/bracket";
import { Face } from "@/components/Face";

export const dynamic = "force-dynamic";
export const metadata = { title: "Oynama geçmişi" };

type Entry = { at: Date; key: string; node: React.ReactNode };

export default async function HistoryPage() {
  const user = await getUser();
  if (!user) redirect("/giris?next=/gecmis");
  const [plays, quizPlays] = await Promise.all([
    prisma.play.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, size: true, order: true, createdAt: true, tournament: { select: { id: true, title: true } } },
    }),
    prisma.quizPlay.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        score: true,
        createdAt: true,
        quiz: { select: { id: true, title: true, type: true, _count: { select: { questions: true } } } },
        result: { select: { title: true, imageId: true } },
      },
    }),
  ]);
  const champIds = plays.map((p) => p.order[0]).filter(Boolean);
  const champs = await prisma.item.findMany({ where: { id: { in: champIds } }, select: { id: true, name: true, color: true, imageId: true } });
  const byId = new Map(champs.map((c) => [c.id, c]));

  const entries: Entry[] = [
    ...plays.map((p) => {
      const c = byId.get(p.order[0]);
      return {
        at: p.createdAt,
        key: p.id,
        node: (
          <>
            <span className="th">{c ? <Face item={c} /> : null}</span>
            <div>
              <span className="tag">Turnuva · {roundName(p.size)}</span>
              <b>
                <Link href={`/t/${p.tournament.id}`}>{p.tournament.title}</Link>
              </b>
              <span className="muted">Şampiyonun: {c?.name ?? "silinmiş seçenek"}</span>
            </div>
          </>
        ),
      };
    }),
    ...quizPlays.map((q) => ({
      at: q.createdAt,
      key: q.id,
      node: (
        <>
          <span className="th">
            {q.result.imageId ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="face" src={`/api/images/${q.result.imageId}`} alt="" />
            ) : (
              <Face item={{ name: q.result.title.slice(0, 1) }} />
            )}
          </span>
          <div>
            <span className="tag">{q.quiz.type === "TRIVIA" ? `Bilgi testi · ${q.score}/${q.quiz._count.questions}` : "Kişilik testi"}</span>
            <b>
              <Link href={`/test/${q.quiz.id}`}>{q.quiz.title}</Link>
            </b>
            <span className="muted">Sonucun: {q.result.title}</span>
          </div>
        </>
      ),
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <section className="wrap" style={{ paddingBlock: 30, maxWidth: 860 }}>
      <h1 style={{ fontSize: "clamp(28px,4vw,40px)", marginBottom: 16 }}>Oynama geçmişi</h1>
      {entries.length === 0 ? (
        <div className="empty">
          Henüz bir şey oynamadın. <Link href="/">Bir turnuva seç</Link> ya da <Link href="/testler">bir test çöz</Link>.
        </div>
      ) : (
        <ul className="hist">
          {entries.map((e) => (
            <li key={e.key}>
              {e.node}
              <span className="muted when">{ago(e.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
