import { getUser } from "@/lib/auth";
import { QuizArt } from "@/components/QuizArt";
import Link from "next/link";
import { CATEGORIES } from "@/lib/bracket";
import { listQuizzes } from "@/lib/quizQueries";
import { QuizCard } from "@/components/QuizCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Testler" };

type SP = Promise<{ q?: string; kat?: string; tur?: string; sira?: string; sayfa?: string }>;

export default async function QuizzesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const kat = CATEGORIES.includes(sp.kat ?? "") ? sp.kat : undefined;
  const tur = sp.tur === "kisilik" ? "PERSONALITY" : sp.tur === "bilgi" ? "TRIVIA" : undefined;
  const sira = sp.sira === "yeni" ? "yeni" : sp.sira === "populer" ? "populer" : "trend";
  const page = Number(sp.sayfa) || 1;
  const user = await getUser();
  const { cards, total, pages } = await listQuizzes({ q, category: kat, type: tur, sort: sira, page, viewerId: user?.id });

  const href = (o: { kat?: string | null; tur?: string | null; sira?: string; sayfa?: number }) => {
    const p = new URLSearchParams();
    const k = o.kat === null ? undefined : (o.kat ?? kat);
    const t = o.tur === null ? undefined : (o.tur ?? sp.tur);
    if (q) p.set("q", q);
    if (k) p.set("kat", k);
    if (t === "kisilik" || t === "bilgi") p.set("tur", t);
    const so = o.sira ?? sira;
    if (so !== "trend") p.set("sira", so);
    if (o.sayfa && o.sayfa > 1) p.set("sayfa", String(o.sayfa));
    const s = p.toString();
    return s ? `/testler?${s}` : "/testler";
  };

  return (
    <>
      <section className="hero qhero">
        <div className="wrap">
          <div>
            <h1>Testler</h1>
            <p>Hangi Türk yemeği olduğunu öğren ya da bilgini sına. Sonunda seninle aynı sonucu alanların oranını gör.</p>
            <div className="acts">
              <Link className="btn yel" href="/test/olustur">
                Kendi testini oluştur
              </Link>
            </div>
          </div>
          <div className="bk">
            <QuizArt />
          </div>
        </div>
      </section>
      <div className="wrap">
        <div className="filters">
          <div className="chips">
            <Link href={href({ tur: null, sayfa: 1 })} className={!tur ? "on" : undefined}>
              Tüm testler
            </Link>
            <Link href={href({ tur: "kisilik", sayfa: 1 })} className={tur === "PERSONALITY" ? "on" : undefined}>
              Kişilik testleri
            </Link>
            <Link href={href({ tur: "bilgi", sayfa: 1 })} className={tur === "TRIVIA" ? "on" : undefined}>
              Bilgi testleri
            </Link>
          </div>
          <form className="search" action="/testler" method="get">
            {kat && <input type="hidden" name="kat" value={kat} />}
            {sp.tur && <input type="hidden" name="tur" value={sp.tur} />}
            <input name="q" type="search" defaultValue={q} placeholder="Test ara" aria-label="Test ara" />
            <button type="submit">Ara</button>
          </form>
        </div>
        <div className="chips" style={{ marginBottom: 14 }}>
          <Link href={href({ kat: null, sayfa: 1 })} className={!kat ? "on" : undefined}>
            Tüm kategoriler
          </Link>
          {CATEGORIES.map((c) => (
            <Link key={c} href={href({ kat: c, sayfa: 1 })} className={kat === c ? "on" : undefined}>
              {c}
            </Link>
          ))}
        </div>
        <div className="sorts">
          <Link href={href({ sira: "trend", sayfa: 1 })} className={sira === "trend" ? "on" : undefined} title="Son 7 günde en çok çözülenler">
            🔥 Trend
          </Link>
          <Link href={href({ sira: "yeni", sayfa: 1 })} className={sira === "yeni" ? "on" : undefined}>
            En son
          </Link>
          <Link href={href({ sira: "populer", sayfa: 1 })} className={sira === "populer" ? "on" : undefined}>
            Popüler
          </Link>
          <span className="muted" style={{ marginInlineStart: "auto", fontSize: 14 }}>
            {total} test
          </span>
        </div>
        <div className="cards">
          {cards.length ? (
            cards.map((c) => <QuizCard key={c.id} q={c} loggedIn={!!user} />)
          ) : (
            <div className="empty">
              Aramana uyan test yok. <Link href="/test/olustur">Yeni bir test oluştur</Link>.
            </div>
          )}
        </div>
        {pages > 1 && (
          <div className="pager">
            {page > 1 && <Link className="btn" href={href({ sayfa: page - 1 })}>← Önceki</Link>}
            <span className="muted" style={{ alignSelf: "center" }}>
              Sayfa {page} / {pages}
            </span>
            {page < pages && <Link className="btn" href={href({ sayfa: page + 1 })}>Sonraki →</Link>}
          </div>
        )}
      </div>
    </>
  );
}
