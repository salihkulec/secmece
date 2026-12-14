import { randomBytes } from "node:crypto";
import { prisma } from "./db";
import { ApiError } from "./api";

export const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // karışan harfler yok (0/O, 1/I)
export const ONLINE_MS = 30_000; // bu süredir ses vermeyen oyuncu çevrimdışı sayılır
export const ROOM_TTL_MS = 6 * 3600_000;
export const MAX_PLAYERS = 30;

export const newCode = () => Array.from(randomBytes(5), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
export const newToken = () => randomBytes(24).toString("base64url");

/** Doğru cevap 500 puan + kalan süreye göre en fazla 500 bonus */
export const partyPoints = (correct: boolean, remainingSec: number, limit: number) =>
  correct ? 500 + Math.round((500 * Math.max(0, Math.min(remainingSec, limit))) / limit) : 0;

export async function loadRoom(code: string) {
  const room = await prisma.partyRoom.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      quiz: {
        select: {
          id: true,
          title: true,
          questions: {
            orderBy: { sort: "asc" },
            select: { id: true, text: true, imageId: true, answers: { orderBy: { sort: "asc" }, select: { id: true, text: true, correct: true } } },
          },
        },
      },
      players: { orderBy: { joinedAt: "asc" } },
    },
  });
  if (!room || Date.now() - room.createdAt.getTime() > ROOM_TTL_MS) throw new ApiError(404, "Parti bulunamadı ya da süresi doldu");
  return room;
}
export type Room = Awaited<ReturnType<typeof loadRoom>>;

export const remainingSec = (room: Pick<Room, "qStartedAt" | "timeLimit">, now = Date.now()) =>
  room.qStartedAt ? Math.max(0, room.timeLimit - (now - room.qStartedAt.getTime()) / 1000) : 0;

/**
 * Süre bittiyse ya da çevrimiçi herkes cevap verdiyse soruyu "cevap gösterimi"ne geçirir.
 * Durum değiştiyse true döner. Aynı anda gelen isteklerde yalnızca biri geçirir.
 */
export async function advanceIfDue(room: Room): Promise<boolean> {
  if (room.state !== "question") return false;
  const now = Date.now();
  let due = remainingSec(room, now) <= 0;
  if (!due) {
    const online = room.players.filter((p) => now - p.lastSeen.getTime() < ONLINE_MS);
    const answered = await prisma.partyAnswer.count({ where: { roomId: room.id, qIndex: room.qIndex } });
    due = online.length > 0 && answered >= online.length;
  }
  if (!due) return false;
  const r = await prisma.partyRoom.updateMany({ where: { id: room.id, state: "question", qIndex: room.qIndex }, data: { state: "reveal" } });
  return r.count > 0;
}

export async function playerByToken(roomId: string, token: string | null | undefined) {
  if (!token) return null;
  const p = await prisma.partyPlayer.findUnique({ where: { token } });
  return p && p.roomId === roomId ? p : null;
}

/** Eski partileri arada bir temizle */
export async function sweepOldRooms() {
  await prisma.partyRoom.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - ROOM_TTL_MS) } } }).catch(() => null);
}
