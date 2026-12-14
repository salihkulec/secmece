// Seviye sistemi (sunucu ve tarayıcı ortak). Seviye n için gereken toplam XP: 50 · n · (n − 1)
// Seviye 1: 0, 2: 100, 3: 300, 4: 600, 5: 1.000, 10: 4.500, 20: 19.000 XP

export const XP = {
  checkIn: 10, // günlük giriş
  playTournament: 5, // turnuva bitirme
  playQuiz: 5, // test çözme
  saveTierList: 5, // tier list kaydetme
  comment: 2, // yorum yazma
  createGame: 50, // turnuva ya da test yayınlama
} as const;

/** Gün başına oynama/yorumdan kazanılabilecek en fazla XP (XP kasılmasına karşı) */
export const DAILY_ACTIVITY_CAP = 100;

export const xpForLevel = (n: number) => 50 * n * (n - 1);

export function levelInfo(xp: number) {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const from = xpForLevel(level);
  const to = xpForLevel(level + 1);
  const badge =
    level >= 20 ? { name: "Elmas", color: "#4cc9f0" } : level >= 10 ? { name: "Altın", color: "#e0a800" } : level >= 5 ? { name: "Gümüş", color: "#8a94a6" } : { name: "Bronz", color: "#c46a2b" };
  return { level, from, to, progress: (xp - from) / (to - from), badge };
}

/** İstanbul saatine göre takvim günü (günlük giriş için) */
export const istanbulDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
