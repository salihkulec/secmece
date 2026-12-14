"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, toast } from "@/lib/client";
import { levelInfo } from "@/lib/level";
import { Avatar } from "./Avatar";

export type MenuUser = { username: string; handle: string; avatarId: string | null; xp: number; checkedIn: boolean; isAdmin?: boolean; unread?: number };

function setTheme(t: "light" | "dark") {
  document.documentElement.dataset.theme = t;
  document.cookie = `theme=${t}; path=/; max-age=31536000; samesite=lax`;
}

export function ProfileMenu({ user, theme }: { user: MenuUser; theme: "light" | "dark" | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [xp, setXp] = useState(user.xp);
  const [checked, setChecked] = useState(user.checkedIn);
  const [mode, setMode] = useState<"light" | "dark">(theme ?? "light");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => setXp(user.xp), [user.xp]);
  useEffect(() => setChecked(user.checkedIn), [user.checkedIn]);
  useEffect(() => {
    // tema seçilmemişse sistemin temasını göster
    if (!theme) setMode(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }, [theme]);
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", click);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", click);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const lv = levelInfo(xp);

  const checkIn = async () => {
    try {
      const r = await api<{ xp: number }>("/api/me/checkin", {});
      setXp(r.xp);
      setChecked(true);
      toast("+10 XP! Yarın yine gel.");
      router.refresh();
    } catch (e) {
      toast((e as Error).message);
      setChecked(true);
    }
  };

  const logout = async () => {
    await api("/api/auth/logout", {});
    router.push("/");
    router.refresh();
  };

  const go = () => setOpen(false);

  return (
    <div className="pmenu" ref={box}>
      <button className="pm-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="Profil menüsü">
        <Avatar name={user.username} avatarId={user.avatarId} size={40} />
        <span className="pm-lv" style={{ background: lv.badge.color }}>{lv.level}</span>
      </button>
      {open && (
        <div className="pm-pop" role="menu">
          <div className="pm-head">
            <Avatar name={user.username} avatarId={user.avatarId} size={52} />
            <div>
              <b>
                {user.username}
                {user.isAdmin && <span className="admin-tag">Admin</span>}
              </b>
              <span>Seviye {lv.level}</span>
              <span style={{ color: lv.badge.color, fontWeight: 800 }}>{lv.badge.name}</span>
            </div>
          </div>
          <div className="pm-xp">
            <div className="pm-xpl">
              <span>{xp.toLocaleString("tr-TR")} XP</span>
              <span>{lv.to.toLocaleString("tr-TR")} XP</span>
            </div>
            <div className="bar3" aria-label={`Seviye ${lv.level + 1} için %${Math.floor(lv.progress * 100)}`}>
              <i style={{ width: `${Math.max(2, lv.progress * 100)}%` }} />
            </div>
            <span className="muted" style={{ fontSize: 12 }}>
              Seviye {lv.level + 1} için {(lv.to - xp).toLocaleString("tr-TR")} XP kaldı
            </span>
          </div>
          <button className={`pm-check${checked ? " done" : ""}`} onClick={checkIn} disabled={checked}>
            {checked ? "✓ Bugünkü ödül alındı" : "Günlük giriş +10 XP"}
          </button>
          <nav className="pm-links">
            {user.isAdmin && (
              <Link href="/admin" onClick={go} role="menuitem" className="pm-admin">
                🛡️ Admin paneli
              </Link>
            )}
            <Link href={`/u/${user.handle}`} onClick={go} role="menuitem">
              Profilim
            </Link>
            <Link href="/liderlik" onClick={go} role="menuitem">
              🏆 Liderlik tablosu
            </Link>
            <Link href="/gecmis" onClick={go} role="menuitem">
              Oynama geçmişi
            </Link>
            <Link href="/benim" onClick={go} role="menuitem">
              Turnuvalarım ve testlerim
            </Link>
            <Link href="/olustur" onClick={go} role="menuitem">
              Oyun oluştur
            </Link>
            <Link href="/ayarlar" onClick={go} role="menuitem">
              Ayarlar
            </Link>
          </nav>
          <div className="pm-theme">
            <span>Tema</span>
            <div className="seg" role="radiogroup" aria-label="Tema">
              {(["light", "dark"] as const).map((t) => (
                <button
                  key={t}
                  role="radio"
                  aria-checked={mode === t}
                  className={mode === t ? "on" : undefined}
                  onClick={() => {
                    setTheme(t);
                    setMode(t);
                  }}
                >
                  {t === "light" ? "Açık" : "Koyu"}
                </button>
              ))}
            </div>
          </div>
          <button className="pm-out" onClick={logout} role="menuitem">
            Çıkış yap
          </button>
        </div>
      )}
    </div>
  );
}
