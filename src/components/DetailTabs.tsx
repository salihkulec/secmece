"use client";

import { ReportButton } from "./ReportButton";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api, toast } from "@/lib/client";
import { ago } from "@/lib/time";
import { Face } from "./Face";
import { Avatar } from "./Avatar";

type Row = { id: string; name: string; color: string | null; imageId: string | null; rank: number; winRate: number; champRate: number; matches: number };
type Comment = { id: string; body: string; createdAt: string; user: string; avatarId: string | null; mine: boolean; own?: boolean };

const pct = (x: number) => `%${(x * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`;

export function DetailTabs({
  id,
  ranking,
  comments,
  commentCount,
  loggedIn,
  spoiler = false,
}: {
  id: string;
  ranking: Row[];
  comments: Comment[];
  commentCount: number;
  loggedIn: boolean;
  spoiler?: boolean;
}) {
  const [tab, setTab] = useState<"rank" | "comments">("rank");
  const [list, setList] = useState(comments);
  const [count, setCount] = useState(commentCount);
  // karttaki yorum simgesinden #yorumlar ile gelindiyse yorumlar sekmesini aç
  useEffect(() => {
    if (window.location.hash === "#yorumlar") setTab("comments");
  }, []);
  return (
    <section className="dtabs" id="yorumlar">
      <div className="tabbar" role="tablist">
        <button role="tab" aria-selected={tab === "rank"} className={tab === "rank" ? "on" : undefined} onClick={() => setTab("rank")}>
          Sıralama
        </button>
        <button role="tab" aria-selected={tab === "comments"} className={tab === "comments" ? "on" : undefined} onClick={() => setTab("comments")}>
          Yorumlar ({count})
        </button>
      </div>
      {tab === "rank" ? (
        <Ranking rows={ranking} spoiler={spoiler} />
      ) : (
        <Comments id={id} list={list} setList={setList} onCount={(d) => setCount((c) => c + d)} loggedIn={loggedIn} />
      )}
    </section>
  );
}

function Ranking({ rows, spoiler }: { rows: Row[]; spoiler: boolean }) {
  const [hidden, setHidden] = useState(spoiler);
  const [q, setQ] = useState("");
  const [per, setPer] = useState(10);
  const [page, setPage] = useState(1);
  const [jump, setJump] = useState("");
  const filtered = useMemo(() => {
    const s = q.trim().toLocaleLowerCase("tr");
    return s ? rows.filter((r) => r.name.toLocaleLowerCase("tr").includes(s)) : rows;
  }, [rows, q]);
  const pages = Math.max(1, Math.ceil(filtered.length / per));
  const cur = Math.min(page, pages);
  const shown = filtered.slice((cur - 1) * per, cur * per);
  const go = (p: number) => setPage(Math.min(pages, Math.max(1, p)));

  // 1 2 3 … son
  const nums: (number | "…")[] = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - cur) <= 1) nums.push(p);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }

  return (
    <div className="rk">
      <div className="rktools">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Seçenek ara"
          aria-label="Seçenek ara"
        />
        <select
          value={per}
          onChange={(e) => {
            setPer(Number(e.target.value));
            setPage(1);
          }}
          aria-label="Sayfa başına"
        >
          {[10, 20, 50].map((n) => (
            <option key={n} value={n}>
              Sayfada {n}
            </option>
          ))}
        </select>
      </div>
      {shown.length === 0 && <p className="muted">Aramana uyan seçenek yok.</p>}
      {hidden && (
        <button className="unblur" onClick={() => setHidden(false)}>
          Sıralamayı göster
          <span>Ayarlarında “Sıralamaları bulanık göster” açık</span>
        </button>
      )}
      <ol className={`rklist${hidden ? " blurred" : ""}`} aria-hidden={hidden || undefined}>
        {shown.map((r) => (
          <li key={r.id} className={r.rank <= 3 ? `top t${r.rank}` : undefined}>
            <span className="no">{r.rank}</span>
            <span className="pic">
              <Face item={r} />
            </span>
            <div className="info">
              <b>{r.name}</b>
              <div className="meter">
                <span>Şampiyonluk</span>
                <div className="bar3 c">
                  <i style={{ width: `${r.champRate * 100}%` }} />
                </div>
                <em>{pct(r.champRate)}</em>
              </div>
              <div className="meter">
                <span>Kazanma oranı</span>
                <div className="bar3 w">
                  <i style={{ width: `${r.winRate * 100}%` }} />
                </div>
                <em>{pct(r.winRate)}</em>
              </div>
            </div>
            <span className="mt muted">{r.matches.toLocaleString("tr-TR")} maç</span>
          </li>
        ))}
      </ol>
      {pages > 1 && (
        <div className="pg">
          <button onClick={() => go(cur - 1)} disabled={cur === 1}>
            Önceki
          </button>
          {nums.map((n, k) =>
            n === "…" ? (
              <span key={`e${k}`} className="muted">
                …
              </span>
            ) : (
              <button key={n} className={n === cur ? "on" : undefined} onClick={() => go(n)} aria-current={n === cur ? "page" : undefined}>
                {n}
              </button>
            ),
          )}
          <button onClick={() => go(cur + 1)} disabled={cur === pages}>
            Sonraki
          </button>
          <form
            className="jump"
            onSubmit={(e) => {
              e.preventDefault();
              const n = parseInt(jump, 10);
              if (n) go(n);
              setJump("");
            }}
          >
            <input value={jump} onChange={(e) => setJump(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Sayfa" aria-label="Sayfaya git" />
            <button type="submit">Git</button>
          </form>
        </div>
      )}
    </div>
  );
}

function Comments({
  id,
  list,
  setList,
  onCount,
  loggedIn,
}: {
  id: string;
  list: Comment[];
  setList: (f: (l: Comment[]) => Comment[]) => void;
  onCount: (d: number) => void;
  loggedIn: boolean;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      const r = await api<{ comment: Comment }>(`/api/tournaments/${id}/comments`, { body: text });
      setList((l) => [r.comment, ...l]);
      onCount(1);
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
      onCount(-1);
    } catch (err) {
      toast((err as Error).message);
    }
  };
  return (
    <div className="cm">
      {loggedIn ? (
        <form onSubmit={send} className="cmform">
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={3} placeholder="Bu turnuva hakkında ne düşünüyorsun?" aria-label="Yorum" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="muted" style={{ fontSize: 13 }}>{text.length}/500</span>
            <button className="pri" disabled={busy || !text.trim()}>
              Gönder
            </button>
          </div>
        </form>
      ) : (
        <p className="muted">
          Yorum yazmak için <Link href={`/giris?next=/t/${id}`}>giriş yap</Link>.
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
    </div>
  );
}
