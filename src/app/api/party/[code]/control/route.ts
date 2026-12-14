import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { loadRoom, playerByToken } from "@/lib/party";
import { XP } from "@/lib/level";
import { grantActivityXp } from "@/lib/xp";

type Ctx = { params: Promise<{ code: string }> };

const schema = z.object({
  token: z.string().min(10).max(100),
  action: z.enum(["start", "next", "reveal", "end", "kick"]),
  playerId: z.string().optional(),
});

// Partiyi kuran kişinin düğmeleri: başlat, cevabı göster, sonraki soru, bitir, oyuncu çıkar
export const POST = route<Ctx>(async (req, { params }) => {
  const { code } = await params;
  const { token, action, playerId } = await body(req, schema);
  const room = await loadRoom(code);
  const me = await playerByToken(room.id, token);
  if (!me?.isHost) throw new ApiError(403, "Bunu yalnızca partiyi kuran kişi yapabilir");
  const count = room.quiz.questions.length;

  if (action === "kick") {
    const p = room.players.find((x) => x.id === playerId);
    if (!p || p.isHost) throw new ApiError(400, "Oyuncu bulunamadı");
    await prisma.partyPlayer.delete({ where: { id: p.id } });
    return NextResponse.json({ ok: true });
  }

  if (action === "reveal") {
    if (room.state !== "question") throw new ApiError(400, "Şu an soru yok");
    await prisma.partyRoom.updateMany({ where: { id: room.id, state: "question", qIndex: room.qIndex }, data: { state: "reveal" } });
    return NextResponse.json({ ok: true });
  }

  const finish = async () => {
    await prisma.partyRoom.update({ where: { id: room.id }, data: { state: "end" } });
    // giriş yapmış oyunculara test çözme XP'si (günlük sınır geçerli)
    for (const p of room.players) if (p.userId) await grantActivityXp(p.userId, XP.playQuiz);
  };

  if (action === "end") {
    if (room.state === "end") return NextResponse.json({ ok: true });
    await finish();
    return NextResponse.json({ ok: true });
  }

  // start (lobiden) ya da next (cevap gösteriminden)
  if (action === "start" && room.state !== "lobby") throw new ApiError(400, "Parti zaten başladı");
  if (action === "next" && room.state !== "reveal") throw new ApiError(400, "Önce bu sorunun cevabı gösterilmeli");
  const nextIndex = room.qIndex + 1;
  if (nextIndex >= count) {
    await finish();
    return NextResponse.json({ ok: true });
  }
  await prisma.partyRoom.updateMany({
    where: { id: room.id, state: room.state, qIndex: room.qIndex },
    data: { state: "question", qIndex: nextIndex, qStartedAt: new Date() },
  });
  return NextResponse.json({ ok: true });
});
