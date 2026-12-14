"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/client";
import { MAX_TRIES, TR_LETTERS, WORD_LENGTHS, dailyLength, dailyWord, dayNumber, markGuess, randomWord, trUpper, type Mark } from "@/lib/words";

type Mode = "gunluk" | "serbest";
type Stats = { played: number; wins: number; streak: number; best: number; dist: number[]; lastDay?: number };
type Saved = { day: number; guesses: string[] };

const ROWS = [
  ["E", "R", "T", "Y", "U", "I", "O", "P", "Ğ", "Ü"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Ş", "İ"],
  ["ENTER", "Z", "C", "V", "B", "N", "M", "Ö", "Ç", "SIL"],
];
const RANK: Record<Mark, number> = { no: 1, near: 2, ok: 3 };
const EMOJI: Record<Mark, string> = { ok: "🟩", near: "🟨", no: "⬛" };
const blankStats = (): Stats => ({ played: 0, wins: 0, streak: 0, best: 0, dist: Array(MAX_TRIES).fill(0) });

function load<T>(k: string, d: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
}
function store(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

export function WordUp() {
  const [mode, setMode] = useState<Mode>("gunluk");
  const [freeLen, setFreeLen] = useState(5); // serbest oyunda seçilen harf sayısı
  const [answer, setAnswer] = useState<string | null>(null);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [cur, setCur] = useState("");
  const [shake, setShake] = useState(false);
  const [stats, setStats] = useState<Stats>(blankStats);
  const day = useMemo(() => dayNumber(), []);
  const todayLen = dailyLength(day);
  // serbest istatistik harf sayısına göre ayrı tutulur
  const statsKey = mode === "gunluk" ? "kelime-istatistik" : `kelime-istatistik-serbest-${freeLen}`;

  // mod ya da serbest uzunluk değişince oyunu kur; günlük oyun kaldığı yerden devam eder
  useEffect(() => {
    setCur("");
    if (mode === "gunluk") {
      const s = load<Saved | null>("kelime-gunluk", null);
      setAnswer(dailyWord(day));
      setGuesses(s?.day === day ? s.guesses : []);
      setStats(load("kelime-istatistik", blankStats()));
    } else {
      setAnswer(randomWord(freeLen));
      setGuesses([]);
      setStats(load(`kelime-istatistik-serbest-${freeLen}`, blankStats()));
    }
  }, [mode, day, freeLen]);

  const len = answer ? [...answer].length : freeLen;
  const won = !!answer && guesses.includes(answer);
  const over = won || guesses.length >= MAX_TRIES;

  const keyMarks = useMemo(() => {
    const m: Record<string, Mark> = {};
    if (!answer) return m;
    for (const g of guesses) {
      markGuess(g, answer).forEach((mk, i) => {
        const ch = [...g][i];
        if (!m[ch] || RANK[mk] > RANK[m[ch]]) m[ch] = mk;
      });
    }
    return m;
  }, [guesses, answer]);

  const finish = useCallback(
    (list: string[], win: boolean) => {
      const k = statsKey;
      const s = load(k, blankStats());
      if (mode === "gunluk" && s.lastDay === day) return; // aynı gün iki kez sayılmasın
      const continues = mode === "serbest" || s.lastDay === day - 1;
      const n: Stats = {
        played: s.played + 1,
        wins: s.wins + (win ? 1 : 0),
        streak: win ? (continues ? s.streak : 0) + 1 : 0,
        best: 0,
        dist: [...s.dist],
        lastDay: day,
      };
      n.best = Math.max(s.best, n.streak);
      if (win) n.dist[list.length - 1]++;
      store(k, n);
      setStats(n);
    },
    [mode, day, statsKey],
  );

  const submit = useCallback(() => {
    if (!answer || over) return;
    if ([...cur].length < len) {
      setShake(true);
      setTimeout(() => setShake(false), 450);
      return toast(`Kelime ${len} harfli olmalı`);
    }
    const list = [...guesses, cur];
    setGuesses(list);
    setCur("");
    if (mode === "gunluk") store("kelime-gunluk", { day, guesses: list } satisfies Saved);
    const win = cur === answer;
    if (win || list.length >= MAX_TRIES) finish(list, win);
  }, [answer, over, cur, len, guesses, mode, day, finish]);

  const press = useCallback(
    (k: string) => {
      if (over) return;
      if (k === "ENTER") return submit();
      if (k === "SIL") return setCur((c) => [...c].slice(0, -1).join(""));
      if (TR_LETTERS.includes(k)) setCur((c) => ([...c].length < len ? c + k : c));
    },
    [over, submit, len],
  );

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (e.key === "Enter") return press("ENTER");
      if (e.key === "Backspace") return press("SIL");
      if (e.key.length === 1) {
        const k = trUpper(e.key);
        if (TR_LETTERS.includes(k)) {
          e.preventDefault();
          press(k);
        }
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [press]);

  const share = async () => {
    if (!answer) return;
    const head =
      mode === "gunluk"
        ? `Seçmece Kelime #${day - 20799} (${len} harf) ${won ? guesses.length : "X"}/${MAX_TRIES}`
        : `Seçmece Kelime (serbest, ${len} harf) ${won ? guesses.length : "X"}/${MAX_TRIES}`;
    const grid = guesses.map((g) => markGuess(g, answer).map((m) => EMOJI[m]).join("")).join("\n");
    try {
      await navigator.clipboard.writeText(`${head}\n${grid}`);
      toast("Sonuç panoya kopyalandı");
    } catch {
      toast("Kopyalanamadı");
    }
  };

  if (!answer) return null;

  const rows = Array.from({ length: MAX_TRIES }, (_, r) => {
    const word = r < guesses.length ? guesses[r] : r === guesses.length ? cur : "";
    const marks = r < guesses.length ? markGuess(guesses[r], answer) : null;
    return { word: [...word], marks, active: r === guesses.length };
  });
  const maxDist = Math.max(1, ...stats.dist);

  return (
    <div className="wu">
      <div className="hlmodes" role="tablist">
        {(
          [
            ["gunluk", "Günün kelimesi"],
            ["serbest", "Serbest oyun"],
          ] as const
        ).map(([m, l]) => (
          <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? "on" : undefined} onClick={() => setMode(m)}>
            {l}
          </button>
        ))}
      </div>

      {mode === "serbest" ? (
        <div className="wu-lens" role="radiogroup" aria-label="Harf sayısı">
          <span className="muted">Harf sayısı:</span>
          {WORD_LENGTHS.map((n) => (
            <button key={n} role="radio" aria-checked={freeLen === n} className={freeLen === n ? "on" : undefined} onClick={() => setFreeLen(n)}>
              {n}
            </button>
          ))}
        </div>
      ) : (
        <p className="muted wu-dayhint">Bugünün kelimesi {todayLen} harfli. Uzunluk her gün değişir.</p>
      )}

      <div className="wu-grid" aria-label="Tahminler" style={{ maxWidth: len * 62 }}>
        {rows.map((row, r) => (
          <div key={r} className={`wu-row${row.active && shake ? " shake" : ""}`} style={{ gridTemplateColumns: `repeat(${len}, 1fr)` }}>
            {Array.from({ length: len }, (_, c) => (
              <span
                key={c}
                className={`wu-cell${row.marks ? ` ${row.marks[c]}` : row.word[c] ? " typed" : ""}`}
                style={row.marks ? { animationDelay: `${c * 0.12}s` } : undefined}
              >
                {row.word[c] ?? ""}
              </span>
            ))}
          </div>
        ))}
      </div>

      {over && (
        <div className="wu-end" aria-live="polite">
          <b>{won ? ["Dâhi!", "Muhteşem!", "Harika!", "Çok iyi!", "İyi!", "Kıl payı!"][guesses.length - 1] : "Bu sefer olmadı"}</b>
          <span>
            Kelime: <strong>{answer}</strong>
          </span>
          <div className="wu-stats">
            <span>
              <b>{stats.played}</b>Oynanan
            </span>
            <span>
              <b>{stats.played ? Math.round((stats.wins / stats.played) * 100) : 0}%</b>Kazanma
            </span>
            <span>
              <b>{stats.streak}</b>Seri
            </span>
            <span>
              <b>{stats.best}</b>En iyi seri
            </span>
          </div>
          <div className="wu-dist">
            {stats.dist.map((n, k) => (
              <div key={k}>
                <span>{k + 1}</span>
                <i style={{ width: `${Math.max(8, (n / maxDist) * 100)}%` }} className={won && guesses.length === k + 1 ? "on" : undefined}>
                  {n}
                </i>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <button className="pri" onClick={share}>
              Sonucu paylaş
            </button>
            {mode === "serbest" ? (
              <button onClick={() => (setAnswer(randomWord(freeLen)), setGuesses([]), setCur(""))}>Yeni kelime</button>
            ) : (
              <button onClick={() => setMode("serbest")}>Serbest oyna</button>
            )}
          </div>
          {mode === "gunluk" && <span className="muted">Yeni kelime gece 00:00&apos;da.</span>}
        </div>
      )}

      <div className="wu-kb" aria-label="Klavye">
        {ROWS.map((row, r) => (
          <div key={r}>
            {row.map((k) => (
              <button
                key={k}
                className={`${keyMarks[k] ?? ""}${k.length > 1 ? " wide" : ""}`}
                onClick={() => press(k)}
                aria-label={k === "SIL" ? "Sil" : k === "ENTER" ? "Gönder" : k}
                disabled={over}
              >
                {k === "SIL" ? "⌫" : k === "ENTER" ? "Gönder" : k}
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 13, margin: 0, textAlign: "center" }}>
        🟩 harf doğru yerde · 🟨 kelimede var ama başka yerde · ⬛ kelimede yok. Bilgisayar klavyesiyle de yazabilirsin.
      </p>
    </div>
  );
}
