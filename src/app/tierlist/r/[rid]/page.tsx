import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { canManage, getUser } from "@/lib/auth";
import { ago } from "@/lib/time";
import type { RankedRow, TierRow } from "@/lib/tier";
import { TierBoard } from "@/components/TierBoard";
import { Avatar } from "@/components/Avatar";
import { DeleteButton } from "@/components/DeleteButton";
import { ShareBar } from "@/components/DetailActions";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ rid: string }> };

const load = (rid: string) =>
  prisma.tierRanking.findUnique({
    where: { id: rid },
    select: {
      id: true,
      title: true,
      background: true,
      tiers: true,
      createdAt: true,
      userId: true,
      user: { select: { username: true, handle: true, avatarId: true } },
      template: { select: { id: true, title: true, tiers: true, items: { select: { id: true, name: true, color: true, imageId: true } } } },
    },
  });

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const r = await load((await params).rid);
  return { title: r ? `${r.title || `${r.user.username} listesi`} · ${r.template.title}` : "Tier list" };
}

export default async function RankingPage({ params }: P) {
  const { rid } = await params;
  const [r, me] = await Promise.all([load(rid), getUser()]);
  if (!r) notFound();
  const valid = new Set(r.template.items.map((i) => i.id));
  // şablondan sonradan silinmiş seçenekleri gösterme
  const rows = (r.tiers as RankedRow[]).map((t) => ({ ...t, items: t.items.filter((x) => valid.has(x)) }));
  const name = r.title || `${r.user.username} listesi`;

  return (
    <div className="wrap tpage">
      <div className="crumb">
        <Link href="/tierlist">Tier listler</Link>
        <span>›</span>
        <Link href={`/tierlist/${r.template.id}`}>{r.template.title}</Link>
      </div>
      <h1>{name}</h1>
      <div className="byline">
        <Avatar name={r.user.username} avatarId={r.user.avatarId} size={36} />
        <span>
          {r.user.handle ? (
            <Link href={`/u/${r.user.handle}`}>
              <b>{r.user.username}</b>
            </Link>
          ) : (
            <b>{r.user.username}</b>
          )}
          <span className="muted"> · {ago(r.createdAt)}</span>
        </span>
      </div>
      <div className="dacts">
        <Link className="btn pri" href={`/tierlist/${r.template.id}`}>
          Kendi listeni yap
        </Link>
        <Link className="btn" href={`/tierlist/${r.template.id}/topluluk`}>
          Topluluk sıralaması
        </Link>
        {canManage(me, r.userId) && <DeleteButton id={r.id} url={`/api/tierlists/rankings/${r.id}`} redirectTo={`/tierlist/${r.template.id}`} />}
      </div>
      <ShareBar title={`${name} · ${r.template.title}`} path={`/tierlist/r/${r.id}`} />
      <TierBoard
        templateId={r.template.id}
        title={name}
        items={r.template.items}
        defaultTiers={r.template.tiers as TierRow[]}
        loggedIn={false}
        readOnly
        initialRows={rows}
        initialBackground={r.background}
      />
    </div>
  );
}
