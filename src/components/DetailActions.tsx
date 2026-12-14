"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, toast } from "@/lib/client";

export function BookmarkButton({ id, initial, loggedIn }: { id: string; initial: boolean; loggedIn: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const click = async () => {
    if (!loggedIn) return router.push(`/giris?next=/t/${id}`);
    setBusy(true);
    try {
      const r = await api<{ saved: boolean }>(`/api/tournaments/${id}/bookmark`, {});
      setSaved(r.saved);
      toast(r.saved ? "Turnuvalarım'a kaydedildi" : "Kayıt kaldırıldı");
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
  };
  return (
    <button onClick={click} disabled={busy} aria-pressed={saved} className={saved ? "yel" : undefined}>
      {saved ? "★ Kaydedildi" : "☆ Kaydet"}
    </button>
  );
}

export function ShareBar({ title, path }: { title: string; path: string }) {
  const [url, setUrl] = useState(path);
  useEffect(() => setUrl(window.location.origin + path), [path]);
  const enc = encodeURIComponent;
  const text = `${title} · Seçmece'de oyna`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("Bağlantı kopyalandı");
    } catch {
      toast("Kopyalanamadı");
    }
  };
  return (
    <div className="share">
      <span className="muted">Paylaş:</span>
      <a href={`https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`} target="_blank" rel="noopener noreferrer">
        X
      </a>
      <a href={`https://wa.me/?text=${enc(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener noreferrer">
        Facebook
      </a>
      <button onClick={copy}>Bağlantıyı kopyala</button>
    </div>
  );
}
