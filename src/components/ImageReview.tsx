"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, toast } from "@/lib/client";

export type PendingImage = { id: string; name: string; where: string; by: string };

/** Onay bekleyen resimler: tıklayınca seçim değişir; hepsi seçili başlar */
export function ImageReview({ images }: { images: PendingImage[] }) {
  const router = useRouter();
  const [off, setOff] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const picked = images.filter((x) => !off.has(x.id)).map((x) => x.id);

  const act = async (action: "approve" | "reject") => {
    setBusy(true);
    try {
      const r = await api<{ count: number }>("/api/admin/images", { ids: picked, action });
      toast(`${r.count} resim ${action === "approve" ? "onaylandı" : "reddedildi"}`);
      setOff(new Set());
      router.refresh();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const toggle = (id: string) =>
    setOff((s) => {
      const n = new Set(s);
      if (!n.delete(id)) n.add(id);
      return n;
    });

  return (
    <>
      <div className="rv-bar">
        <b>{picked.length} resim seçili</b>
        <button onClick={() => setOff(picked.length ? new Set(images.map((x) => x.id)) : new Set())}>{picked.length ? "Seçimi temizle" : "Hepsini seç"}</button>
        <button className="pri" disabled={busy || !picked.length} onClick={() => act("approve")}>
          Seçilenleri onayla
        </button>
        <button className="danger" disabled={busy || !picked.length} onClick={() => act("reject")}>
          Seçilenleri reddet
        </button>
      </div>
      <div className="rv-grid">
        {images.map((x) => (
          <button key={x.id} className={`rv${off.has(x.id) ? "" : " on"}`} aria-pressed={!off.has(x.id)} onClick={() => toggle(x.id)}>
            <span className="rv-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/images/${x.id}`} alt={x.name} loading="lazy" />
            </span>
            <b>{x.name}</b>
            <small>{x.where}</small>
            <small>{x.by}</small>
          </button>
        ))}
      </div>
    </>
  );
}
