import Link from "next/link";
import { redirect } from "next/navigation";
import { listTournaments, trendTournaments } from "@/lib/queries";
import { listQuizzes } from "@/lib/quizQueries";
import { listTierTemplates } from "@/lib/tierQueries";
import { BracketArt } from "@/components/BracketArt";
import { DailyDuel } from "@/components/DailyDuel";
import { HomeGames } from "@/components/HomeGames";
import { TournamentCard } from "@/components/TournamentCard";
import { QuizCard } from "@/components/QuizCard";
import { TierCard } from "@/components/TierCard";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dailyDuel, duelNo } from "@/lib/duel";
import { readVoter } from "@/lib/voter";
import { dayNumber } from "@/lib/words";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | undefined>>;

export default async function Home({ searchParams }: { searchParams: SP }) {
  // eski turnuva listesi bağlantıları (/?kat=…, /?q=…) yeni sayfaya gider
  const sp = await searchParams;
  const keep = new URLSearchParams();
  for (const k of ["q", "kat", "sira", "sayfa"]) if (sp[k]) keep.set(k, sp[k]!);
  if (keep.toString()) redirect(`/turnuvalar?${keep.toString()}`);

  const user = await getUser();
  const [trend, fresh, quizzes, tiers, counts, duel] = await Promise.all([
    trendTournaments(8, user?.id),
    listTournaments({ sort: "yeni", perPage: 4, viewerId: user?.id }),
    listQuizzes({ sort: "trend", perPage: 4, viewerId: user?.id }),
    listTierTemplates({ sort: "populer", perPage: 4, viewerId: user?.id }),
    Promise.all([prisma.tournament.count(), prisma.quiz.count(), prisma.tierTemplate.count(), prisma.play.count()]),
    // kapışma hazırlanamazsa ana sayfa yine açılsın
    readVoter()
      .then(dailyDuel)
      .catch((e) => {
        console.error("Günün Kapışması yüklenemedi:", (e as Error).message);
        return null;
      }),
  ]);
  const freshCards = fresh.cards.filter((c) => !trend.some((t) => t.id === c.id));
  const day = duelNo(dayNumber());

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Seç, sırala, tahmin et</h1>
            <p>
              İkiden birini seçtiğin turnuvalar, kişilik ve bilgi testleri, tier listler ve günlük oyunlar. Oyna, kendi oyununu oluştur, arkadaşlarınla
              partide yarış.
            </p>
            <div className="acts">
              <Link className="btn yel" href="/rastgele" prefetch={false}>
                Rastgele turnuva oyna
              </Link>
              <Link className="btn" href="/olustur">
                Oyun oluştur
              </Link>
            </div>
            <div className="hstats">
              <span>
                <b>{counts[0].toLocaleString("tr-TR")}</b> turnuva
              </span>
              <span>
                <b>{counts[1].toLocaleString("tr-TR")}</b> test
              </span>
              <span>
                <b>{counts[2].toLocaleString("tr-TR")}</b> tier list
              </span>
              <span>
                <b>{counts[3].toLocaleString("tr-TR")}</b> oynanma
              </span>
            </div>
          </div>
          {duel ? (
            <DailyDuel initial={duel} />
          ) : (
            <div className="bk">
              <BracketArt />
            </div>
          )}
        </div>
      </section>

      <div className="wrap home">
        <HomeGames day={day} />

        <Shelf title="🔥 Trend turnuvalar" more="/turnuvalar" moreText="Tüm turnuvalar">
          {trend.length ? (
            trend.map((t) => <TournamentCard key={t.id} t={t} loggedIn={!!user} />)
          ) : (
            <div className="empty">
              Henüz turnuva yok. <Link href="/olustur">İlkini sen oluştur</Link>.
            </div>
          )}
        </Shelf>

        {quizzes.cards.length > 0 && (
          <Shelf title="🧠 Popüler testler" more="/testler" moreText="Tüm testler">
            {quizzes.cards.map((q) => (
              <QuizCard key={q.id} q={q} loggedIn={!!user} />
            ))}
          </Shelf>
        )}

        {tiers.cards.length > 0 && (
          <Shelf title="📊 Tier listler" more="/tierlist" moreText="Tüm tier listler">
            {tiers.cards.map((t) => (
              <TierCard key={t.id} t={t} loggedIn={!!user} />
            ))}
          </Shelf>
        )}

        {freshCards.length > 0 && (
          <Shelf title="✨ Yeni eklenen turnuvalar" more="/turnuvalar?sira=yeni" moreText="Hepsi">
            {freshCards.map((t) => (
              <TournamentCard key={t.id} t={t} loggedIn={!!user} />
            ))}
          </Shelf>
        )}

        <div className="hcta">
          <div>
            <h2>Kendi oyununu oluştur</h2>
            <p className="muted" style={{ margin: 0 }}>
              Turnuva, kişilik ya da bilgi testi veya tier list şablonu. Resim eklemeye üşenirsen Vikipedi&apos;den otomatik bulunur.
            </p>
          </div>
          <Link className="btn pri big" href="/olustur">
            Oyun oluştur
          </Link>
        </div>
      </div>
    </>
  );
}

function Shelf({ title, more, moreText, children }: { title: string; more: string; moreText: string; children: React.ReactNode }) {
  return (
    <section className="shelf">
      <h2>
        {title}
        <Link href={more}>{moreText} →</Link>
      </h2>
      <div className="cards">{children}</div>
    </section>
  );
}
