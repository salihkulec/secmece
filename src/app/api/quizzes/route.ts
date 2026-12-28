import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { body, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { decodeImage } from "@/lib/images";
import { quizSchema } from "@/lib/quiz";
import { XP } from "@/lib/level";
import { grantXp } from "@/lib/xp";

// Yeni test oluştur
export const POST = route(async (req) => {
  const user = await requireUser();
  const q = await body(req, quizSchema);

  // Resimleri önce doğrula: hatalı resimde hiçbir şey yazılmasın
  const cover = q.cover ? decodeImage(q.cover, "Kapak", user) : null;
  const resultImgs = q.results.map((r) => (r.image ? decodeImage(r.image, `"${r.title}" sonucu`, user) : null));
  const questionImgs = q.questions.map((qu, i) => (qu.image ? decodeImage(qu.image, `${i + 1}. soru`, user) : null));

  const id = await prisma.$transaction(
    async (tx) => {
      const mk = async (d: ReturnType<typeof decodeImage> | null) => (d ? (await tx.image.create({ data: d, select: { id: true } })).id : null);
      const quiz = await tx.quiz.create({
        data: { type: q.type, title: q.title, description: q.description, category: q.category, authorId: user.id, coverId: await mk(cover) },
      });
      const keyToId = new Map<string, string>();
      for (const [i, r] of q.results.entries()) {
        const row = await tx.quizResult.create({
          data: {
            quizId: quiz.id,
            title: r.title,
            description: r.description,
            minScore: q.type === "TRIVIA" ? r.minScore : 0,
            sort: i,
            imageId: await mk(resultImgs[i]),
          },
        });
        keyToId.set(r.key, row.id);
      }
      for (const [i, qu] of q.questions.entries()) {
        await tx.question.create({
          data: {
            quizId: quiz.id,
            text: qu.text,
            sort: i,
            imageId: await mk(questionImgs[i]),
            answers: {
              create: qu.answers.map((a, j) => ({
                text: a.text,
                sort: j,
                correct: q.type === "TRIVIA" ? a.correct : false,
                resultId: q.type === "PERSONALITY" ? keyToId.get(a.resultKey!) : null,
              })),
            },
          },
        });
      }
      return quiz.id;
    },
    { timeout: 30_000 },
  );

  await grantXp(user.id, XP.createGame);
  return NextResponse.json({ id });
});
