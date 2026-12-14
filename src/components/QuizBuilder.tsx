"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, shrinkImage, toast } from "@/lib/client";
import { QUIZ_LIMITS as L } from "@/lib/quizMeta";

// image: yeni yüklenen resim, imageId: kayıtlı resim, dropImage: kayıtlı resim kaldırılacak
type Pic = { image?: string; imageId?: string | null; dropImage?: boolean };
type Ans = { key: number; id?: string; text: string; correct: boolean; resultKey: string };
type Qn = Pic & { key: number; id?: string; text: string; answers: Ans[] };
type Rs = Pic & { key: string; id?: string; title: string; description: string; minScore: number };

export type QuizInitial = {
  id: string;
  type: "PERSONALITY" | "TRIVIA";
  title: string;
  description: string;
  category: string;
  coverId: string | null;
  results: { id: string; title: string; description: string; imageId: string | null; minScore: number }[];
  questions: {
    id: string;
    text: string;
    imageId: string | null;
    answers: { id: string; text: string; correct: boolean; resultId: string | null }[];
  }[];
};

const picSrc = (p: Pic) => p.image ?? (p.imageId && !p.dropImage ? `/api/images/${p.imageId}` : undefined);
const picSet = (p: Pic, v?: string): Pic => (v ? { image: v, dropImage: false } : { image: undefined, dropImage: !!p.imageId });
const picPayload = (p: Pic) => (p.image ? { image: p.image } : p.dropImage ? { image: null } : {});

let seq = 0;
const k = () => ++seq;
const newAns = (): Ans => ({ key: k(), text: "", correct: false, resultKey: "" });
const newQ = (): Qn => ({ key: k(), text: "", answers: [newAns(), newAns()] });
const newR = (): Rs => ({ key: `r${k()}`, title: "", description: "", minScore: 0 });

function ImagePick({ value, onChange, label, aspect }: { value?: string; onChange: (v?: string) => void; label: string; aspect?: number }) {
  return (
    <div className="ipick">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" />
      ) : (
        <span className="muted">{label}</span>
      )}
      <div className="ipick-acts">
        <label className="mini-btn">
          {value ? "Değiştir" : "Resim ekle"}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const img = await shrinkImage(f, aspect ? 1000 : 640, aspect);
              if (img) onChange(img);
              else toast("Resim okunamadı");
            }}
          />
        </label>
        {value && (
          <button type="button" className="mini-btn" onClick={() => onChange(undefined)}>
            Kaldır
          </button>
        )}
      </div>
    </div>
  );
}

export function QuizBuilder({ categories, initial }: { categories: string[]; initial?: QuizInitial }) {
  const router = useRouter();
  const editing = !!initial;
  const [type, setType] = useState<"PERSONALITY" | "TRIVIA">(initial?.type ?? "PERSONALITY");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [desc, setDesc] = useState(initial?.description ?? "");
  const [cat, setCat] = useState(initial?.category ?? categories[0]);
  const [cover, setCover] = useState<Pic>({ imageId: initial?.coverId ?? null });
  // var olan sonuçların anahtarı kendi id'leri: cevaplar sonuca bu anahtarla bağlanır
  const [results, setResults] = useState<Rs[]>(() =>
    initial ? initial.results.map((r) => ({ key: r.id, id: r.id, title: r.title, description: r.description, imageId: r.imageId, minScore: r.minScore })) : [newR(), newR()],
  );
  const [qs, setQs] = useState<Qn[]>(() =>
    initial
      ? initial.questions.map((q) => ({
          key: k(),
          id: q.id,
          text: q.text,
          imageId: q.imageId,
          answers: q.answers.map((a) => ({ key: k(), id: a.id, text: a.text, correct: a.correct, resultKey: a.resultId ?? "" })),
        }))
      : [newQ(), newQ()],
  );
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const updR = (key: string, p: Partial<Rs>) => setResults((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const updQ = (key: number, p: Partial<Qn>) => setQs((l) => l.map((q) => (q.key === key ? { ...q, ...p } : q)));
  const updA = (qk: number, ak: number, p: Partial<Ans>) =>
    setQs((l) => l.map((q) => (q.key === qk ? { ...q, answers: q.answers.map((a) => (a.key === ak ? { ...a, ...p } : a)) } : q)));
  const setCorrect = (qk: number, ak: number) =>
    setQs((l) => l.map((q) => (q.key === qk ? { ...q, answers: q.answers.map((a) => ({ ...a, correct: a.key === ak })) } : q)));

  // Bilgi testinde sonuç eşiklerini 0'dan soru sayısına eşit aralıklarla dağıt
  const spread = () =>
    setResults((rs) => {
      const n = qs.length;
      return rs.map((r, i) => ({ ...r, minScore: rs.length === 1 ? 0 : Math.round((i * n) / rs.length) }));
    });

  const save = async () => {
    setErr("");
    setBusy(true);
    try {
      const coverP = picPayload(cover);
      const payload = {
        type,
        title,
        description: desc,
        category: cat,
        ...("image" in coverP ? { cover: coverP.image } : {}),
        results: results.map((r) => ({
          ...(r.id ? { id: r.id } : {}),
          key: r.key,
          title: r.title,
          description: r.description,
          minScore: r.minScore,
          ...picPayload(r),
        })),
        questions: qs.map((q) => ({
          ...(q.id ? { id: q.id } : {}),
          text: q.text,
          ...picPayload(q),
          answers: q.answers.map((a) => ({
            ...(a.id ? { id: a.id } : {}),
            text: a.text,
            correct: a.correct,
            ...(a.resultKey ? { resultKey: a.resultKey } : {}),
          })),
        })),
      };
      const r = editing
        ? await api<{ id: string }>(`/api/quizzes/${initial!.id}`, payload, "PATCH")
        : await api<{ id: string }>("/api/quizzes", payload);
      toast(editing ? "Değişiklikler kaydedildi" : "Test yayınlandı");
      router.push(`/test/${r.id}`);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const trivia = type === "TRIVIA";
  const sortedR = trivia ? [...results].sort((a, b) => a.minScore - b.minScore) : results;

  return (
    <div className="form qb">
      <h1>{editing ? "Testi düzenle" : "Test oluştur"}</h1>
      {editing && (
        <p className="warn" style={{ fontWeight: 600 }}>
          Test türü değiştirilemez. Sildiğin bir sonucu almış oyuncuların kayıtları da silinir; var olan sonuçların istatistikleri korunur.
        </p>
      )}

      <div className="qb-type" role="radiogroup" aria-label="Test türü">
        <button type="button" role="radio" aria-checked={!trivia} className={!trivia ? "on" : undefined} onClick={() => setType("PERSONALITY")} disabled={editing && trivia}>
          <b>Kişilik testi</b>
          <span>Her cevap bir sonuca puan verir. Örn. “Hangi Türk yemeğisin?”</span>
        </button>
        <button type="button" role="radio" aria-checked={trivia} className={trivia ? "on" : undefined} onClick={() => setType("TRIVIA")} disabled={editing && !trivia}>
          <b>Bilgi testi</b>
          <span>Her sorunun bir doğru cevabı var; sonuç doğru sayısına göre çıkar.</span>
        </button>
      </div>

      <div className="fg">
        <label>
          Başlık
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} placeholder={trivia ? "Örn. Türkiye coğrafyasını ne kadar biliyorsun?" : "Örn. Hangi Türk yemeğisin?"} />
        </label>
        <label>
          Kategori
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Açıklama
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} maxLength={300} placeholder="Kısa bir açıklama (isteğe bağlı)" />
      </label>
      <div className="coverbox">
        <ImagePick value={picSrc(cover)} onChange={(v) => setCover((c) => ({ ...c, ...picSet(c, v) }))} label="Kapak resmi (isteğe bağlı, 16:10)" aspect={16 / 10} />
        <span className="muted" style={{ fontSize: 13, alignSelf: "center" }}>
          Kapak yoksa başlıktan renkli bir kapak oluşturulur.
        </span>
      </div>

      <section className="qb-sec">
        <div className="qb-h">
          <h2>Sonuçlar</h2>
          <span className="muted">{results.length}/{L.maxR}</span>
          {trivia && (
            <button type="button" onClick={spread} style={{ marginInlineStart: "auto" }}>
              Eşikleri otomatik dağıt
            </button>
          )}
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>
          {trivia
            ? "Her sonucun bir puan eşiği var: “en az kaç doğru” yapan bu sonucu alır. Bir sonucun eşiği 0 olmalı."
            : "Oyuncu, cevaplarının en çok işaret ettiği sonucu alır. Önce sonuçları yaz, sonra sorulardaki her cevabı bir sonuca bağla."}
        </p>
        <div className="qb-results">
          {sortedR.map((r, i) => (
            <div key={r.key} className="qb-card">
              <div className="qb-row">
                <b className="no">{i + 1}</b>
                <input value={r.title} onChange={(e) => updR(r.key, { title: e.target.value })} maxLength={80} placeholder={trivia ? "Örn. Coğrafya uzmanı!" : "Örn. Mantı"} aria-label={`${i + 1}. sonuç başlığı`} />
                <button type="button" className="x" disabled={results.length <= L.minR} onClick={() => {
                    setResults((rs) => rs.filter((x) => x.key !== r.key));
                    // bu sonuca bağlı cevapların bağlantısını kaldır ki yeniden seçilsin
                    setQs((l) => l.map((q) => ({ ...q, answers: q.answers.map((an) => (an.resultKey === r.key ? { ...an, resultKey: "" } : an)) })));
                  }}
                  aria-label="Sonucu sil"
                >
                  ×
                </button>
              </div>
              {trivia && (
                <label className="thr">
                  En az
                  <input type="number" min={0} max={qs.length} value={r.minScore} onChange={(e) => updR(r.key, { minScore: Math.max(0, Math.min(qs.length, Number(e.target.value) || 0)) })} />
                  doğru
                </label>
              )}
              <textarea value={r.description} onChange={(e) => updR(r.key, { description: e.target.value })} rows={2} maxLength={600} placeholder="Sonuç açıklaması (isteğe bağlı)" aria-label="Sonuç açıklaması" />
              <ImagePick value={picSrc(r)} onChange={(v) => updR(r.key, picSet(r, v))} label="Sonuç resmi (isteğe bağlı)" />
            </div>
          ))}
        </div>
        {results.length < L.maxR && (
          <button type="button" onClick={() => setResults((rs) => [...rs, newR()])}>
            + Sonuç ekle
          </button>
        )}
      </section>

      <section className="qb-sec">
        <div className="qb-h">
          <h2>Sorular</h2>
          <span className="muted">{qs.length}/{L.maxQ}</span>
        </div>
        {qs.map((q, i) => (
          <div key={q.key} className="qb-card">
            <div className="qb-row">
              <b className="no">{i + 1}</b>
              <input value={q.text} onChange={(e) => updQ(q.key, { text: e.target.value })} maxLength={200} placeholder="Soru metni" aria-label={`${i + 1}. soru`} />
              <button type="button" className="x" disabled={qs.length <= L.minQ} onClick={() => setQs((l) => l.filter((x) => x.key !== q.key))} aria-label="Soruyu sil">
                ×
              </button>
            </div>
            <ImagePick value={picSrc(q)} onChange={(v) => updQ(q.key, picSet(q, v))} label="Soru resmi (isteğe bağlı)" />
            <div className="qb-answers">
              {q.answers.map((a, j) => (
                <div key={a.key} className={`qb-ans${trivia && a.correct ? " ok" : ""}`}>
                  <span className="lt">{"ABCDEF"[j]}</span>
                  <input value={a.text} onChange={(e) => updA(q.key, a.key, { text: e.target.value })} maxLength={120} placeholder="Cevap" aria-label={`${i + 1}. soru, ${"ABCDEF"[j]} cevabı`} />
                  {trivia ? (
                    <label className="corr">
                      <input type="radio" name={`c${q.key}`} checked={a.correct} onChange={() => setCorrect(q.key, a.key)} />
                      Doğru
                    </label>
                  ) : (
                    <select value={a.resultKey} onChange={(e) => updA(q.key, a.key, { resultKey: e.target.value })} aria-label="Bu cevabın sonucu">
                      <option value="">Sonuç seç…</option>
                      {results.map((r, ri) => (
                        <option key={r.key} value={r.key}>
                          → {r.title || `${ri + 1}. sonuç`}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    className="x"
                    disabled={q.answers.length <= L.minA}
                    onClick={() => updQ(q.key, { answers: q.answers.filter((x) => x.key !== a.key) })}
                    aria-label="Cevabı sil"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            {q.answers.length < L.maxA && (
              <button type="button" className="addans" onClick={() => updQ(q.key, { answers: [...q.answers, newAns()] })}>
                + Cevap ekle
              </button>
            )}
          </div>
        ))}
        {qs.length < L.maxQ && (
          <button type="button" onClick={() => setQs((l) => [...l, newQ()])}>
            + Soru ekle
          </button>
        )}
      </section>

      <p className="err" role="alert">
        {err}
      </p>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button className="pri" onClick={save} disabled={busy} style={{ minHeight: 52, fontSize: 17 }}>
          {busy ? "Kaydediliyor…" : editing ? "Değişiklikleri kaydet" : "Testi yayınla"}
        </button>
      </div>
    </div>
  );
}
