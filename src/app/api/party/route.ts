import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { newCode, newToken, sweepOldRooms } from "@/lib/party";

const schema = z.object({
  quizId: z.string().min(1),
  timeLimit: z.coerce.number().int().min(5).max(60).default(20),
});

// Yeni parti: yalnızca giriş yapmış kullanıcı kurar ve odaya ilk oyuncu olarak girer
export const POST = route(async (req) => {
  const user = await requireUser();
  const { quizId, timeLimit } = await body(req, schema);
  const quiz = await prisma.quiz.findUnique({ where: { id: quizId }, select: { type: true, _count: { select: { questions: true } } } });
  if (!quiz) throw new ApiError(404, "Test bulunamadı");
  if (quiz.type !== "TRIVIA") throw new ApiError(400, "Partide yalnızca bilgi testleri oynanabilir");
  if (!quiz._count.questions) throw new ApiError(400, "Bu testte soru yok");

  await sweepOldRooms();
  const token = newToken();
  for (let tries = 0; tries < 5; tries++) {
    try {
      const room = await prisma.partyRoom.create({
        data: {
          code: newCode(),
          hostId: user.id,
          quizId,
          timeLimit,
          players: { create: { userId: user.id, name: user.username.slice(0, 20), token, isHost: true } },
        },
        select: { code: true },
      });
      return NextResponse.json({ code: room.code, token });
    } catch (e) {
      // kod çakıştıysa yeni kodla tekrar dene
      if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
    }
  }
  throw new ApiError(500, "Parti kodu üretilemedi, tekrar dene");
});
