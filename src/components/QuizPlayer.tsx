"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, reducedMotion, toast } from "@/lib/client";
import { QUIZ_TYPE_NAME } from "@/lib/quizMeta";
import { QuizCover } from "./QuizCard";
import { DeleteButton } from "./DeleteButton";
import { ReportButton } from "./ReportButton";

type Info = {
  id: string;
  type: "PERSONALITY" | "TRIVIA";
  title: string;
  description: string;
  category: string;
  playCount: number;
  coverId: string | null;
  author: string | null;
  resultCount: number;
};
type Q = { id: string; text: string; imageId: string | null; answers: { id: string; text: string }[] };
type Res = {
  result: { id: string; title: string; description: string; imageId: string | null };
  share: number;
  score: number | null;
  total: number;
  review: { correctId: string | null; chosenId: string }[] | null;
};

const LETTERS = "ABCDEF";
const LIMIT = 15; // süreli modda soru başına saniye

/** Süreli mod puanı: doğru cevap 500 + kalan süreye göre en fazla 500 */
const timedPoints = (review: Res["review"], left: number[]) =>
  (review ?? []).reduce((sum, r, k) => sum + (r.chosenId && r.chosenId === r.correctId ? 500 + Math.round((500 * (left[k] ?? 0)) / LIMIT) : 0), 0);

export function QuizPlayer({ quiz, questions, isOwner = false, canReport = false }: { quiz: Info; questions: Q[]; isOwner?: boolean; canReport?: boolean }) {
  const [stage, setStage] = useState<"intro" | "play" | "sending" | "done">("intro");
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<string[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const [timed, setTimed] = useState(false);
  const [left, setLeft] = useState<number[]>([]); // her soruda cevap verilirken kalan süre
  const leftRef = useRef<number[]>([]);
  const [clock, setClock] = useState(LIMIT);
  const [best, setBest] = useState(0);
  const [points, setPoints] = useState<number | null>(null);
  const timedOn = timed && quiz.type === "TRIVIA";

  const submit = async (all: string[]) => {
    setStage("sending");
    try {
      const r = await api<Res>(`/api/quizzes/${quiz.id}/submit`, { answers: all });
      setRes(r);
      if (timedOn) {
        const p = timedPoints(r.review, leftRef.current);
        setPoints(p);
        try {
          const k = `test-sure-${quiz.id}`;
          const old = Number(localStorage.getItem(k)) || 0;
          setBest(Math.max(old, p));
          if (p > old) localStorage.setItem(k, String(p));
        } catch {}
      } else setPoints(null);
      setStage("done");
      window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
    } catch (e) {
      toast((e as Error).message);
      setStage("play");
    }
  };

  const pick = (answerId: string) => {
    if (flash !== null || stage !== "play") return;
    setFlash(answerId);
    if (timedOn) {
      leftRef.current = [...leftRef.current.slice(0, i), clock];
      setLeft(leftRef.current);
    }
    setTimeout(
      () => {
        const next = [...picks.slice(0, i), answerId];
        setPicks(next);
        setFlash(null);
        if (i + 1 >= questions.length) submit(next);
        else setI(i + 1);
      },
      reducedMotion() ? 50 : 280,
    );
  };

  const restart = () => {
    setPicks([]);
    setI(0);
    setRes(null);
    setLeft([]);
    leftRef.current = [];
    setPoints(null);
    setClock(LIMIT);
    setStage("play");
  };

  // süreli mod: her soruda geri sayım, süre bitince soru boş geçer
  useEffect(() => {
    if (!timedOn || stage !== "play") return;
    setClock(LIMIT);
    const t0 = Date.now();
    const id = setInterval(() => {
      const c = Math.max(0, LIMIT - (Date.now() - t0) / 1000);
      setClock(c);
      if (c <= 0) clearInterval(id);
    }, 100);
    return () => clearInterval(id);
  }, [timedOn, stage, i]);
  useEffect(() => {
    if (timedOn && stage === "play" && clock <= 0 && flash === null) pick("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock]);

  useEffect(() => {
    if (stage !== "play") return;
    const on = (e: KeyboardEvent) => {
      const k = LETTERS.indexOf(e.key.toUpperCase());
      const n = Number(e.key);
      const idx = k >= 0 ? k : n >= 1 && n <= 6 ? n - 1 : -1;
      const a = questions[i]?.answers[idx];
      if (a) pick(a.id);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  if (stage === "intro") {
    return (
      <div className="qintro">
        <div className="qi-cover">
          <QuizCover q={quiz} />
        </div>
        <div className="qi-body">
          <div className="meta">
            <span className="tag">{QUIZ_TYPE_NAME[quiz.type]}</span>
            <span>{quiz.category}</span>
            <span>· {questions.length} soru</span>
            <span>· {quiz.playCount.toLocaleString("tr-TR")} kez çözüldü</span>
          </div>
          <h1>{quiz.title}</h1>
          {quiz.description && <p className="ddesc">{quiz.description}</p>}
          <p className="muted" style={{ margin: 0 }}>
            {quiz.type === "TRIVIA"
              ? "Her sorunun tek bir doğru cevabı var. Cevap anahtarı test bitince gösterilir."
              : `Cevaplarına göre ${quiz.resultCount} sonuçtan biri çıkacak. Doğru ya da yanlış cevap yok.`}
            {quiz.author ? ` Hazırlayan: ${quiz.author}.` : ""}
          </p>
          {quiz.type === "TRIVIA" && (
            <label className="qtimed">
              <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
              <span>
                <b>⏱ Süreli mod</b>
                <small>Her soruya {LIMIT} saniye. Doğru cevap 500 puan, ne kadar hızlıysan 500&apos;e kadar bonus.</small>
              </span>
            </label>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="pri" style={{ minHeight: 52, fontSize: 17 }} onClick={restart}>
              {timedOn ? "⏱ Süreli başla" : "Teste başla"}
            </button>
            <Link className="btn" href="/testler">
              Diğer testler
            </Link>
            {isOwner && (
              <>
                <Link className="btn" href={`/test/${quiz.id}/duzenle`}>
                  Düzenle
                </Link>
                <DeleteButton id={quiz.id} url={`/api/quizzes/${quiz.id}`} redirectTo="/testler" />
              </>
            )}
            {canReport && <ReportButton targetType="quiz" targetId={quiz.id} />}
          </div>
        </div>
      </div>
    );
  }

  if (stage === "done" && res) {
    const pct = Math.round(res.share * 100);
    return (
      <div className="qres">
        <div className="champ qr-card">
          {res.result.imageId && (
            <div className="img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="face" src={`/api/images/${res.result.imageId}`} alt="" />
            </div>
          )}
          <div>
            <span className="k">{quiz.type === "TRIVIA" ? `SONUCUN · ${res.score}/${res.total}` : "SONUCUN"}</span>
            <h2>{res.result.title}</h2>
            {res.result.description && <p style={{ margin: "0 0 10px", whiteSpace: "pre-wrap" }}>{res.result.description}</p>}
{points !== null && (
              <div className="qpoints">
                ⏱ <b>{points.toLocaleString("tr-TR")}</b> puan
                <span>{points >= best && points > 0 ? " · Yeni rekor!" : ` · En iyi: ${best.toLocaleString("tr-TR")}`}</span>
              </div>
            )}
                        <b>Bu testi çözenlerin %{pct} kadarı bu sonucu aldı.</b>
            <div className="acts">
              <button className="pri" onClick={restart}>
                Tekrar çöz
              </button>
              <Link className="btn" href="/testler">
                Başka test
              </Link>
              <button
                onClick={async () => {
                  const txt = `${quiz.title} — sonucum: ${res.result.title}${res.score !== null ? ` (${res.score}/${res.total})` : ""}\n${window.location.href}`;
                  try {
                    await navigator.clipboard.writeText(txt);
                    toast("Sonuç panoya kopyalandı");
                  } catch {
                    toast("Kopyalanamadı");
                  }
                }}
              >
                Sonucu kopyala
              </button>
            </div>
          </div>
        </div>

        {res.review && (
          <>
            <h2 style={{ fontSize: 24 }}>Cevap anahtarı</h2>
            <ol className="review">
              {questions.map((q, k) => {
                const r = res.review![k];
                const ok = !!r.chosenId && r.correctId === r.chosenId;
                const chosen = q.answers.find((a) => a.id === r.chosenId);
                const right = q.answers.find((a) => a.id === r.correctId);
                return (
                  <li key={q.id} className={ok ? "ok" : "no"}>
                    <span className="mark" aria-label={ok ? "Doğru" : "Yanlış"}>{ok ? "✓" : "✗"}</span>
                    <div>
                      <b>{q.text}</b>
                      <div className="muted">
                        Senin cevabın: <span className={ok ? "g" : "r"}>{chosen?.text ?? "Süre doldu ⏱"}</span>
                        {points !== null && ok && left[k] !== undefined && <> · +{500 + Math.round((500 * left[k]) / LIMIT)} puan</>}
                        {!ok && right && (
                          <>
                            {" "}· Doğrusu: <span className="g">{right.text}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    );
  }

  const q = questions[i];
  return (
    <div className="qplay">
      <div className="ph">
        <h1>{quiz.title}</h1>
        <span className="board">
          Soru <b>{i + 1}/{questions.length}</b>
        </span>
      </div>
      <div className="prog" aria-hidden="true">
        <i style={{ width: `${(i / questions.length) * 100}%` }} />
      </div>
      {timedOn && (
        <div className={`qclock${clock <= 5 ? " low" : ""}`} role="timer" aria-label={`${Math.ceil(clock)} saniye kaldı`}>
          <i style={{ width: `${(clock / LIMIT) * 100}%` }} />
          <span>{Math.ceil(clock)} sn</span>
        </div>
      )}
      <div className="qcard" key={q.id}>
        {q.imageId && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="qimg" src={`/api/images/${q.imageId}`} alt="" />
        )}
        <h2>{q.text}</h2>
        <div className="answers">
          {q.answers.map((a, k) => (
            <button
              key={a.id}
              className={`ans${flash === a.id || (flash === null && picks[i] === a.id) ? " on" : ""}`}
              onClick={() => pick(a.id)}
              disabled={stage === "sending"}
            >
              <span className="lt">{LETTERS[k]}</span>
              {a.text}
            </button>
          ))}
        </div>
      </div>
      <div className="pctl">
        <button onClick={() => setI(i - 1)} disabled={i === 0 || stage === "sending" || timedOn}>
          ← Önceki soru
        </button>
        {stage === "sending" && <span className="muted">Sonucun hesaplanıyor…</span>}
      </div>
      <p className="hint muted">Cevaba tıkla ya da klavyede A–F veya 1–6 tuşlarını kullan.</p>
    </div>
  );
}
