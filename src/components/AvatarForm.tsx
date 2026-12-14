"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, shrinkImage, toast } from "@/lib/client";
import { Avatar } from "./Avatar";

export function AvatarForm({ username, avatarId }: { username: string; avatarId: string | null }) {
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(null);
  const [current, setCurrent] = useState(avatarId);
  const [busy, setBusy] = useState(false);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    const img = await shrinkImage(f, 256, 1);
    if (!img) return toast("Resim okunamadı");
    setPreview(img);
  };

  const save = async (image: string | null) => {
    setBusy(true);
    try {
      const r = await api<{ avatarId: string | null }>("/api/me/avatar", { image });
      setCurrent(r.avatarId);
      setPreview(null);
      toast(image ? "Profil fotoğrafı güncellendi" : "Profil fotoğrafı kaldırıldı");
      router.refresh();
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="avform">
      <Avatar name={username} avatarId={current} src={preview ?? undefined} size={120} />
      <div style={{ display: "grid", gap: 10 }}>
        <h2>{username}</h2>
        <span className="muted" style={{ fontSize: 14 }}>
          Fotoğraf ortadan kare kırpılır ve 256×256 piksele küçültülür.
        </span>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <label className="btn">
            {current || preview ? "Fotoğrafı değiştir" : "Fotoğraf yükle"}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                pick(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {preview && (
            <>
              <button className="pri" disabled={busy} onClick={() => save(preview)}>
                Kaydet
              </button>
              <button disabled={busy} onClick={() => setPreview(null)}>
                Vazgeç
              </button>
            </>
          )}
          {!preview && current && (
            <button disabled={busy} onClick={() => save(null)}>
              Fotoğrafı kaldır
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
