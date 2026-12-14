import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { route } from "@/lib/api";
import { ONLINE_MS, advanceIfDue, loadRoom, playerByToken, remainingSec } from "@/lib/party";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

// Odanın anlık durumu (oyuncular 1-2 saniyede bir sorar)
export const GET = route<Ctx>(async (req, { params }) => {
  const { code } = await params;
  const token = req.headers.get("x-party-token"); // adres çubuğunda görünmesin diye başlıkta
  let room = await loadRoom(code);
  const me = await playerByToken(room.id, token);
  if (me) await prisma.partyPlayer.update({ where: { id: me.id }, data: { lastSeen: new Date() } });
  if (await advanceIfDue(room)) room = await loadRoom(code);

  const now = Date.now();
  const q = room.qIndex >= 0 ? room.quiz.questions[room.qIndex] : undefined;
  const answers = q ? await prisma.partyAnswer.findMany({ where: { roomId: room.id, qIndex: room.qIndex }, select: { playerId: true, answerId: true, points: true } }) : [];
  const mine = me ? answers.find((a) => a.playerId === me.id) : undefined;
  const showAnswer = room.state === "reveal";

  return NextResponse.json({
    code: room.code,
    state: room.state,
    quizTitle: room.quiz.title,
    qIndex: room.qIndex,
    qCount: room.quiz.questions.length,
    timeLimit: room.timeLimit,
    remaining: room.state === "question" ? remainingSec(room, now) : 0,
    me: me ? { id: me.id, name: me.name, isHost: me.isHost, answerId: mine?.answerId ?? null, points: mine?.points ?? null } : null,
    players: room.players
      .map((p) => ({
        id: p.id,
        name: p.name,
        score: p.score,
        isHost: p.isHost,
        online: now - p.lastSeen.getTime() < ONLINE_MS,
        answered: answers.some((a) => a.playerId === p.id),
        gained: showAnswer ? (answers.find((a) => a.playerId === p.id)?.points ?? 0) : null,
      }))
      .sort((a, b) => b.score - a.score),
    question:
      q && room.state !== "end"
        ? { text: q.text, imageId: q.imageId, answers: q.answers.map((a) => ({ id: a.id, text: a.text })) }
        : null,
    // doğru cevap ve dağılım yalnızca süre bitince gösterilir
    reveal:
      q && room.state === "reveal"
        ? {
            correctId: q.answers.find((a) => a.correct)?.id ?? null,
            counts: Object.fromEntries(q.answers.map((a) => [a.id, answers.filter((x) => x.answerId === a.id).length])),
          }
        : null,
  });
});
