import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { canManage, getUser } from "@/lib/auth";
import { DeleteButton } from "@/components/DeleteButton";
import { ReportButton } from "@/components/ReportButton";
import { LikeButton } from "@/components/LikeButton";
import { ago } from "@/lib/time";
import type { Credit } from "@/lib/credit";
import type { TierRow } from "@/lib/tier";
import { TierBoard } from "@/components/TierBoard";
import { PhotoCredits } from "@/components/PhotoCredits";
import { Avatar } from "@/components/Avatar";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = await prisma.tierTemplate.findUnique({ where: { id: (await params).id }, select: { title: true, description: true } });
  return { title: t ? `${t.title} · Tier list` : "Tier list", description: t?.description || undefined };
}

export default async function TierTemplatePage({ params }: P) {
  const { id } = await params;
  const [t, user] = await Promise.all([
    prisma.tierTemplate.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        tiers: true,
        rankingCount: true,
        createdAt: true,
        authorId: true,
        _count: { select: { likes: true } },
        author: { select: { username: true, handle: true, avatarId: true } },
        items: { orderBy: { sort: "asc" }, select: { id: true, name: true, color: true, imageId: true, image: { select: { credit: true } } } },
        rankings: {
          orderBy: { createdAt: "desc" },
          take: 6,
          select: { id: true, title: true, createdAt: true, user: { select: { username: true, avatarId: true } } },
        },
      },
    }),
    getUser(),
  ]);
  if (!t) notFound();
  const liked = user ? await prisma.tierLike.count({ where: { userId: user.id, templateId: id } }) : 0;
  const items = t.items.map(({ image: _i, ...it }) => it);

  return (
    <div className="wrap tpage">
      <div className="crumb">
        <Link href="/tierlist">Tier listler</Link>
        <span>›</span>
        <Link href={`/tierlist?kat=${encodeURIComponent(t.category)}`}>{t.category}</Link>
      </div>
      <h1>{t.title}</h1>
      {t.description && <p className="ddesc">{t.description}</p>}
      <div className="byline">
        <Avatar name={t.author?.username ?? "Seçmece"} avatarId={t.author?.avatarId} size={36} />
        <span>
          {t.author ? (
            <>
              Hazırlayan{" "}
              {t.author.handle ? (
                <Link href={`/u/${t.author.handle}`}>
                  <b>{t.author.username}</b>
                </Link>
              ) : (
                <b>{t.author.username}</b>
              )}
            </>
          ) : (
            <b>Seçmece seçkisi</b>
          )}
          <span className="muted">
            {" "}
            · {t.items.length} resim · {t.rankingCount.toLocaleString("tr-TR")} kayıtlı liste · {ago(t.createdAt)}
          </span>
        </span>
      </div>
      <div className="dacts">
        <Link className="btn" href={`/tierlist/${t.id}/topluluk`}>
          Topluluk sıralaması
        </Link>
        <LikeButton id={t.id} url={`/api/tierlists/${t.id}/like`} initialLiked={liked > 0} initialCount={t._count.likes} loggedIn={!!user} />
        {user && user.id !== t.authorId && <ReportButton targetType="tierlist" targetId={t.id} />}
        {canManage(user, t.authorId) && (
          <>
            <Link className="btn" href={`/tierlist/${t.id}/duzenle`}>
              Şablonu düzenle
            </Link>
            <DeleteButton
              id={t.id}
              url={`/api/tierlists/${t.id}`}
              redirectTo="/tierlist"
              label={user?.isAdmin && user.id !== t.authorId ? "Sil (admin)" : "Sil"}
            />
          </>
        )}
      </div>

      <TierBoard templateId={t.id} title={t.title} items={items} defaultTiers={t.tiers as TierRow[]} loggedIn={!!user} />

      <section className="thow">
        <h2>Nasıl yapılır?</h2>
        <ol>
          <li>Satır adlarına tıklayıp istediğin gibi değiştir; ⚙ ile renk seç, satır ekle ya da sil.</li>
          <li>Resimleri sürükleyip satırlara bırak.</li>
          <li>“Kaydet” ile listeni başlık vererek kaydet ve bağlantısını paylaş ya da PNG olarak indir.</li>
        </ol>
      </section>

      <PhotoCredits items={t.items.map((i) => ({ name: i.name, credit: (i.image?.credit as Credit | null) ?? null }))} />

      {t.rankings.length > 0 && (
        <section>
          <div className="qb-h" style={{ marginBottom: 10 }}>
            <h2 style={{ fontSize: 22 }}>Son kaydedilen listeler</h2>
            <Link href={`/tierlist/${t.id}/topluluk`} style={{ marginInlineStart: "auto" }}>
              Tümü ve topluluk sıralaması →
            </Link>
          </div>
          <ul className="rlist">
            {t.rankings.map((r) => (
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
    </div>
  );
}
