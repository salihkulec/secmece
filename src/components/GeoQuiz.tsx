"use client";

import { useEffect, useMemo, useState } from "react";
import { shuffle } from "@/lib/client";
import { COUNTRIES, CONTINENTS, GEO_MODES, type Country, type GeoModeId } from "@/lib/geo";

const ROUNDS = 10;

type Q = { prompt: string; correct: string; options: string[]; tag: string };

const pick = <T,>(arr: T[], n: number, not: T[] = []) => shuffle(arr.filter((x) => !not.includes(x))).slice(0, n);

function makeQuestion(mode: GeoModeId): Q {
  const kind = mode === "karisik" ? (["baskent", "ulke", "kita"] as const)[Math.floor(Math.random() * 3)] : mode;
  const c = COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)];
  if (kind === "baskent") {
    const others = pick(COUNTRIES.map((x) => x.capital), 3, [c.capital]);
    return { prompt: `${c.name} ülkesinin başkenti hangisidir?`, correct: c.capital, options: shuffle([c.capital, ...others]), tag: "Başkent" };
  }
  if (kind === "ulke") {
    const others = pick(COUNTRIES.map((x) => x.name), 3, [c.name]);
    return { prompt: `${c.capital} hangi ülkenin başkentidir?`, correct: c.name, options: shuffle([c.name, ...others]), tag: "Ülke" };
  }
  const others = pick<string>(CONTINENTS, 3, [c.continent]);
  return { prompt: `${c.name} hangi kıtada yer alır?`, correct: c.continent, options: shuffle([c.continent, ...others]), tag: "Kıta" };
}

export function GeoQuiz() {
  const [mode, setMode] = useState<GeoModeId>("baskent");
  const [qs, setQs] = useState<Q[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const key = `secmece-geo-${mode}`;

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(key)) || 0);
    } catch {}
  }, [key]);

  const start = () => {
    setQs(Array.from({ length: ROUNDS }, () => makeQuestion(mode)));
    setI(0);
    setPicked(null);
    setScore(0);
  };

  const q = qs?.[i];
  const done = !!qs && i >= ROUNDS;

  useEffect(() => {
    if (!done) return;
    if (score > best) {
      setBest(score);
      try {
        localStorage.setItem(key, String(score));
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const choose = (opt: string) => {
    if (picked) return;
    setPicked(opt);
    if (opt === q!.correct) setScore((s) => s + 1);
  };
  const next = () => {
    setPicked(null);
    setI((x) => x + 1);
  };

  if (!qs) {
    return (
      <div className="gq-setup">
        <p className="muted" style={{ margin: 0 }}>
          {ROUNDS} soru, çoktan seçmeli. Başkent, ülke ve kıta bilgini test et.
        </p>
        <div className="hlmodes" role="radiogroup" aria-label="Konu">
          {GEO_MODES.map((m) => (
            <button key={m.id} role="radio" aria-checked={mode === m.id} className={mode === m.id ? "on" : undefined} onClick={() => setMode(m.id)}>
              {m.emoji} {m.label}
            </button>
          ))}
        </div>
        <span className="muted">En iyi skorun: {best} / {ROUNDS}</span>
        <button className="pri big" onClick={start}>
          Başla
        </button>
      </div>
    );
  }

  if (done) {
    const msg = score >= 9 ? "Coğrafya dehası! 🌟" : score >= 7 ? "Çok iyi! 🌍" : score >= 4 ? "Fena değil 🙂" : "Haritayı biraz daha karıştır 🧭";
    return (
      <div className="gq-end">
        <div className="gq-total">
          <span>Skorun</span>
          <b>
            {score} <small>/ {ROUNDS}</small>
          </b>
          <span>{score >= best && score > 0 ? "Yeni rekor! 🎉" : `En iyi: ${best}`}</span>
        </div>
        <p className="muted">{msg}</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <button className="pri" onClick={start} autoFocus>
            Tekrar oyna
          </button>
          <button onClick={() => setQs(null)}>Konu değiştir</button>
        </div>
      </div>
    );
  }

  return (
    <div className="gq">
      <div className="score">
        <span>
          Soru {i + 1}/{ROUNDS}
        </span>
        <span>Doğru {score}</span>
      </div>
      <div className="gq-card">
        <span className="gq-tag">{q!.tag}</span>
        <h2>{q!.prompt}</h2>
      </div>
      <div className="gq-opts">
        {q!.options.map((opt) => {
          const cls = picked ? (opt === q!.correct ? " right" : opt === picked ? " wrong" : " dim") : "";
          return (
            <button key={opt} className={`gq-opt${cls}`} onClick={() => choose(opt)} disabled={!!picked}>
              {opt}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="gq-next">
          <b className={picked === q!.correct ? "ok" : "no"}>{picked === q!.correct ? "Doğru!" : `Yanlış · Doğrusu: ${q!.correct}`}</b>
          <button className="pri" onClick={next} autoFocus>
            {i + 1 >= ROUNDS ? "Sonucu gör" : "Sonraki"}
          </button>
        </div>
      )}
    </div>
  );
}
