import Link from "next/link";
import { HigherLower } from "@/components/HigherLower";
import { getUser } from "@/lib/auth";
import { listHLGames } from "@/lib/hlQueries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yüksek mi Alçak mı" };

type SP = Promise<{ tur?: string }>;

export default async function HLPage({ searchParams }: { searchParams: SP }) {
  const [{ tur }, modes, user] = await Promise.all([searchParams, listHLGames(), getUser()]);
  const playable = modes.filter((m) => m.items.length >= 2);
  const mode = playable.find((m) => m.slug === tur) ?? playable[0];

  if (!mode) {
    return (
      <section className="wrap hl">
        <h1>Yüksek mi Alçak mı</h1>
        <p className="muted">Henüz oyun türü yok.</p>
        {user?.isAdmin ? (
          <Link className="btn pri" href="/admin/yuksek-alcak/yeni">
            İlk türü ekle
          </Link>
        ) : (
          <p className="muted">Hazır türleri yüklemek için: npm run db:seed</p>
        )}
      </section>
    );
  }

  return (
    <section className="wrap hl">
      <nav className="hlmodes" aria-label="Oyun türü">
        {playable.map((m) => (
          <Link
            key={m.id}
            href={m.id === playable[0].id ? "/yuksek-alcak" : `/yuksek-alcak?tur=${m.slug}`}
            className={m.id === mode.id ? "on" : undefined}
            aria-current={m.id === mode.id ? "page" : undefined}
            scroll={false}
          >
            {m.emoji && <span aria-hidden="true">{m.emoji} </span>}
            {m.label}
          </Link>
        ))}
      </nav>
      {user?.isAdmin && (
        <div className="hl-admin">
          <Link className="btn" href={`/admin/yuksek-alcak/${mode.id}`}>
            Bu türü düzenle
          </Link>
          <Link className="btn" href="/admin/yuksek-alcak/yeni">
            + Yeni tür
          </Link>
        </div>
      )}
      <HigherLower key={`${mode.id}-${mode.updatedAt.getTime()}`} mode={mode} />
    </section>
  );
}
