import Link from "next/link";
import type { FaceItem } from "./Face";
import { Avatar } from "./Avatar";
import { Cover, compact } from "./TournamentCard";
import { LikeButton } from "./LikeButton";

export type TierCardData = {
  id: string;
  title: string;
  description: string;
  category: string;
  rankingCount: number;
  coverId: string | null;
  itemCount: number;
  author: string | null;
  authorAvatarId: string | null;
  preview: FaceItem[];
  likeCount?: number;
  liked?: boolean;
};

const TIER_STRIPE = ["#ff7f7f", "#ffbf7f", "#ffdf7f", "#ffff7f", "#bfff7f"];

export function TierCard({ t, extra, loggedIn = false }: { t: TierCardData; extra?: React.ReactNode; loggedIn?: boolean }) {
  return (
    <article className="tcard">
      <Link href={`/tierlist/${t.id}`} className="tc-img" aria-label={t.title}>
        <Cover t={t}>
          <span className="tstripe" aria-hidden="true">
            {TIER_STRIPE.map((c, i) => (
              <i key={c} style={{ background: c }}>
                {"SABCD"[i]}
              </i>
            ))}
          </span>
          <span className="tc-badges">
            <span className="chip qt tl">Tier list</span>
            <span className="chip">{t.itemCount} resim</span>
          </span>
          <span className="chip tc-plays" title={`${t.rankingCount} kayıtlı liste`}>
            ▤ {compact(t.rankingCount)} liste
          </span>
        </Cover>
      </Link>
      <div className="tc-body">
        <div className="tc-meta">
          <span className="tc-author">
            <Avatar name={t.author ?? "Seçmece"} avatarId={t.authorAvatarId} size={24} />
            {t.author ?? "Seçmece seçkisi"}
          </span>
          <Link href={`/tierlist?kat=${encodeURIComponent(t.category)}`} className="tc-cat">
            {t.category}
          </Link>
        </div>
        <h3>
          <Link href={`/tierlist/${t.id}`}>{t.title}</Link>
        </h3>
        {t.description && <p className="tc-desc">{t.description}</p>}
        <div className="tc-foot">
          <Link href={`/tierlist/${t.id}`} className="btn pri" style={{ minHeight: 36, fontSize: 14 }}>
            Listeni yap
          </Link>
          <Link href={`/tierlist/${t.id}/topluluk`} className="btn" style={{ minHeight: 36, fontSize: 14 }}>
            Topluluk
          </Link>
          {t.likeCount !== undefined && (
            <LikeButton id={t.id} url={`/api/tierlists/${t.id}/like`} initialLiked={!!t.liked} initialCount={t.likeCount} loggedIn={loggedIn} />
          )}
          {extra && <span className="tc-extra">{extra}</span>}
        </div>
      </div>
    </article>
  );
}
