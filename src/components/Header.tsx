"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ProfileMenu, type MenuUser } from "./ProfileMenu";
import { NotifyBell } from "./NotifyBell";

const LINKS = [
  ["/", "Keşfet"],
  ["/turnuvalar", "Turnuvalar"],
  ["/testler", "Testler"],
  ["/tierlist", "Tier listler"],
] as const;

// "Oyunlar" menüsü
export const GAMES = [
  ["/yuksek-alcak", "Yüksek mi Alçak mı", "⬆️", "Hangisi daha fazla? Bildikçe seri uzar."],
  ["/sayi-tahmin", "Sayı Tahmini", "🔢", "Sayıyı tahmin et, yaklaştıkça puan al."],
  ["/kelime", "Kelime", "🔤", "5 harfli kelimeyi 6 denemede bul."],
  ["/parti", "Parti", "🎉", "Arkadaşlarınla kodla aynı testi oyna."],
  ["/cografya", "Coğrafya", "🌍", "Başkent, ülke ve kıta bilgini test et."],
] as const;

const isOn = (href: string, path: string) =>
  href === "/" ? path === "/" : href === "/testler" ? path === "/testler" || /^\/test\/(?!olustur)/.test(path) : href === "/olustur"
          ? path === "/olustur" || path === "/test/olustur" || path === "/tierlist/olustur"
          : href === "/tierlist"
            ? path.startsWith("/tierlist") && path !== "/tierlist/olustur"
            : href === "/turnuvalar"
              ? path === "/turnuvalar" || (path.startsWith("/t/") && !path.endsWith("/duzenle"))
              : path.startsWith(href);

export function Header({ user, theme }: { user: MenuUser | null; theme: "light" | "dark" | null }) {
  const path = usePathname();
  const [menu, setMenu] = useState(false); // telefonda açılır menü
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    if (!menu) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [menu]);
  return (
    <header className="top">
      <div className="wrap bar">
        <Link className="logo" href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-96.png" alt="" width={40} height={40} />
          Seçmece
        </Link>
        <nav className={`main${menu ? " open" : ""}`} id="ana-menu">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className={isOn(href, path) ? "on" : undefined}>
              {label}
            </Link>
          ))}
          <GamesMenu path={path} />
          {/* telefonda oyunlar açılır menü yerine düz liste */}
          <div className="mgames">
            <span className="mg-title">Oyunlar</span>
            {GAMES.map(([href, label, emoji]) => (
              <Link key={href} href={href} className={path.startsWith(href) ? "on" : undefined}>
                <span aria-hidden="true">{emoji}</span> {label}
              </Link>
            ))}
          </div>
          <Link href="/olustur" className={`mcreate${isOn("/olustur", path) ? " on" : ""}`}>
            Oyun oluştur
          </Link>
          {!user && (
            <div className="mauth">
              <Link className="btn" href={`/giris?next=${encodeURIComponent(path)}`}>
                Giriş
              </Link>
              <Link className="btn pri" href={`/kayit?next=${encodeURIComponent(path)}`}>
                Kayıt ol
              </Link>
            </div>
          )}
        </nav>
        <div className="acct">
          <HeaderSearch />
          {user ? (
            <>
              <NotifyBell initialUnread={user.unread ?? 0} />
              <ProfileMenu user={user} theme={theme} />
            </>
          ) : (
            <span className="dauth">
              <Link className="btn" href={`/giris?next=${encodeURIComponent(path)}`}>
                Giriş
              </Link>
              <Link className="btn pri" href={`/kayit?next=${encodeURIComponent(path)}`}>
                Kayıt ol
              </Link>
            </span>
          )}
          <button className="icon burger" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="ana-menu" aria-label={menu ? "Menüyü kapat" : "Menüyü aç"}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              {menu ? (
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}

function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="hsearch" ref={box}>
      <button className="icon" onClick={() => setOpen((o) => !o)} aria-label="Ara" aria-expanded={open} title="Ara">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <form
          className="hsearch-pop"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const v = q.trim();
            if (v) router.push(`/ara?q=${encodeURIComponent(v)}`);
          }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Turnuva, test, tier list, kullanıcı…" aria-label="Ara" autoFocus maxLength={80} />
          <button type="submit" className="pri">
            Ara
          </button>
        </form>
      )}
    </div>
  );
}

function GamesMenu({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const on = GAMES.some(([href]) => path.startsWith(href));
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="gmenu" ref={box}>
      <button className={`gm-btn${on ? " on" : ""}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true">
        Oyunlar <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="gm-pop" role="menu">
          {GAMES.map(([href, label, emoji, desc]) => (
            <Link key={href} href={href} role="menuitem" className={path.startsWith(href) ? "on" : undefined}>
              <span className="gm-ic" aria-hidden="true">
                {emoji}
              </span>
              <span>
                <b>{label}</b>
                <small>{desc}</small>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
