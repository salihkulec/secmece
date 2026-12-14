import Link from "next/link";
import { getUser } from "@/lib/auth";
import { allTimeBoard, weeklyBoard, type Board } from "@/lib/leaderboard";
import { levelInfo } from "@/lib/level";
import { Avatar } from "@/components/Avatar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Liderlik tablosu" };

type SP = Promise<{ s?: string }>;
const MEDAL = ["🥇", "🥈", "🥉"];

export default async function LeaderboardPage({ searchParams }: { searchParams: SP }) {
  const [{ s }, user] = await Promise.all([searchParams, getUser()]);
  const weekly = s !== "tum";
  const board: Board = weekly ? await weeklyBoard(user?.id) : await allTimeBoard(user?.id);
  const inTop = !!user && board.rows.some((r) => r.id === user.id);

  return (
    <section className="wrap lb">
      <h1>🏆 Liderlik tablosu</h1>
      <p className="muted" style={{ margin: 0 }}>
        {weekly ? "Son 7 günde en çok XP kazananlar." : "Tüm zamanların en çok XP toplayan oyuncuları."} XP; oyun oynayarak, oyun oluşturarak, yorum
        yaparak ve her gün giriş yaparak kazanılır.
      </p>

      <nav className="hlmodes" aria-label="Sıralama">
        <Link href="/liderlik" className={weekly ? "on" : undefined}>
          Bu hafta
        </Link>
        <Link href="/liderlik?s=tum" className={!weekly ? "on" : undefined}>
          Tüm zamanlar
        </Link>
      </nav>

      {board.rows.length === 0 ? (
        <div className="empty">{weekly ? "Bu hafta henüz XP kazanılmadı. İlk sen ol!" : "Henüz kimse XP kazanmadı."}</div>
      ) : (
        <ol className="lb-list">
          {board.rows.map((r, i) => (
            <Row key={r.id} r={r} rank={i + 1} me={r.id === user?.id} />
          ))}
        </ol>
      )}

      {user && !inTop && board.myRank && (
        <div className="lb-me">
          <span className="muted">Senin sıran</span>
          <div className="lb-row me">
            <span className="lb-rank">{board.myRank}</span>
            <Avatar name={user.username} avatarId={user.avatarId} size={40} />
            <span className="lb-name">
              <b>{user.username}</b>
            </span>
            <span className="lb-xp">{(board.myXp ?? 0).toLocaleString("tr-TR")} XP</span>
          </div>
        </div>
      )}
      {!user && (
        <p className="muted">
          Sıralamaya girmek için <Link href="/giris?next=/liderlik">giriş yap</Link>.
        </p>
      )}
    </section>
  );
}

function Row({ r, rank, me }: { r: { username: string; handle: string | null; avatarId: string | null; isPublic: boolean; xp: number }; rank: number; me: boolean }) {
  const lv = levelInfo(r.xp);
  const inner = (
    <>
      <span className={`lb-rank${rank <= 3 ? " top" : ""}`}>{rank <= 3 ? MEDAL[rank - 1] : rank}</span>
      <Avatar name={r.username} avatarId={r.avatarId} size={40} />
      <span className="lb-name">
        <b>
          {r.username}
          {me && " (sen)"}
        </b>
        <span className="lvchip" style={{ background: lv.badge.color }}>
          Sv {lv.level} · {lv.badge.name}
        </span>
      </span>
      <span className="lb-xp">{r.xp.toLocaleString("tr-TR")} XP</span>
    </>
  );
  const cls = `lb-row${me ? " me" : ""}${rank <= 3 ? " podium" : ""}`;
  return (
    <li>
      {r.handle && r.isPublic ? (
        <Link className={cls} href={`/u/${r.handle}`}>
          {inner}
        </Link>
      ) : (
        <div className={cls}>{inner}</div>
      )}
    </li>
  );
}
