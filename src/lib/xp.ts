import { prisma } from "./db";
import { DAILY_ACTIVITY_CAP, istanbulDay } from "./level";
import { notifyLevelUp } from "./notify";

/**
 * Oynama ve yorumdan XP verir; aynı gün içinde DAILY_ACTIVITY_CAP'i aşmaz.
 * Günlük toplamı ayrı bir tablo tutmadan, bugünkü oynama/yorum sayısından hesaplar.
 */
export async function grantActivityXp(userId: string, amount: number, reason = "") {
  const start = new Date(`${istanbulDay(new Date())}T00:00:00+03:00`);
  const [plays, quizPlays, tierRanks, comments] = await Promise.all([
    prisma.play.count({ where: { userId, createdAt: { gte: start } } }),
    prisma.quizPlay.count({ where: { userId, createdAt: { gte: start } } }),
    prisma.tierRanking.count({ where: { userId, createdAt: { gte: start } } }),
    prisma.comment.count({ where: { userId, createdAt: { gte: start } } }),
  ]);
  // bu işlem zaten kaydedildiği için bugünkü toplam yaklaşık: (oynama + test + tier list) × 5 + yorum × 2
  const today = (plays + quizPlays + tierRanks) * 5 + comments * 2;
  if (today > DAILY_ACTIVITY_CAP) return;
  await grantXp(userId, amount, reason);
}

export async function grantXp(userId: string, amount: number, reason = "") {
  if (amount === 0) return;
  const u = await prisma.user.update({ where: { id: userId }, data: { xp: { increment: amount } }, select: { xp: true } });
  // haftalık liderlik için kaydı tut (hata olursa XP kazanımını bozmasın)
  await prisma.xpLog.create({ data: { userId, amount, reason } }).catch(() => null);
  await notifyLevelUp(userId, u.xp - amount, u.xp);
}
