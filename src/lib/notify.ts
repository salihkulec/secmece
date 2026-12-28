import { prisma } from "./db";
import { levelInfo } from "./level";

export type NotifyType = "comment" | "like" | "tierlist" | "milestone" | "level" | "moderation";

/**
 * Bildirim oluşturur. Alıcı yoksa ya da kişi kendi içeriğine bir şey yaptıysa bildirim gitmez.
 * Bildirim hatası asıl işlemi bozmasın diye hata yutulur.
 */
export async function notify(n: { userId: string | null | undefined; actorId?: string | null; type: NotifyType; text: string; link: string; dedupe?: boolean }) {
  if (!n.userId || (n.actorId && n.actorId === n.userId)) return;
  try {
    // beğeni gibi aç-kapa işlemlerde aynı kişiden okunmamış aynı bildirim varsa tekrar gönderme
    if (n.dedupe) {
      const had = await prisma.notification.findFirst({ where: { userId: n.userId, actorId: n.actorId ?? null, type: n.type, link: n.link, read: false }, select: { id: true } });
      if (had) return;
    }
    await prisma.notification.create({ data: { userId: n.userId, actorId: n.actorId ?? null, type: n.type, text: n.text, link: n.link } });
  } catch (e) {
    console.error("Bildirim oluşturulamadı", e);
  }
}

const MILESTONES = [10, 50, 100, 250, 500, 1000, 5000, 10000];

/** Oynanma sayısı bir eşiğe ulaştıysa içeriğin sahibine haber ver */
export async function notifyMilestone(userId: string | null | undefined, count: number, what: string, link: string) {
  if (!MILESTONES.includes(count)) return;
  await notify({ userId, type: "milestone", text: `🎉 ${what} ${count.toLocaleString("tr-TR")} kez oynandı!`, link });
}

/** XP değişince seviye atladıysa bildir */
export async function notifyLevelUp(userId: string, oldXp: number, newXp: number) {
  const a = levelInfo(oldXp).level;
  const b = levelInfo(newXp).level;
  if (b > a) await notify({ userId, type: "level", text: `⭐ Seviye ${b} oldun! Rozetin: ${levelInfo(newXp).badge.name}`, link: "/benim" });
}
