"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { ago } from "@/lib/time";
import { Avatar } from "./Avatar";

export type NotifyRow = {
  id: string;
  type: string;
  text: string;
  link: string;
  read: boolean;
  createdAt: string;
  actor: { username: string; avatarId: string | null } | null;
};

const ICON: Record<string, string> = { comment: "💬", like: "❤️", tierlist: "📊", milestone: "🎉", level: "⭐", moderation: "🖼️" };

export function NotifyIcon({ n }: { n: NotifyRow }) {
  return n.actor ? (
    <Avatar name={n.actor.username} avatarId={n.actor.avatarId} size={36} />
  ) : (
    <span className="nt-ic" aria-hidden="true">
      {ICON[n.type] ?? "🔔"}
    </span>
  );
}

export function NotifyBell({ initialUnread }: { initialUnread: number }) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [list, setList] = useState<NotifyRow[] | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();

  const refresh = useCallback(async () => {
    try {
      const r = await api<{ list: NotifyRow[]; unread: number }>("/api/notifications");
      setList(r.list);
      setUnread(r.unread);
      return r;
    } catch {
      return null;
    }
  }, []);

  // sayfa değişince ve dakikada bir okunmamış sayısını yenile
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 60_000);
    return () => clearInterval(id);
  }, [refresh]);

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

  const toggle = async () => {
    const o = !open;
    setOpen(o);
    if (!o) return;
    const r = await refresh();
    if (r && r.unread > 0) {
      // açınca okundu say; listede hâlâ "yeni" olarak işaretli görünsünler
      api("/api/notifications", {}).catch(() => {});
      setUnread(0);
    }
  };

  return (
    <div className="nbell" ref={box}>
      <button className="icon" onClick={toggle} aria-label={unread ? `Bildirimler, ${unread} yeni` : "Bildirimler"} aria-expanded={open} title="Bildirimler">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        {unread > 0 && <span className="nb-badge">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="nb-pop" role="dialog" aria-label="Bildirimler">
          <div className="nb-head">
            <b>Bildirimler</b>
            <Link href="/bildirimler">Tümü</Link>
          </div>
          {list === null ? (
            <div className="nb-empty muted">Yükleniyor…</div>
          ) : list.length === 0 ? (
            <div className="nb-empty muted">Henüz bildirim yok. Turnuvana yorum ya da beğeni gelince burada görünür.</div>
          ) : (
            <ul className="nb-list">
              {list.map((n) => (
                <li key={n.id} className={n.read ? undefined : "new"}>
                  <Link href={n.link}>
                    <NotifyIcon n={n} />
                    <span>
                      {n.text}
                      <small>{ago(n.createdAt)}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
