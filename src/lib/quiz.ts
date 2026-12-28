import { z } from "zod";
import { CATEGORIES } from "./bracket";

import { QUIZ_LIMITS } from "./quizMeta";

export { QUIZ_LIMITS, QUIZ_TYPE_NAME } from "./quizMeta";

// ---------- Sonuç hesaplama (sunucu kullanır; testle doğrulanır) ----------
type CResult = { id: string; sort: number; minScore: number };
type CAnswer = { id: string; questionId: string; correct: boolean; resultId: string | null };

/**
 * Kişilik testi: seçilen cevapların puan verdiği sonuçlar sayılır, en çok puanı alan kazanır
 * (eşitlikte, eşit olanlardan en son seçilen). Bilgi testi: doğru sayısı = puan; puanı karşılayan
 * en yüksek eşikli sonuç seçilir.
 */
export function computeResult(type: "PERSONALITY" | "TRIVIA", results: CResult[], chosen: CAnswer[]) {
  const sorted = [...results].sort((a, b) => a.sort - b.sort);
  if (type === "TRIVIA") {
    const score = chosen.filter((a) => a.correct).length;
    const eligible = sorted.filter((r) => r.minScore <= score).sort((a, b) => b.minScore - a.minScore || a.sort - b.sort);
    return { resultId: (eligible[0] ?? sorted[0]).id, score };
  }
  const tally = new Map<string, number>();
  for (const a of chosen) if (a.resultId) tally.set(a.resultId, (tally.get(a.resultId) ?? 0) + 1);
  const top = Math.max(0, ...tally.values());
  // Listede önce gelen kazansaydı çok sonuçlu testlerde baştaki sonuçlar haksız yere öne geçerdi
  const best = [...chosen].reverse().find((a) => a.resultId && tally.get(a.resultId) === top)?.resultId;
  return { resultId: best ?? sorted[0].id, score: null as number | null };
}

// ---------- Oluşturma isteği ----------
// resim: data URL = yeni resim, null = resmi kaldır (düzenleme), yok = olduğu gibi bırak
const img = z.string().max(700_000).nullable().optional();

export const quizSchema = z
  .object({
    type: z.enum(["PERSONALITY", "TRIVIA"]),
    title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı").max(90),
    description: z.string().trim().max(300).default(""),
    category: z.enum(CATEGORIES as [string, ...string[]], { message: "Geçersiz kategori" }),
    cover: img,
    results: z
      .array(
        z.object({
          id: z.string().optional(), // düzenlemede var olan sonuç
          key: z.string().min(1).max(40),
          title: z.string().trim().min(1, "Her sonucun bir başlığı olmalı").max(80),
          description: z.string().trim().max(600).default(""),
          image: img,
          minScore: z.number().int().min(0).max(QUIZ_LIMITS.maxQ).default(0),
        }),
      )
      .min(QUIZ_LIMITS.minR, `En az ${QUIZ_LIMITS.minR} sonuç gerekli`)
      .max(QUIZ_LIMITS.maxR, `En fazla ${QUIZ_LIMITS.maxR} sonuç olabilir`),
    questions: z
      .array(
        z.object({
          id: z.string().optional(), // düzenlemede var olan soru
          text: z.string().trim().min(1, "Her sorunun bir metni olmalı").max(200),
          image: img,
          answers: z
            .array(
              z.object({
                id: z.string().optional(), // düzenlemede var olan cevap
                text: z.string().trim().min(1, "Her cevabın bir metni olmalı").max(120),
                correct: z.boolean().default(false),
                resultKey: z.string().max(40).optional(),
              }),
            )
            .min(QUIZ_LIMITS.minA, `Her soruda en az ${QUIZ_LIMITS.minA} cevap olmalı`)
            .max(QUIZ_LIMITS.maxA, `Bir soruda en fazla ${QUIZ_LIMITS.maxA} cevap olabilir`),
        }),
      )
      .min(QUIZ_LIMITS.minQ, `En az ${QUIZ_LIMITS.minQ} soru gerekli`)
      .max(QUIZ_LIMITS.maxQ, `En fazla ${QUIZ_LIMITS.maxQ} soru olabilir`),
  })
  .superRefine((q, ctx) => {
    const keys = new Set(q.results.map((r) => r.key));
    if (keys.size !== q.results.length) ctx.addIssue({ code: "custom", message: "Sonuç anahtarları tekrar ediyor" });
    q.questions.forEach((qu, i) => {
      if (q.type === "TRIVIA" && qu.answers.filter((a) => a.correct).length !== 1) {
        ctx.addIssue({ code: "custom", message: `${i + 1}. soruda tam olarak bir doğru cevap işaretlenmeli` });
      }
      if (q.type === "PERSONALITY" && qu.answers.some((a) => !a.resultKey || !keys.has(a.resultKey))) {
        ctx.addIssue({ code: "custom", message: `${i + 1}. sorudaki her cevap için bir sonuç seçilmeli` });
      }
    });
    if (q.type === "TRIVIA") {
      const mins = q.results.map((r) => r.minScore);
      if (new Set(mins).size !== mins.length) ctx.addIssue({ code: "custom", message: "İki sonucun puan eşiği aynı olamaz" });
      if (!mins.includes(0)) ctx.addIssue({ code: "custom", message: "Bir sonucun eşiği 0 olmalı (en düşük puan için)" });
      if (mins.some((m) => m > q.questions.length)) ctx.addIssue({ code: "custom", message: "Puan eşiği soru sayısından büyük olamaz" });
    }
    if (q.type === "PERSONALITY") {
      const used = new Set(q.questions.flatMap((qu) => qu.answers.map((a) => a.resultKey)));
      const unused = q.results.filter((r) => !used.has(r.key)).map((r) => r.title);
      if (unused.length) ctx.addIssue({ code: "custom", message: `Hiçbir cevabın seçmediği sonuç var: ${unused.join(", ")}` });
    }
  });

export type QuizInput = z.infer<typeof quizSchema>;
