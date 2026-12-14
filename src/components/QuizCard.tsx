import Link from "next/link";
import { hueOf } from "@/lib/bracket";
import { QUIZ_TYPE_NAME } from "@/lib/quizMeta";
import { Avatar } from "./Avatar";
import { compact } from "./TournamentCard";
import { LikeButton } from "./LikeButton";

export type QuizCardData = {
  id: string;
  type: "PERSONALITY" | "TRIVIA";
  title: string;
  description: string;
  category: string;
  playCount: number;
  coverId: string | null;
  questionCount: number;
  author: string | null;
  authorAvatarId: string | null;
  likeCount?: number;
  liked?: boolean;
};

/** Kapak yoksa başlıktan renk türetilmiş, soru işaretli bir kapak çizilir. */
export function QuizCover({ q }: { q: Pick<QuizCardData, "coverId" | "title" | "type"> }) {
  if (q.coverId) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/api/images/${q.coverId}`} alt="" loading="lazy" className="qc-cover" />;
  }
  const h = hueOf(q.title);
  return (
    <div className="qc-cover qc-gen" style={{ background: `linear-gradient(135deg,hsl(${h} 80% 55%),hsl(${(h + 60) % 360} 80% 40%))` }} aria-hidden="true">
      <span>{q.type === "TRIVIA" ? "?" : "✦"}</span>
    </div>
  );
}

export function QuizCard({ q, extra, loggedIn = false }: { q: QuizCardData; extra?: React.ReactNode; loggedIn?: boolean }) {
  return (
    <article className="tcard">
      <Link href={`/test/${q.id}`} className="tc-img" aria-label={q.title}>
        <div className="mos cover">
          <QuizCover q={q} />
          <span className="tc-badges">
            <span className={`chip qt ${q.type === "TRIVIA" ? "tr" : "pe"}`}>{QUIZ_TYPE_NAME[q.type]}</span>
            <span className="chip">{q.questionCount} soru</span>
          </span>
          <span className="chip tc-plays">▶ {compact(q.playCount)}</span>
        </div>
      </Link>
      <div className="tc-body">
        <div className="tc-meta">
          <span className="tc-author">
            <Avatar name={q.author ?? "Seçmece"} avatarId={q.authorAvatarId} size={24} />
            {q.author ?? "Seçmece seçkisi"}
          </span>
          <Link href={`/testler?kat=${encodeURIComponent(q.category)}`} className="tc-cat">
            {q.category}
          </Link>
        </div>
        <h3>
          <Link href={`/test/${q.id}`}>{q.title}</Link>
        </h3>
        {q.description && <p className="tc-desc">{q.description}</p>}
        <div className="tc-foot">
          <Link href={`/test/${q.id}`} className="btn pri" style={{ minHeight: 36, fontSize: 14 }}>
            Teste başla
          </Link>
          {q.likeCount !== undefined && (
            <LikeButton id={q.id} url={`/api/quizzes/${q.id}/like`} initialLiked={!!q.liked} initialCount={q.likeCount} loggedIn={loggedIn} />
          )}
          {extra && <span className="tc-extra">{extra}</span>}
        </div>
      </div>
    </article>
  );
}
