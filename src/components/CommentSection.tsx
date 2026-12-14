"use client";

import Link from "next/link";
import { useState } from "react";
import { api, toast } from "@/lib/client";
import { ago } from "@/lib/time";
import { Avatar } from "./Avatar";
import { ReportButton } from "./ReportButton";

export type CommentRow = { id: string; body: string; createdAt: string; user: string; avatarId: string | null; mine: boolean; own?: boolean };

/** Yorum bölümü: turnuva ya da tier list gibi her içerikte kullanılabilir.
 *  postUrl: yorum gönderme adresi · loginNext: giriş sonrası dönülecek sayfa */
export function CommentSection({ postUrl, loginNext, loggedIn, initial }: { postUrl: string; loginNext: string; loggedIn: boolean; initial: CommentRow[] }) {
  const [list, setList] = useState<CommentRow[]>(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      const r = await api<{ comment: CommentRow }>(postUrl, { body: text });
      setList((l) => [r.comment, ...l]);
      setText("");
    } catch (err) {
      toast((err as Error).message);
    }
    setBusy(false);
  };
  const del = async (cid: string) => {
    try {
      await api(`/api/comments/${cid}`, undefined, "DELETE");
      setList((l) => l.filter((c) => c.id !== cid));
    } catch (err) {
      toast((err as Error).message);
    }
  };

  return (
    <section id="yorumlar" className="cm">
      <h2 style={{ fontSize: 22, marginBottom: 12 }}>Yorumlar {list.length > 0 && <span className="muted">({list.length})</span>}</h2>
      {loggedIn ? (
        <form onSubmit={send} className="cmform">
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={3} placeholder="Ne düşünüyorsun?" aria-label="Yorum" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="muted" style={{ fontSize: 13 }}>{text.length}/500</span>
            <button className="pri" disabled={busy || !text.trim()}>
              Gönder
            </button>
          </div>
        </form>
      ) : (
        <p className="muted">
          Yorum yazmak için <Link href={`/giris?next=${encodeURIComponent(loginNext)}`}>giriş yap</Link>.
        </p>
      )}
      {list.length === 0 && <p className="muted">Henüz yorum yok. İlk yorumu sen yaz!</p>}
      <ul className="cmlist">
        {list.map((c) => (
          <li key={c.id}>
            <Avatar name={c.user} avatarId={c.avatarId} size={36} />
            <div>
              <div className="cmh">
                <b>{c.user}</b>
                <span className="muted">{ago(c.createdAt)}</span>
                {c.mine && (
                  <button className="link" onClick={() => del(c.id)}>
                    Sil
                  </button>
                )}
                {loggedIn && !c.own && <ReportButton targetType="comment" targetId={c.id} compact />}
              </div>
              <p>{c.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
