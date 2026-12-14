import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { computeResult } from "@/lib/quiz";
import { XP } from "@/lib/level";
import { grantActivityXp } from "@/lib/xp";
import { notifyMilestone } from "@/lib/notify";

type Ctx = { params: Promise<{ id: string }> };

// Cevaplar: her soru için seçilen cevabın id'si (soru sırasıyla). Sonuç sunucuda hesaplanır.
// Bilgi testinin süreli modunda süresi dolan soru için boş metin gelir (yanlış sayılır).
const schema = z.object({ answers: z.array(z.string().max(40)).min(1).max(50) });

export const POST = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { answers } = await body(req, schema);
  const quiz = await prisma.quiz.findUnique({
    where: { id },
    select: {
      type: true,
      title: true,
      authorId: true,
      results: { select: { id: true, sort: true, minScore: true } },
      questions: {
        orderBy: { sort: "asc" },
        select: { id: true, answers: { select: { id: true, questionId: true, correct: true, resultId: true } } },
      },
    },
  });
  if (!quiz) throw new ApiError(404, "Test bulunamadı");
  if (answers.length !== quiz.questions.length) throw new ApiError(400, "Her soruya bir cevap verilmeli");

  const chosen = quiz.questions.map((qu, i) => {
    if (answers[i] === "" && quiz.type === "TRIVIA") return { id: "", questionId: qu.id, correct: false, resultId: null };
    const a = qu.answers.find((x) => x.id === answers[i]);
    if (!a) throw new ApiError(400, `${i + 1}. sorunun cevabı geçersiz`);
    return a;
  });
  const { resultId, score } = computeResult(quiz.type, quiz.results, chosen);

  const user = await getUser();
  const [updated, result] = await prisma.$transaction([
    prisma.quiz.update({ where: { id }, data: { playCount: { increment: 1 } }, select: { playCount: true } }),
    prisma.quizResult.update({
      where: { id: resultId },
      data: { count: { increment: 1 } },
      select: { id: true, title: true, description: true, imageId: true, count: true },
    }),
    prisma.quizPlay.create({ data: { quizId: id, userId: user?.id ?? null, resultId, score } }),
  ]);

  await notifyMilestone(quiz.authorId, updated.playCount, `"${quiz.title}" testin`, `/test/${id}`);
  if (user) await grantActivityXp(user.id, XP.playQuiz);
  return NextResponse.json({
    result,
    share: updated.playCount ? result.count / updated.playCount : 0, // bu sonucu alanların oranı
    score,
    total: quiz.questions.length,
    // bilgi testinde cevap anahtarı: oyun bittikten sonra gösterilir
    review:
      quiz.type === "TRIVIA"
        ? quiz.questions.map((qu, i) => ({ correctId: qu.answers.find((a) => a.correct)?.id ?? null, chosenId: answers[i] }))
        : null,
  });
});
