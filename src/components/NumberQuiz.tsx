"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { shuffle } from "@/lib/client";
import { hueOf } from "@/lib/bracket";
import { hlFormat, parseTrNumber, type HLMode } from "@/lib/hlData";

const ROUNDS = 10;

type Q = { m: HLMode; name: string; value: number };
type Answer = { q: Q; guess: number; points: number };

/** Yakınlığa göre 0-100 puan: tam isabet 100, %50 sapma 50, iki katı ya da daha uzak 0 */
export const scoreGuess = (guess: number, actual: number) => {
  if (!Number.isFinite(guess)) return 0;
  const err = Math.abs(guess - actual) / Math.max(Math.abs(actual), 1e-9);
  return Math.max(0, Math.round(100 * (1 - err)));
};

const verdict = (p: number) => (p >= 98 ? "Tam isabet! 🎯" : p >= 90 ? "Çok yakın!" : p >= 75 ? "Yakın" : p >= 40 ? "Fena değil" : "Uzak");

function makeQuestions(games: HLMode[], slug: string): Q[] {
  const pool: Q[] =
    slug === "karisik"
      ? games.flatMap((m) => m.items.map(([name, value]) => ({ m, name, value })))
      : (games.find((g) => g.slug === slug)?.items ?? []).map(([name, value]) => ({ m: games.find((g) => g.slug === slug)!, name, value }));
  return shuffle(pool).slice(0, ROUNDS);
}

export function NumberQuiz({ games }: { games: HLMode[] }) {
  const [slug, setSlug] = useState("karisik");
  const [qs, setQs] = useState<Q[] | null>(null);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [input, setInput] = useState("");
  const [shown, setShown] = useState(false);
  const [best, setBest] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const key = `secmece-sayi-${slug}`;

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(key)) || 0);
    } catch {}
  }, [key]);

  const start = () => {
    setQs(makeQuestions(games, slug));
    setI(0);
    setAnswers([]);
    setInput("");
    setShown(false);
  };

  const total = answers.reduce((a, b) => a + b.points, 0);
  const done = !!qs && i >= qs.length;

  useEffect(() => {
    if (!done) return;
    if (total > best) {
      setBest(total);
      try {
        localStorage.setItem(key, String(total));
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  useEffect(() => {
    if (qs && !shown && !done) inputRef.current?.focus();
  }, [qs, i, shown, done]);

  const q = qs?.[i];
  const guess = useMemo(() => parseTrNumber(input), [input]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q) return;
    if (shown) {
      setI((x) => x + 1);
      setInput("");
      setShown(false);
      return;
    }
    if (!Number.isFinite(guess) || guess < 0) return;
    setAnswers((a) => [...a, { q, guess, points: scoreGuess(guess, q.value) }]);
    setShown(true);
  };

  if (!qs) {
    return (
      <div className="nq-setup">
        <p className="muted" style={{ margin: 0 }}>
          {ROUNDS} soru. Her soruda sayıyı tahmin et; ne kadar yaklaşırsan o kadar puan (en fazla 100). Tam sayıyı bilmen gerekmiyor.
        </p>
        <div className="hlmodes" role="radiogroup" aria-label="Konu">
          {[{ slug: "karisik", label: "Karışık", emoji: "🎲" }, ...games].map((g) => (
            <button key={g.slug} role="radio" aria-checked={slug === g.slug} className={slug === g.slug ? "on" : undefined} onClick={() => setSlug(g.slug)}>
              {g.emoji && <span aria-hidden="true">{g.emoji} </span>}
              {g.label}
            </button>
          ))}
        </div>
        <span className="muted">En iyi skorun: {best} / {ROUNDS * 100}</span>
        <button className="pri big" onClick={start}>
          Başla
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="nq-end">
        <div className="nq-total">
          <span>Toplam puan</span>
          <b>
            {total} <small>/ {qs.length * 100}</small>
          </b>
          <span>{total >= best && total > 0 ? "Yeni rekor! 🎉" : `En iyi: ${best}`}</span>
        </div>
        <div className="scroll">
          <table className="stack">
            <thead>
              <tr>
                <th>Soru</th>
                <th>Tahminin</th>
                <th>Doğrusu</th>
                <th className="n">Puan</th>
              </tr>
            </thead>
            <tbody>
              {answers.map((a, k) => (
                <tr key={k}>
                  <td data-l="Soru">
                    <b>{a.q.name}</b> <span className="muted">· {a.q.m.label}</span>
                  </td>
                  <td data-l="Tahminin">{hlFormat(a.q.m, a.guess)}</td>
                  <td data-l="Doğrusu">{hlFormat(a.q.m, a.q.value)}</td>
                  <td className="n" data-l="Puan">
                    <b>{a.points}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <button className="pri" onClick={start} autoFocus>
            Tekrar oyna
          </button>
          <button onClick={() => setQs(null)}>Konu değiştir</button>
        </div>
      </div>
    );
  }

  const last = answers[answers.length - 1];
  const h = hueOf(q!.name);
  return (
    <div className="nq">
      <div className="score">
        <span>
          Soru {i + 1}/{qs.length}
        </span>
        <span>Puan {total}</span>
      </div>
      <div className="hc nq-card" style={{ background: `linear-gradient(135deg,hsl(${h} 70% 42%),hsl(${(h + 40) % 360} 75% 32%))` }}>
        <span className="nq-cat">
          {q!.m.emoji} {q!.m.label}
        </span>
        <h2>{q!.name}</h2>
        <p className="nq-ask">
          Kaç {q!.m.unit}
          {q!.m.sub ? ` ${q!.m.sub}` : ""}?
        </p>
        {shown && last && (
          <div className="nq-reveal" aria-live="polite">
            <div className="num">{hlFormat(q!.m, q!.value)}</div>
            <span>
              Senin tahminin: {hlFormat(q!.m, last.guess)} · <b>+{last.points} puan</b> · {verdict(last.points)}
            </span>
          </div>
        )}
      </div>
      <form className="nq-form" onSubmit={submit}>
        {!shown && (
          <label className="nq-input">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              inputMode="decimal"
              placeholder={q!.m.decimals ? "Örn. 12,5" : "Örn. 1500"}
              aria-label={`Tahminin (${q!.m.unit})`}
              autoComplete="off"
            />
            <span>{q!.m.unit}</span>
          </label>
        )}
        <button className="pri" type="submit" disabled={!shown && (!Number.isFinite(guess) || guess < 0)}>
          {shown ? (i + 1 >= qs.length ? "Sonucu gör" : "Sonraki soru") : "Tahmin et"}
        </button>
      </form>
      <p className="muted" style={{ fontSize: 12, margin: 0 }}>
        {q!.m.source && <>Kaynak: {q!.m.source}</>}
      </p>
    </div>
  );
}
