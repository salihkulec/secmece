import Link from "next/link";
import { Face, type FaceItem } from "./Face";
import { Avatar } from "./Avatar";
import { LikeButton } from "./LikeButton";

export type CardData = {
  id: string;
  title: string;
  description: string;
  category: string;
  playCount: number;
  coverId: string | null;
  itemCount: number;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  author: string | null;
  authorAvatarId: string | null;
  preview: FaceItem[];
};

/** 10400 → "10,4 B", 1250000 → "1,3 Mn" */
export const compact = (n: number) =>
  n < 1000
    ? String(n)
    : n < 1_000_000
      ? `${(n / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} B`
      : `${(n / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} Mn`;

/** Kapak resmi varsa onu, yoksa ilk 4 seçenekten mozaik gösterir. */
export function Cover({ t, children }: { t: Pick<CardData, "coverId" | "preview">; children?: React.ReactNode }) {
  if (t.coverId) {
    return (
      <div className="mos cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/images/${t.coverId}`} alt="" loading="lazy" />
        {children}
      </div>
    );
  }
  return (
    <div className="mos">
      {t.preview.slice(0, 4).map((it, k) => (
        <div key={k}>
          <Face item={it} />
        </div>
      ))}
      {children}
    </div>
  );
}

const Trophy = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
    <path d="M7 3h10v4a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M10 14h4v3h-4zM7 21h10v-4H7z" fill="#ffd23f" stroke="#10131f" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

export function TournamentCard({ t, loggedIn = false, extra }: { t: CardData; loggedIn?: boolean; extra?: React.ReactNode }) {
  return (
    <article className="tcard">
      <Link href={`/t/${t.id}`} className="tc-img" aria-label={t.title}>
        <Cover t={t}>
          <span className="tc-badges">
            <span className="chip" title={`${t.itemCount} seçenek`}>
              <Trophy />
              {t.itemCount}
            </span>
          </span>
          <span className="chip tc-plays" title={`${t.playCount.toLocaleString("tr-TR")} oynama`}>
            ▶ {compact(t.playCount)}
          </span>
        </Cover>
      </Link>
      <div className="tc-body">
        <div className="tc-meta">
          <span className="tc-author">
            <Avatar name={t.author ?? "Seçmece"} avatarId={t.authorAvatarId} size={24} />
            {t.author ?? "Seçmece seçkisi"}
          </span>
          <Link href={`/turnuvalar?kat=${encodeURIComponent(t.category)}`} className="tc-cat">
            {t.category}
          </Link>
        </div>
        <h3>
          <Link href={`/t/${t.id}`}>{t.title}</Link>
        </h3>
        {t.description && <p className="tc-desc">{t.description}</p>}
        <div className="tc-foot">
          <LikeButton id={t.id} initialLiked={t.liked} initialCount={t.likeCount} loggedIn={loggedIn} />
          {extra && <span className="tc-extra">{extra}</span>}
          <Link href={`/t/${t.id}#yorumlar`} className="tc-com" aria-label={`${t.commentCount} yorum`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
            {t.commentCount}
          </Link>
        </div>
      </div>
    </article>
  );
}
