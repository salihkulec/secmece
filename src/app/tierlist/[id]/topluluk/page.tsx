import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ago } from "@/lib/time";
import { communityTiers, type RankedRow, type TierRow } from "@/lib/tier";
import { TierBoard } from "@/components/TierBoard";
import { Avatar } from "@/components/Avatar";
import { CommentSection, type CommentRow } from "@/components/CommentSection";
import { canManage, getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P) {
  const t = await prisma.tierTemplate.findUnique({ where: { id: (await params).id }, select: { title: true } });
  return { title: t ? `${t.title} · Topluluk sıralaması` : "Topluluk sıralaması" };
}

export default async function CommunityPage({ params }: P) {
  const { id } = await params;
  const t = await prisma.tierTemplate.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      tiers: true,
      items: { select: { id: true, name: true, color: true, imageId: true } },
      // topluluk hesabı için en fazla son 2000 liste
      rankings: { orderBy: { createdAt: "desc" }, take: 2000, select: { tiers: true } },
    },
  });
  if (!t) notFound();
  const [recent, user] = await Promise.all([
    prisma.tierRanking.findMany({
      where: { templateId: id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, title: true, createdAt: true, user: { select: { username: true, avatarId: true } } },
    }),
    getUser(),
  ]);
  const author = await prisma.tierTemplate.findUnique({ where: { id }, select: { authorId: true } });
  const rawComments = await prisma.comment.findMany({
    where: { tierTemplateId: id },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, body: true, createdAt: true, userId: true, user: { select: { username: true, avatarId: true } } },
  });
  const comments: CommentRow[] = rawComments.map((c) => ({
    id: c.id,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    user: c.user.username,
    avatarId: c.user.avatarId,
    mine: canManage(user, c.userId) || canManage(user, author?.authorId),
    own: !!user && user.id === c.userId,
  }));

  const rows = communityTiers(t.tiers as TierRow[], t.rankings.map((r) => ({ tiers: r.tiers as RankedRow[] })));
  const votes = new Map(rows.flatMap((r) => r.items.map((x) => [x.id, x.votes] as const)));
  const items = t.items.filter((i) => votes.has(i.id)).map((i) => ({ ...i, votes: votes.get(i.id) }));

  return (
    <div className="wrap tpage">
      <div className="crumb">
        <Link href="/tierlist">Tier listler</Link>
        <span>›</span>
        <Link href={`/tierlist/${t.id}`}>{t.title}</Link>
      </div>
      <h1>Topluluk sıralaması</h1>
      <p className="ddesc">
        {t.rankings.length.toLocaleString("tr-TR")} kayıtlı listenin ortalaması. Her listede bir resmin satırı en üst 1, en alt 0 puan alır; ortalama puan bu
        şablonun satırlarına yerleştirilir. Üzerine gelince kaç listede yer aldığını görürsün.
      </p>
      <div className="dacts">
        <Link className="btn pri" href={`/tierlist/${t.id}`}>
          Kendi listeni yap
        </Link>
      </div>
      {items.length ? (
        <TierBoard
          templateId={t.id}
          title={`${t.title} · Topluluk`}
          items={items}
          defaultTiers={t.tiers as TierRow[]}
          loggedIn={false}
          readOnly
          initialRows={rows.map((r) => ({ label: r.label, color: r.color, items: r.items.map((x) => x.id) }))}
        />
      ) : (
        <div className="empty">Henüz kaydedilmiş liste yok. İlk listeyi sen kaydet!</div>
      )}

      {recent.length > 0 && (
        <section>
          <h2 style={{ fontSize: 22, marginBottom: 10 }}>Son kaydedilen listeler</h2>
          <ul className="rlist">
            {recent.map((r) => (
              <li key={r.id}>
                <Link href={`/tierlist/r/${r.id}`}>
                  <Avatar name={r.user.username} avatarId={r.user.avatarId} size={32} />
                  <span>
                    <b>{r.title || `${r.user.username} listesi`}</b>
                    <span className="muted">
                      {r.user.username} · {ago(r.createdAt)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CommentSection postUrl={`/api/tierlists/${t.id}/comments`} loginNext={`/tierlist/${t.id}/topluluk`} loggedIn={!!user} initial={comments} />
    </div>
  );
}
