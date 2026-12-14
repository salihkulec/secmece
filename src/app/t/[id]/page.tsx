import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { canManage, getUser } from "@/lib/auth";
import { DeleteButton } from "@/components/DeleteButton";
import { ReportButton } from "@/components/ReportButton";
import { listTournaments } from "@/lib/queries";
import { rankItems } from "@/lib/ranking";
import { ago } from "@/lib/time";
import { Avatar } from "@/components/Avatar";
import { Cover } from "@/components/TournamentCard";
import { LikeButton } from "@/components/LikeButton";
import { PhotoCredits } from "@/components/PhotoCredits";
import type { Credit } from "@/lib/credit";
import { DetailTabs } from "@/components/DetailTabs";
import { BookmarkButton, ShareBar } from "@/components/DetailActions";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = await prisma.tournament.findUnique({ where: { id: (await params).id }, select: { title: true, description: true } });
  return { title: t?.title ?? "Turnuva", description: t?.description || undefined };
}

export default async function TournamentPage({ params }: P) {
  const { id } = await params;
  const user = await getUser();
  const t = await prisma.tournament.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      playCount: true,
      createdAt: true,
      coverId: true,
      authorId: true,
      author: { select: { username: true, avatarId: true } },
      items: { select: { id: true, name: true, color: true, imageId: true, wins: true, matches: true, championships: true, image: { select: { credit: true } } } },
      comments: {
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { id: true, body: true, createdAt: true, userId: true, user: { select: { username: true, avatarId: true } } },
      },
      _count: { select: { comments: true, likes: true } },
    },
  });
  if (!t) notFound();

  const [saved, liked, similar] = await Promise.all([
    user ? prisma.bookmark.count({ where: { userId: user.id, tournamentId: id } }) : Promise.resolve(0),
    user ? prisma.like.count({ where: { userId: user.id, tournamentId: id } }) : Promise.resolve(0),
    listTournaments({ category: t.category, excludeId: id, perPage: 6, viewerId: user?.id }),
  ]);

  const ranking = rankItems(t.items, t.playCount).map((r) => ({
    id: r.id,
    name: r.name,
    color: r.color,
    imageId: r.imageId,
    rank: r.rank,
    winRate: r.winRate,
    champRate: r.champRate,
    matches: r.matches,
  }));
  const comments = t.comments.map((c) => ({
    id: c.id,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    user: c.user.username,
    avatarId: c.user.avatarId,
    mine: canManage(user, c.userId) || canManage(user, t.authorId),
    own: !!user && user.id === c.userId,
  }));

  return (
    <div className="wrap detail">
      <div className="dmain">
        <div className="crumb">
          <Link href={`/turnuvalar?kat=${encodeURIComponent(t.category)}`}>{t.category}</Link>
          <span>›</span>
          <span>{t.playCount.toLocaleString("tr-TR")} oynama</span>
          <span className="sp" />
          <span>{ago(t.createdAt)}</span>
        </div>
        {t.coverId && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="dcover" src={`/api/images/${t.coverId}`} alt="" />
        )}
        <h1>{t.title}</h1>
        <div className="dacts">
          <Link className="btn pri" href={`/t/${t.id}/oyna`}>
            ▶ Oyna
          </Link>
          <LikeButton id={t.id} initialLiked={liked > 0} initialCount={t._count.likes} loggedIn={!!user} big />
          <BookmarkButton id={t.id} initial={saved > 0} loggedIn={!!user} />
          {canManage(user, t.authorId) && (
            <>
              <Link className="btn" href={`/t/${t.id}/duzenle`}>
                Düzenle
              </Link>
              <DeleteButton id={t.id} redirectTo="/" label={user?.isAdmin && user.id !== t.authorId ? "Sil (admin)" : "Sil"} />
            </>
          )}
          <a className="btn" href={`/api/tournaments/${t.id}/csv`} download>
            Sıralamayı indir (CSV)
          </a>
          {user && user.id !== t.authorId && <ReportButton targetType="tournament" targetId={t.id} />}
        </div>
        {t.description && <p className="ddesc">{t.description}</p>}
        <div className="byline">
          <Avatar name={t.author?.username ?? "Seçmece"} avatarId={t.author?.avatarId} size={40} />
          <span>
            {t.author ? (
              <>
                Oluşturan <b>{t.author.username}</b>
              </>
            ) : (
              <b>Seçmece seçkisi</b>
            )}
            <span className="muted"> · {t.items.length} seçenek</span>
          </span>
        </div>
        <ShareBar title={t.title} path={`/t/${t.id}`} />
        <PhotoCredits items={t.items.map((i) => ({ name: i.name, credit: (i.image?.credit as Credit | null) ?? null }))} />
        <DetailTabs id={t.id} ranking={ranking} comments={comments} commentCount={t._count.comments} loggedIn={!!user} spoiler={!!user?.spoilerBlur} />
      </div>

      <aside className="dside">
        <Link className="btn pri bigplay" href={`/t/${t.id}/oyna`}>
          ▶ Oyna
        </Link>
        <h2>Benzer turnuvalar</h2>
        {similar.cards.length === 0 && <p className="muted">Bu kategoride başka turnuva yok.</p>}
        {similar.cards.map((s) => (
          <Link key={s.id} href={`/t/${s.id}`} className="mini">
            <Cover t={s}>
              <span className="pc">{s.playCount.toLocaleString("tr-TR")} oynama</span>
            </Cover>
            <b>{s.title}</b>
            <span className="muted">{s.category}</span>
          </Link>
        ))}
      </aside>
    </div>
  );
}
