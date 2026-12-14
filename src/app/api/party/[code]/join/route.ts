import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { MAX_PLAYERS, loadRoom, newToken } from "@/lib/party";

type Ctx = { params: Promise<{ code: string }> };

const schema = z.object({ name: z.string().trim().min(2, "Takma ad en az 2 karakter olmalı").max(20, "Takma ad en fazla 20 karakter olabilir") });

// Partiye katıl: giriş yapmadan da takma adla katılınabilir
export const POST = route<Ctx>(async (req, { params }) => {
  const { code } = await params;
  const { name } = await body(req, schema);
  const room = await loadRoom(code);
  if (room.state === "end") throw new ApiError(400, "Bu parti bitti");
  if (room.players.length >= MAX_PLAYERS) throw new ApiError(400, `Parti dolu (en fazla ${MAX_PLAYERS} kişi)`);
  const user = await getUser();
  const token = newToken();
  try {
    await prisma.partyPlayer.create({ data: { roomId: room.id, userId: user?.id ?? null, name, token } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ApiError(400, "Bu takma ad partide kullanılıyor, başka bir ad seç");
    throw e;
  }
  return NextResponse.json({ token });
});
