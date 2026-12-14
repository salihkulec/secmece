"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, toast } from "@/lib/client";
import { partyTokenKey } from "./PartyForms";

type Player = { id: string; name: string; score: number; isHost: boolean; online: boolean; answered: boolean; gained: number | null };
type State = {
  code: string;
  state: "lobby" | "question" | "reveal" | "end";
  quizTitle: string;
  qIndex: number;
  qCount: number;
  timeLimit: number;
  remaining: number;
  me: { id: string; name: string; isHost: boolean; answerId: string | null; points: number | null } | null;
  players: Player[];
  question: { text: string; imageId: string | null; answers: { id: string; text: string }[] } | null;
  reveal: { correctId: string | null; counts: Record<string, number> } | null;
};

const SHAPES = ["▲", "◆", "●", "■", "★", "⬟"];
const COLORS = ["#e5484d", "#2b50ff", "#d4a514", "#1f9d55", "#8e4ec6", "#e5762b"];

export function PartyRoom({ code, defaultName }: { code: string; defaultName: string }) {
  const [token, setToken] = useState<string | null | undefined>(undefined); // undefined: henüz okunmadı
  const [s, setS] = useState<State | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [name, setName] = useState(defaultName);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const fetchedAt = useRef(Date.now());
  const sending = useRef(false);

  useEffect(() => {
    try {
      setToken(localStorage.getItem(partyTokenKey(code)));
    } catch {
      setToken(null);
    }
  }, [code]);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/party/${code}`, { headers: token ? { "x-party-token": token } : undefined, cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Parti yüklenemedi");
      fetchedAt.current = Date.now();
      setS(json as State);
      setErr(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [code, token]);

  // durumu sor: soru sırasında saniyede bir, diğer zamanlarda 2 saniyede bir
  useEffect(() => {
    if (token === undefined) return;
    poll();
    const ms = s?.state === "question" ? 1000 : 2000;
    const id = setInterval(() => document.visibilityState === "visible" && poll(), ms);
    return () => clearInterval(id);
  }, [token, poll, s?.state]);

  // geri sayımı akıcı göstermek için
  useEffect(() => {
    if (s?.state !== "question") return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [s?.state]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ token: string }>(`/api/party/${code}/join`, { name });
      try {
        localStorage.setItem(partyTokenKey(code), r.token);
      } catch {}
      setToken(r.token);
    } catch (e2) {
      toast((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const control = async (action: "start" | "next" | "reveal" | "end" | "kick", playerId?: string) => {
    if (!token || sending.current) return;
    sending.current = true;
    try {
      await api(`/api/party/${code}/control`, { token, action, playerId });
      await poll();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      sending.current = false;
    }
  };

  const answer = async (answerId: string) => {
    if (!token || !s || s.me?.answerId || sending.current) return;
    sending.current = true;
    setS({ ...s, me: s.me && { ...s.me, answerId } }); // hemen işaretle
    try {
      await api(`/api/party/${code}/answer`, { token, answerId });
    } catch (e) {
      toast((e as Error).message);
    } finally {
      sending.current = false;
      poll();
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/parti/${code}`);
      toast("Davet bağlantısı kopyalandı");
    } catch {
      toast("Kopyalanamadı");
    }
  };

  if (err && !s) {
    return (
      <div className="pt-center">
        <h1>Parti {code}</h1>
        <p className="muted">{err}</p>
        <Link className="btn pri" href="/parti">
          Partilere dön
        </Link>
      </div>
    );
  }
  if (!s || token === undefined) return <div className="pt-center muted">Yükleniyor…</div>;

  // katılmamış: takma ad formu
  if (!s.me) {
    if (s.state === "end") {
      return (
        <div className="pt-center">
          <h1>Bu parti bitti</h1>
          <Link className="btn pri" href="/parti">
            Yeni parti
          </Link>
        </div>
      );
    }
    return (
      <form className="pt-center pt-box" onSubmit={join} style={{ maxWidth: 420, marginInline: "auto" }}>
        <span className="pk">PARTİ {code}</span>
        <h1 style={{ fontSize: 26 }}>{s.quizTitle}</h1>
        <p className="muted" style={{ margin: 0 }}>
          {s.players.length} kişi içeride{s.state !== "lobby" ? " · oyun başladı, kaldığı yerden katılırsın" : ""}.
        </p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Takma adın" maxLength={20} aria-label="Takma ad" autoFocus />
        <button className="pri big" type="submit" disabled={busy || name.trim().length < 2}>
          Katıl
        </button>
      </form>
    );
  }

  const isHost = s.me.isHost;
  const remaining = Math.max(0, s.remaining - (now - fetchedAt.current) / 1000);
  const online = s.players.filter((p) => p.online);
  const answeredCount = s.players.filter((p) => p.answered).length;

  const Board = ({ limit }: { limit?: number }) => (
    <ol className="pt-board">
      {s.players.slice(0, limit).map((p, k) => (
        <li key={p.id} className={`${p.id === s.me!.id ? "me" : ""}${p.online ? "" : " off"}`}>
          <span className="pt-rank">{k + 1}</span>
          <span className="pt-name">
            {p.name}
            {p.isHost && <small> 👑</small>}
          </span>
          {p.gained !== null && p.gained > 0 && <span className="pt-gain">+{p.gained}</span>}
          <b>{p.score.toLocaleString("tr-TR")}</b>
        </li>
      ))}
    </ol>
  );

  if (s.state === "lobby") {
    return (
      <div className="pt-lobby">
        <div className="pt-codebox">
          <span>Katılma kodu</span>
          <b>{s.code}</b>
          <small className="muted">seçmece&apos;de Oyunlar → Parti → kodu yaz</small>
          <button onClick={copyLink}>Davet bağlantısını kopyala</button>
        </div>
        <div className="pt-box">
          <h2>{s.quizTitle}</h2>
          <p className="muted" style={{ margin: 0 }}>
            {s.qCount} soru · soru başına {s.timeLimit} saniye
          </p>
          <h3 style={{ margin: "8px 0 0" }}>Oyuncular ({s.players.length})</h3>
          <ul className="pt-players">
            {s.players.map((p) => (
              <li key={p.id} className={p.online ? undefined : "off"}>
                {p.name}
                {p.isHost && " 👑"}
                {p.id === s.me!.id && " (sen)"}
                {isHost && !p.isHost && (
                  <button className="link" onClick={() => control("kick", p.id)} aria-label={`${p.name} oyuncusunu çıkar`}>
                    çıkar
                  </button>
                )}
              </li>
            ))}
          </ul>
          {isHost ? (
            <button className="pri big" onClick={() => control("start")}>
              Başlat ({s.players.length} kişi)
            </button>
          ) : (
            <p className="pt-wait">Partiyi kuran kişinin başlatması bekleniyor…</p>
          )}
        </div>
      </div>
    );
  }

  if (s.state === "end") {
    const top = s.players.slice(0, 3);
    const myRank = s.players.findIndex((p) => p.id === s.me!.id) + 1;
    return (
      <div className="pt-end">
        <h1>🏆 Sonuçlar</h1>
        <div className="pt-podium">
          {[1, 0, 2].map((k) =>
            top[k] ? (
              <div key={k} className={`pd pd${k + 1}`}>
                <b>{top[k].name}</b>
                <span>{top[k].score.toLocaleString("tr-TR")}</span>
                <i>{k + 1}</i>
              </div>
            ) : null,
          )}
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Sen {myRank}. oldun.
        </p>
        <Board />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <Link className="btn pri" href="/parti">
            Yeni parti
          </Link>
          <Link className="btn" href="/testler">
            Testlere dön
          </Link>
        </div>
      </div>
    );
  }

  const q = s.question!;
  const reveal = s.reveal;
  const total = reveal ? Object.values(reveal.counts).reduce((a, b) => a + b, 0) : 0;
  const myOk = reveal && s.me.answerId && s.me.answerId === reveal.correctId;

  return (
    <div className="pt-game">
      <div className="ph">
        <h1>{s.quizTitle}</h1>
        <span className="board">
          Soru <b>{s.qIndex + 1}/{s.qCount}</b>
        </span>
      </div>
      {s.state === "question" && (
        <div className={`qclock${remaining <= 5 ? " low" : ""}`} role="timer">
          <i style={{ width: `${(remaining / s.timeLimit) * 100}%` }} />
          <span>{Math.ceil(remaining)} sn</span>
        </div>
      )}
      <div className="qcard pt-q">
        {q.imageId && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="qimg" src={`/api/images/${q.imageId}`} alt="" />
        )}
        <h2>{q.text}</h2>
        <div className="pt-answers">
          {q.answers.map((a, k) => {
            const chosen = s.me!.answerId === a.id;
            const cls = reveal ? (a.id === reveal.correctId ? " right" : chosen ? " wrong" : " dim") : chosen ? " chosen" : s.me!.answerId ? " dim" : "";
            return (
              <button key={a.id} className={`pt-ans${cls}`} style={{ "--c": COLORS[k % COLORS.length] } as React.CSSProperties} onClick={() => answer(a.id)} disabled={!!reveal || !!s.me!.answerId}>
                <span className="sh" aria-hidden="true">
                  {SHAPES[k % SHAPES.length]}
                </span>
                <span className="tx">{a.text}</span>
                {reveal && <span className="ct">{reveal.counts[a.id] ?? 0}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {s.state === "question" && (
        <p className="pt-wait">
          {s.me.answerId ? "Cevabın alındı! " : ""}
          {answeredCount}/{online.length} kişi cevap verdi.
        </p>
      )}

      {reveal && (
        <div className="pt-reveal">
          <b className={myOk ? "ok" : "no"}>
            {s.me.answerId ? (myOk ? `Doğru! +${s.me.points ?? 0} puan` : "Yanlış cevap") : "Cevap vermedin"}
          </b>
          <span className="muted">{total} kişi cevap verdi</span>
          <Board limit={5} />
        </div>
      )}

      {isHost && (
        <div className="pctl">
          {s.state === "question" && <button onClick={() => control("reveal")}>Süreyi bitir, cevabı göster</button>}
          {s.state === "reveal" && (
            <button className="pri big" onClick={() => control("next")}>
              {s.qIndex + 1 >= s.qCount ? "Sonuçları göster" : "Sonraki soru →"}
            </button>
          )}
          <button onClick={() => control("end")}>Partiyi bitir</button>
        </div>
      )}
      {!isHost && s.state === "reveal" && <p className="pt-wait">Sonraki soru bekleniyor…</p>}
      {err && <p className="muted" style={{ textAlign: "center" }}>Bağlantı sorunu: {err}</p>}
    </div>
  );
}
