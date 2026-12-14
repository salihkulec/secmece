import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { listTournaments } from "@/lib/queries";
import { TournamentCard } from "@/components/TournamentCard";
import { DeleteButton } from "@/components/DeleteButton";
import { QuizCard } from "@/components/QuizCard";
import { listQuizzes } from "@/lib/quizQueries";
import { listTierTemplates } from "@/lib/tierQueries";
import { TierCard } from "@/components/TierCard";
import { prisma } from "@/lib/db";
import { ago } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Turnuvalarım" };

export default async function MinePage() {
  const user = await getUser();
  if (!user) redirect("/giris?next=/benim");
  const [mine, saved, quizzes, tiers, myRanks] = await Promise.all([
    listTournaments({ authorId: user.id, sort: "yeni", perPage: 200, viewerId: user.id }),
    listTournaments({ bookmarkedBy: user.id, sort: "yeni", perPage: 200, viewerId: user.id }),
    listQuizzes({ authorId: user.id, sort: "yeni", perPage: 200, viewerId: user.id }),
    listTierTemplates({ authorId: user.id, sort: "yeni", perPage: 200, viewerId: user.id }),
    prisma.tierRanking.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, title: true, createdAt: true, template: { select: { title: true } } },
    }),
  ]);
  return (
    <section className="wrap" style={{ paddingTop: 30 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
        <h1 style={{ fontSize: "clamp(28px,4vw,40px)", flex: 1 }}>Turnuvalarım</h1>
        <Link className="btn pri" href="/olustur">
          Oyun oluştur
        </Link>
      </div>
      <div className="cards">
        {mine.cards.length ? (
          mine.cards.map((t) => (
            <TournamentCard
              key={t.id}
              t={t}
              loggedIn
              extra={
                <>
                  <Link className="btn" href={`/t/${t.id}/duzenle`}>
                    Düzenle
                  </Link>
                  <DeleteButton id={t.id} />
                </>
              }
            />
          ))
        ) : (
          <div className="empty">
            Henüz turnuva oluşturmadın. <Link href="/olustur">İlkini oluştur</Link>.
          </div>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", margin: "10px 0 16px" }}>
        <h2 style={{ fontSize: 26, flex: 1 }}>Testlerim</h2>
        <Link className="btn" href="/test/olustur">
          Yeni test
        </Link>
      </div>
      <div className="cards">
        {quizzes.cards.length ? (
          quizzes.cards.map((q) => (
            <QuizCard loggedIn
              key={q.id}
              q={q}
              extra={
                <>
                  <Link className="btn" href={`/test/${q.id}/duzenle`}>
                    Düzenle
                  </Link>
                  <DeleteButton id={q.id} url={`/api/quizzes/${q.id}`} />
                </>
              }
            />
          ))
        ) : (
          <div className="empty">
            Henüz test oluşturmadın. <Link href="/test/olustur">İlkini oluştur</Link>.
          </div>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", margin: "10px 0 16px" }}>
        <h2 style={{ fontSize: 26, flex: 1 }}>Tier list şablonlarım</h2>
        <Link className="btn" href="/tierlist/olustur">
          Yeni tier list
        </Link>
      </div>
      <div className="cards">
        {tiers.cards.length ? (
          tiers.cards.map((t) => (
            <TierCard loggedIn
              key={t.id}
              t={t}
              extra={
                <>
                  <Link className="btn" href={`/tierlist/${t.id}/duzenle`}>
                    Düzenle
                  </Link>
                  <DeleteButton id={t.id} url={`/api/tierlists/${t.id}`} />
                </>
              }
            />
          ))
        ) : (
          <div className="empty">
            Henüz tier list şablonu oluşturmadın. <Link href="/tierlist/olustur">İlkini oluştur</Link>.
          </div>
        )}
      </div>
      {myRanks.length > 0 && (
        <>
          <h2 style={{ fontSize: 26, margin: "10px 0 16px" }}>Yaptığım tier listler</h2>
          <ul className="rlist" style={{ marginBottom: 30 }}>
            {myRanks.map((r) => (
              <li key={r.id}>
                <Link href={`/tierlist/r/${r.id}`}>
                  <span>
                    <b>{r.title || r.template.title}</b>
                    <span className="muted">
                      {r.template.title} · {ago(r.createdAt)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2 style={{ fontSize: 26, margin: "10px 0 16px" }}>Kaydettiklerim</h2>
      <div className="cards">
        {saved.cards.length ? (
          saved.cards.map((t) => <TournamentCard key={t.id} t={t} loggedIn />)
        ) : (
          <div className="empty">Kaydettiğin turnuva yok. Bir turnuvanın sayfasındaki ☆ Kaydet düğmesini kullan.</div>
        )}
      </div>
    </section>
  );
}
