import { getUser } from "@/lib/auth";
import Link from "next/link";
import { CATEGORIES } from "@/lib/bracket";
import { listTierTemplates } from "@/lib/tierQueries";
import { TierCard } from "@/components/TierCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tier listler" };

type SP = Promise<{ q?: string; kat?: string; sira?: string; sayfa?: string }>;

export default async function TierListsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const kat = CATEGORIES.includes(sp.kat ?? "") ? sp.kat : undefined;
  const sira = sp.sira === "yeni" ? "yeni" : "populer";
  const page = Number(sp.sayfa) || 1;
  const user = await getUser();
  const { cards, total, pages } = await listTierTemplates({ q, category: kat, sort: sira, page, viewerId: user?.id });

  const href = (o: { kat?: string | null; sira?: string; sayfa?: number }) => {
    const p = new URLSearchParams();
    const k = o.kat === null ? undefined : (o.kat ?? kat);
    if (q) p.set("q", q);
    if (k) p.set("kat", k);
    if ((o.sira ?? sira) === "yeni") p.set("sira", "yeni");
    if (o.sayfa && o.sayfa > 1) p.set("sayfa", String(o.sayfa));
    const s = p.toString();
    return s ? `/tierlist?${s}` : "/tierlist";
  };

  return (
    <>
      <section className="hero thero">
        <div className="wrap">
          <div>
            <h1>Tier listler</h1>
            <p>Resimleri S&apos;den F&apos;ye sürükle, kendi sıralamanı yap, PNG olarak indir ya da kaydedip paylaş. Herkesin listesinden topluluk sıralaması çıkar.</p>
            <div className="acts">
              <Link className="btn yel" href="/tierlist/olustur">
                Tier list şablonu oluştur
              </Link>
            </div>
          </div>
          <div className="bk" aria-hidden="true">
            <div className="tdemo">
              {[
                ["S", "#ff7f7f", 4],
                ["A", "#ffbf7f", 3],
                ["B", "#ffdf7f", 5],
                ["C", "#ffff7f", 2],
                ["D", "#bfff7f", 3],
              ].map(([l, c, n]) => (
                <div key={l as string}>
                  <b style={{ background: c as string }}>{l}</b>
                  {Array.from({ length: n as number }, (_, i) => (
                    <i key={i} style={{ background: `hsl(${(i * 67 + (l as string).charCodeAt(0) * 13) % 360} 70% 55%)` }} />
                  ))}
                </div>
              ))}
            </div>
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
          <form className="search" action="/tierlist" method="get">
            {kat && <input type="hidden" name="kat" value={kat} />}
            <input name="q" type="search" defaultValue={q} placeholder="Tier list ara" aria-label="Tier list ara" />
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
          <span className="muted" style={{ marginInlineStart: "auto", fontSize: 14 }}>
            {total} tier list
          </span>
        </div>
        <div className="cards">
          {cards.length ? (
            cards.map((t) => <TierCard key={t.id} t={t} loggedIn={!!user} />)
          ) : (
            <div className="empty">
              Henüz tier list yok. <Link href="/tierlist/olustur">İlk şablonu sen oluştur</Link>.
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
