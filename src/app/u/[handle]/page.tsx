import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { ReportButton } from "@/components/ReportButton";
import { levelInfo } from "@/lib/level";
import { listTournaments } from "@/lib/queries";
import { listQuizzes } from "@/lib/quizQueries";
import { listTierTemplates } from "@/lib/tierQueries";
import { TierCard } from "@/components/TierCard";
import { SOCIALS, socialHref, type SocialKey } from "@/lib/socials";
import { Avatar } from "@/components/Avatar";
import { TournamentCard } from "@/components/TournamentCard";
import { QuizCard } from "@/components/QuizCard";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ handle: string }> };

const load = (handle: string) =>
  prisma.user.findUnique({
    where: { handle: handle.toLowerCase() },
    select: { id: true, username: true, handle: true, avatarId: true, bio: true, socials: true, isPublic: true, xp: true, createdAt: true, bannedAt: true },
  });

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const u = await load((await params).handle);
  return { title: u ? u.username : "Profil" };
}

export default async function UserPage({ params }: P) {
  const [u, me] = await Promise.all([load((await params).handle), getUser()]);
  if (!u || (u.bannedAt && !me?.isAdmin)) notFound(); // askıdaki hesabın profili gizli
  const own = me?.id === u.id;
  const lv = levelInfo(u.xp);

  if (!u.isPublic && !own) {
    return (
      <section className="wrap" style={{ padding: "60px 0", textAlign: "center", display: "grid", gap: 12, justifyItems: "center" }}>
        <Avatar name={u.username} avatarId={u.avatarId} size={96} />
        <h1 style={{ fontSize: 32 }}>{u.username}</h1>
        <p className="muted">Bu profil gizli.</p>
      </section>
    );
  }

  const [tours, quizzes, tierT, plays, quizPlays] = await Promise.all([
    listTournaments({ authorId: u.id, sort: "populer", perPage: 60, viewerId: me?.id }),
    listQuizzes({ authorId: u.id, sort: "populer", perPage: 60, viewerId: me?.id }),
    listTierTemplates({ authorId: u.id, sort: "populer", perPage: 60, viewerId: me?.id }),
    prisma.play.count({ where: { userId: u.id } }),
    prisma.quizPlay.count({ where: { userId: u.id } }),
  ]);
  const socials = (u.socials as Record<string, string> | null) ?? {};
  const links = SOCIALS.filter(([k]) => socials[k]).map(([k, name]) => ({ k, name, v: socials[k], href: socialHref(k as SocialKey, socials[k]) }));
  const totalPlays = tours.cards.reduce((s, t) => s + t.playCount, 0) + quizzes.cards.reduce((s, q) => s + q.playCount, 0);

  return (
    <section className="wrap uprof">
      <div className="uhead">
        <Avatar name={u.username} avatarId={u.avatarId} size={120} />
        <div className="uinfo">
          <h1>{u.username}</h1>
          <div className="meta">
            <span className="lvchip" style={{ background: lv.badge.color }}>
              Seviye {lv.level} · {lv.badge.name}
            </span>
            <span>{u.xp.toLocaleString("tr-TR")} XP</span>
            <span>· Katılım: {u.createdAt.toLocaleDateString("tr-TR", { month: "long", year: "numeric" })}</span>
          </div>
          {u.bio && <p className="ubio">{u.bio}</p>}
          {me && !own && <ReportButton targetType="user" targetId={u.id} />}
          {links.length > 0 && (
            <div className="share">
              {links.map((l) =>
                l.href ? (
                  <a key={l.k} href={l.href} target="_blank" rel="noopener noreferrer nofollow">
                    {l.name}
                  </a>
                ) : (
                  <span key={l.k} className="soctxt">
                    {l.name}: {l.v}
                  </span>
                ),
              )}
            </div>
          )}
          {own && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link className="btn" href="/ayarlar">
                Profili düzenle
              </Link>
              {!u.isPublic && <span className="muted" style={{ alignSelf: "center" }}>Profilin gizli; bunu yalnızca sen görüyorsun.</span>}
            </div>
          )}
        </div>
        <div className="ustats">
          <div>
            <b>{tours.total + quizzes.total + tierT.total}</b>
            <span>oyun</span>
          </div>
          <div>
            <b>{totalPlays.toLocaleString("tr-TR")}</b>
            <span>oyunları oynandı</span>
          </div>
          <div>
            <b>{(plays + quizPlays).toLocaleString("tr-TR")}</b>
            <span>kez oynadı</span>
          </div>
        </div>
      </div>

      <h2 className="usec">Turnuvaları ({tours.total})</h2>
      <div className="cards">
        {tours.cards.length ? tours.cards.map((t) => <TournamentCard key={t.id} t={t} loggedIn={!!me} />) : <div className="empty">Henüz turnuvası yok.</div>}
      </div>
      <h2 className="usec">Testleri ({quizzes.total})</h2>
      <div className="cards">
        {quizzes.cards.length ? quizzes.cards.map((q) => <QuizCard key={q.id} q={q} loggedIn={!!me} />) : <div className="empty">Henüz testi yok.</div>}
      </div>
      <h2 className="usec">Tier listleri ({tierT.total})</h2>
      <div className="cards">
        {tierT.cards.length ? tierT.cards.map((t) => <TierCard key={t.id} t={t} loggedIn={!!me} />) : <div className="empty">Henüz tier listi yok.</div>}
      </div>
    </section>
  );
}
