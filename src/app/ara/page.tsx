import Link from "next/link";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { listTournaments } from "@/lib/queries";
import { listQuizzes } from "@/lib/quizQueries";
import { listTierTemplates } from "@/lib/tierQueries";
import { TournamentCard } from "@/components/TournamentCard";
import { QuizCard } from "@/components/QuizCard";
import { TierCard } from "@/components/TierCard";
import { Avatar } from "@/components/Avatar";
import { levelInfo } from "@/lib/level";

export const dynamic = "force-dynamic";

type SP = Promise<{ q?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SP }) {
  const q = (await searchParams).q?.trim();
  return { title: q ? `"${q}" araması` : "Ara" };
}

const PER = 8;

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const user = await getUser();

  if (!q) {
    return (
      <section className="wrap srch">
        <h1>Ara</h1>
        <SearchBox q="" />
        <p className="muted">Turnuva, test, tier list, oyun türü ya da kullanıcı adı yaz.</p>
      </section>
    );
  }

  const [tours, quizzes, tiers, users, games] = await Promise.all([
    listTournaments({ q, perPage: PER, viewerId: user?.id }),
    listQuizzes({ q, perPage: PER, viewerId: user?.id }),
    listTierTemplates({ q, perPage: PER, viewerId: user?.id }),
    prisma.user.findMany({
      where: {
        isPublic: true,
        bannedAt: null,
        handle: { not: null },
        OR: [{ username: { contains: q, mode: "insensitive" } }, { handle: { contains: q, mode: "insensitive" } }],
      },
      select: { username: true, handle: true, avatarId: true, xp: true, bio: true },
      orderBy: { xp: "desc" },
      take: 12,
    }),
    prisma.hLGame.findMany({
      where: { OR: [{ label: { contains: q, mode: "insensitive" } }, { question: { contains: q, mode: "insensitive" } }] },
      select: { slug: true, label: true, emoji: true, question: true },
      take: 8,
    }),
  ]);
  const total = tours.total + quizzes.total + tiers.total + users.length + games.length;

  return (
    <section className="wrap srch">
      <h1>&quot;{q}&quot; için sonuçlar</h1>
      <SearchBox q={q} />
      <p className="muted" style={{ margin: 0 }}>
        {total ? `${total} sonuç bulundu.` : "Hiçbir şey bulunamadı. Daha kısa ya da farklı bir kelime dene."}
      </p>

      {tours.total > 0 && (
        <Group title="Turnuvalar" count={tours.total} more={tours.total > PER ? `/turnuvalar?q=${encodeURIComponent(q)}` : undefined}>
          <div className="cards">
            {tours.cards.map((t) => (
              <TournamentCard key={t.id} t={t} loggedIn={!!user} />
            ))}
          </div>
        </Group>
      )}
      {quizzes.total > 0 && (
        <Group title="Testler" count={quizzes.total} more={quizzes.total > PER ? `/testler?q=${encodeURIComponent(q)}` : undefined}>
          <div className="cards">
            {quizzes.cards.map((x) => (
              <QuizCard key={x.id} q={x} loggedIn={!!user} />
            ))}
          </div>
        </Group>
      )}
      {tiers.total > 0 && (
        <Group title="Tier listler" count={tiers.total} more={tiers.total > PER ? `/tierlist?q=${encodeURIComponent(q)}` : undefined}>
          <div className="cards">
            {tiers.cards.map((t) => (
              <TierCard key={t.id} t={t} loggedIn={!!user} />
            ))}
          </div>
        </Group>
      )}
      {games.length > 0 && (
        <Group title="Yüksek mi Alçak mı" count={games.length}>
          <div className="srch-chips">
            {games.map((g) => (
              <Link key={g.slug} href={`/yuksek-alcak?tur=${g.slug}`}>
                <b>
                  {g.emoji} {g.label}
                </b>
                <span>{g.question}</span>
              </Link>
            ))}
          </div>
        </Group>
      )}
      {users.length > 0 && (
        <Group title="Kullanıcılar" count={users.length}>
          <div className="srch-users">
            {users.map((u) => (
              <Link key={u.handle} href={`/u/${u.handle}`}>
                <Avatar name={u.username} avatarId={u.avatarId} size={44} />
                <span>
                  <b>{u.username}</b>
                  <small>
                    @{u.handle} · Seviye {levelInfo(u.xp).level}
                  </small>
                </span>
              </Link>
            ))}
          </div>
        </Group>
      )}
    </section>
  );
}

function SearchBox({ q }: { q: string }) {
  return (
    <form className="search" action="/ara" method="get" role="search">
      <input name="q" type="search" defaultValue={q} placeholder="Ne arıyorsun?" aria-label="Ara" autoFocus={!q} maxLength={80} />
      <button type="submit">Ara</button>
    </form>
  );
}

function Group({ title, count, more, children }: { title: string; count: number; more?: string; children: React.ReactNode }) {
  return (
    <div className="srch-g">
      <h2>
        {title} <span className="muted">{count}</span>
        {more && (
          <Link href={more} className="srch-more">
            Tümünü gör →
          </Link>
        )}
      </h2>
      {children}
    </div>
  );
}
