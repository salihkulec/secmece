"use client";

import { useEffect, useState } from "react";
import { hueOf } from "@/lib/bracket";
import { reducedMotion, shuffle } from "@/lib/client";
import { hlFormat, type HLItem, type HLMode } from "@/lib/hlData";

type S = { a: HLItem; b: HLItem; rest: HLItem[]; score: number; shown: boolean; over: null | "win" | "lose" };

const fresh = (items: HLItem[]): S => {
  const s = shuffle(items);
  return { a: s[0], b: s[1], rest: s.slice(2), score: 0, shown: false, over: null };
};

function ItemCard({ m, c, show, children }: { m: HLMode; c: HLItem; show: boolean; children?: React.ReactNode }) {
  const h = hueOf(c[0]);
  return (
    <div className="hc" style={{ background: `linear-gradient(135deg,hsl(${h} 70% 45%),hsl(${(h + 50) % 360} 75% 32%))` }}>
      <h2>{c[0]}</h2>
      <div className="num">{show ? hlFormat(m, c[1]) : "?"}</div>
      <span>{m.sub}</span>
      {children}
    </div>
  );
}

export function HigherLower({ mode: m }: { mode: HLMode }) {
  // İl modu eski anahtarı korur, böylece önceki rekor kaybolmaz
  const bestKey = m.slug === "il" ? "secmece-hl" : `secmece-hl-${m.slug}`;
  const [s, setS] = useState<S | null>(null);
  const [best, setBest] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setS(fresh(m.items));
    try {
      setBest(Number(localStorage.getItem(bestKey)) || 0);
    } catch {}
  }, [bestKey]); // tür değişince bileşen zaten yeniden kurulur (key)

  const record = (score: number) => {
    if (score > best) {
      setBest(score);
      try {
        localStorage.setItem(bestKey, String(score));
      } catch {}
    }
  };

  const guess = (more: boolean) => {
    if (!s || busy) return;
    setBusy(true);
    const ok = more ? s.b[1] >= s.a[1] : s.b[1] <= s.a[1];
    setS({ ...s, shown: true });
    setTimeout(
      () => {
        setBusy(false);
        if (!ok) return setS((p) => p && { ...p, over: "lose" });
        const score = s.score + 1;
        record(score);
        if (!s.rest.length) return setS((p) => p && { ...p, score, over: "win" });
        setS({ a: s.b, b: s.rest[0], rest: s.rest.slice(1), score, shown: false, over: null });
      },
      reducedMotion() ? 200 : 1100,
    );
  };

  if (!s) return null;
  return (
    <>
      <h1>{m.question}</h1>
      <div className="score">
        <span>Skor {s.score}</span>
        <span>En iyi {best}</span>
      </div>
      <div className="hlb">
        <ItemCard m={m} c={s.a} show />
        <div className="vs">VS</div>
        <ItemCard m={m} c={s.b} show={s.shown}>
          {!s.shown && (
            <div className="acts">
              <button className="yel" onClick={() => guess(true)}>
                {m.more}
              </button>
              <button onClick={() => guess(false)}>{m.less}</button>
            </div>
          )}
        </ItemCard>
      </div>
      {s.over && (
        <div style={{ display: "grid", gap: 10, justifyItems: "center" }}>
          <b style={{ font: "800 22px var(--font-display),sans-serif" }}>
            {s.over === "win" ? m.winText : "Yanlış tahmin"} · Skor {s.score}
          </b>
          <button className="pri" autoFocus onClick={() => setS(fresh(m.items))}>
            Yeniden başla
          </button>
        </div>
      )}
      <p className="muted" style={{ fontSize: 12 }}>
        {m.source && <>Kaynak: {m.source}</>}
      </p>
    </>
  );
}
