import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { canManage, requireUser } from "@/lib/auth";
import { decodeImage } from "@/lib/images";
import { quizSchema } from "@/lib/quiz";

type Ctx = { params: Promise<{ id: string }> };

async function ownQuiz(id: string) {
  const user = await requireUser();
  const q = await prisma.quiz.findUnique({
    where: { id },
    select: {
      authorId: true,
      type: true,
      coverId: true,
      results: { select: { id: true, imageId: true } },
      questions: { select: { id: true, imageId: true, answers: { select: { id: true } } } },
    },
  });
  if (!q) throw new ApiError(404, "Test bulunamadı");
  if (!canManage(user, q.authorId)) throw new ApiError(403, "Bu testi yalnızca oluşturan kişi değiştirebilir");
  return { ...q, user };
}

type Img = ReturnType<typeof decodeImage> | null;

// Düzenleme: var olan sonuç/soru/cevaplar id'leriyle güncellenir (sonuç istatistikleri korunur),
// listede olmayanlar silinir, id'si olmayanlar yeni eklenir. Test türü değiştirilemez.
export const PATCH = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const cur = await ownQuiz(id);
  const { user } = cur;
  const q = await body(req, quizSchema);
  if (q.type !== cur.type) throw new ApiError(400, "Test türü düzenlemede değiştirilemez");

  const resById = new Map(cur.results.map((r) => [r.id, r]));
  const qById = new Map(cur.questions.map((x) => [x.id, x]));
  for (const r of q.results) if (r.id && !resById.has(r.id)) throw new ApiError(400, "Sonuçlardan biri bu teste ait değil");
  for (const qu of q.questions) {
    if (qu.id && !qById.has(qu.id)) throw new ApiError(400, "Sorulardan biri bu teste ait değil");
    const own = new Set(qu.id ? qById.get(qu.id)!.answers.map((a) => a.id) : []);
    for (const a of qu.answers) if (a.id && !own.has(a.id)) throw new ApiError(400, "Cevaplardan biri bu soruya ait değil");
  }

  // Resimleri işlemden önce doğrula
  const cover: Img = q.cover ? decodeImage(q.cover, "Kapak", user) : null;
  const resultImgs: Img[] = q.results.map((r) => (r.image ? decodeImage(r.image, `"${r.title}" sonucu`, user) : null));
  const questionImgs: Img[] = q.questions.map((qu, i) => (qu.image ? decodeImage(qu.image, `${i + 1}. soru`, user) : null));

  await prisma.$transaction(
    async (tx) => {
      const orphans: string[] = [];
      const mk = async (d: Img) => (d ? (await tx.image.create({ data: d, select: { id: true } })).id : null);
      /** yeni resim varsa onu, null ise kaldırmayı, yoksa hiçbir şeyi uygula */
      const imgPatch = async (value: string | null | undefined, decoded: Img, oldId: string | null) => {
        if (value === undefined) return {};
        if (oldId) orphans.push(oldId);
        return { imageId: await mk(decoded) };
      };

      // Test bilgileri ve kapak
      let coverPatch = {};
      if (q.cover !== undefined) {
        if (cur.coverId) orphans.push(cur.coverId);
        coverPatch = { coverId: await mk(cover) };
      }
      await tx.quiz.update({ where: { id }, data: { title: q.title, description: q.description, category: q.category, ...coverPatch } });

      // Sonuçlar
      const keepR = new Set(q.results.map((r) => r.id).filter(Boolean));
      const goneR = cur.results.filter((r) => !keepR.has(r.id));
      orphans.push(...goneR.map((r) => r.imageId).filter((x): x is string => !!x));
      if (goneR.length) await tx.quizResult.deleteMany({ where: { id: { in: goneR.map((r) => r.id) } } });
      const keyToId = new Map<string, string>();
      for (const [i, r] of q.results.entries()) {
        const data = { title: r.title, description: r.description, minScore: q.type === "TRIVIA" ? r.minScore : 0, sort: i };
        if (r.id) {
          await tx.quizResult.update({ where: { id: r.id }, data: { ...data, ...(await imgPatch(r.image, resultImgs[i], resById.get(r.id)!.imageId)) } });
          keyToId.set(r.key, r.id);
        } else {
          const row = await tx.quizResult.create({ data: { ...data, quizId: id, imageId: await mk(resultImgs[i]) } });
          keyToId.set(r.key, row.id);
        }
      }

      // Sorular ve cevaplar
      const keepQ = new Set(q.questions.map((x) => x.id).filter(Boolean));
      const goneQ = cur.questions.filter((x) => !keepQ.has(x.id));
      orphans.push(...goneQ.map((x) => x.imageId).filter((x): x is string => !!x));
      if (goneQ.length) await tx.question.deleteMany({ where: { id: { in: goneQ.map((x) => x.id) } } });
      for (const [i, qu] of q.questions.entries()) {
        const answers = qu.answers.map((a, j) => ({
          id: a.id,
          text: a.text,
          sort: j,
          correct: q.type === "TRIVIA" ? a.correct : false,
          resultId: q.type === "PERSONALITY" ? (keyToId.get(a.resultKey ?? "") ?? null) : null,
        }));
        if (qu.id) {
          await tx.question.update({ where: { id: qu.id }, data: { text: qu.text, sort: i, ...(await imgPatch(qu.image, questionImgs[i], qById.get(qu.id)!.imageId)) } });
          const keepA = new Set(answers.map((a) => a.id).filter(Boolean));
          await tx.answer.deleteMany({ where: { questionId: qu.id, id: { notIn: [...keepA] as string[] } } });
          for (const { id: aid, ...a } of answers) {
            if (aid) await tx.answer.update({ where: { id: aid }, data: a });
            else await tx.answer.create({ data: { ...a, questionId: qu.id } });
          }
        } else {
          await tx.question.create({
            data: {
              quizId: id,
              text: qu.text,
              sort: i,
              imageId: await mk(questionImgs[i]),
              answers: { create: answers.map(({ id: _x, ...a }) => a) },
            },
          });
        }
      }

      if (orphans.length) await tx.image.deleteMany({ where: { id: { in: orphans } } });
    },
    { timeout: 30_000 },
  );

  return NextResponse.json({ id });
});

// Testi yalnızca sahibi silebilir; sorular, cevaplar, sonuçlar ve oynamalar zincirleme silinir, resimler elle silinir.
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  const q = await ownQuiz(id);
  const imgs = [q.coverId, ...q.questions.map((x) => x.imageId), ...q.results.map((x) => x.imageId)].filter((x): x is string => !!x);
  await prisma.$transaction([prisma.quiz.delete({ where: { id } }), prisma.image.deleteMany({ where: { id: { in: imgs } } })]);
  return NextResponse.json({ ok: true });
});
