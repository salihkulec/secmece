import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { loadRoom, partyPoints, playerByToken, remainingSec } from "@/lib/party";

type Ctx = { params: Promise<{ code: string }> };

const schema = z.object({ token: z.string().min(10).max(100), answerId: z.string().min(1).max(40) });

// Soruya cevap ver: soru başına bir kez, süre içinde. Puan sunucuda hesaplanır.
export const POST = route<Ctx>(async (req, { params }) => {
  const { code } = await params;
  const { token, answerId } = await body(req, schema);
  const room = await loadRoom(code);
  const me = await playerByToken(room.id, token);
  if (!me) throw new ApiError(403, "Bu partide değilsin");
  if (room.state !== "question") throw new ApiError(400, "Şu an cevap verilemez");
  const left = remainingSec(room);
  if (left <= 0) throw new ApiError(400, "Süre doldu");
  const q = room.quiz.questions[room.qIndex];
  const a = q?.answers.find((x) => x.id === answerId);
  if (!a) throw new ApiError(400, "Geçersiz cevap");

  const points = partyPoints(a.correct, left, room.timeLimit);
  try {
    await prisma.$transaction([
      prisma.partyAnswer.create({ data: { roomId: room.id, playerId: me.id, qIndex: room.qIndex, answerId, correct: a.correct, points } }),
      prisma.partyPlayer.update({ where: { id: me.id }, data: { score: { increment: points }, lastSeen: new Date() } }),
    ]);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ApiError(400, "Bu soruya zaten cevap verdin");
    throw e;
  }
  return NextResponse.json({ ok: true });
});
