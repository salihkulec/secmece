import Link from "next/link";
import { listTournaments } from "@/lib/queries";
import { CATEGORIES } from "@/lib/bracket";
import { BracketArt } from "@/components/BracketArt";
import { TournamentCard } from "@/components/TournamentCard";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Turnuvalar" };

type SP = Promise<{ q?: string; kat?: string; sira?: string; sayfa?: string }>;

export default async function TournamentsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const kat = CATEGORIES.includes(sp.kat ?? "") ? sp.kat : undefined;
  const sira = sp.sira === "yeni" ? "yeni" : sp.sira === "begeni" ? "begeni" : "populer";
  const page = Number(sp.sayfa) || 1;
  const user = await getUser();
  const { cards, pages, total } = await listTournaments({ q, category: kat, sort: sira, page, viewerId: user?.id });

  const href = (o: { kat?: string | null; sira?: string; sayfa?: number }) => {
    const p = new URLSearchParams();
    const k = o.kat === null ? undefined : (o.kat ?? kat);
    if (q) p.set("q", q);
    if (k) p.set("kat", k);
    const so = o.sira ?? sira;
    if (so !== "populer") p.set("sira", so);
    if (o.sayfa && o.sayfa > 1) p.set("sayfa", String(o.sayfa));
    const s = p.toString();
    return s ? `/turnuvalar?${s}` : "/turnuvalar";
  };

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Turnuvalar</h1>
            <p>
              Her turda iki seçenek karşılaşır, seçtiğin bir üst tura çıkar. Sonunda tek bir kazanan kalır; herkesin
              oylarıyla oluşan sıralamayı görürsün.
            </p>
            <div className="acts">
              <Link className="btn yel" href="/rastgele" prefetch={false}>
                Rastgele turnuva oyna
              </Link>
              <Link className="btn" href="/olustur">
                Oyun oluştur
              </Link>
            </div>
          </div>
          <div className="bk">
            <BracketArt />
          </div>
        </div>
      </section>
      <div className="wrap">
        <div className="filters">
          <div className="chips">
            <Link href={href({ kat: null, sayfa: 1 })} className={!kat ? "on" : undefined}>
              Tümü
            </Link>
            {CATEGORIES.map((c) => (
              <Link key={c} href={href({ kat: c, sayfa: 1 })} className={kat === c ? "on" : undefined}>
                {c}
              </Link>
            ))}
          </div>
          <form className="search" action="/turnuvalar" method="get">
            {kat && <input type="hidden" name="kat" value={kat} />}
            <input name="q" type="search" defaultValue={q} placeholder="Turnuva ara" aria-label="Turnuva ara" />
            <button type="submit">Ara</button>
          </form>
        </div>
        <div className="sorts">
          <Link href={href({ sira: "populer", sayfa: 1 })} className={sira === "populer" ? "on" : undefined}>
            Popüler
          </Link>
          <Link href={href({ sira: "yeni", sayfa: 1 })} className={sira === "yeni" ? "on" : undefined}>
            En yeni
          </Link>
          <Link href={href({ sira: "begeni", sayfa: 1 })} className={sira === "begeni" ? "on" : undefined}>
            En çok beğenilen
          </Link>
          <span className="muted" style={{ marginInlineStart: "auto", fontSize: 14 }}>
            {total} turnuva
          </span>
        </div>
        <div className="cards">
          {cards.length ? (
            cards.map((t) => <TournamentCard key={t.id} t={t} loggedIn={!!user} />)
          ) : (
            <div className="empty">
              Aramana uyan turnuva yok. <Link href="/olustur">Yeni bir tane oluştur</Link>.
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
