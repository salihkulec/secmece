// Genel sıralama: önce şampiyonluk sayısı, sonra kazanma oranı, sonra maç sayısı.

type Stat = { wins: number; matches: number; championships: number };

export function rankItems<T extends Stat>(items: T[], playCount: number) {
  const rate = (s: Stat) => (s.matches ? s.wins / s.matches : 0);
  return [...items]
    .sort((a, b) => b.championships - a.championships || rate(b) - rate(a) || b.matches - a.matches)
    .map((it, k) => ({
      ...it,
      rank: k + 1,
      winRate: rate(it),
      champRate: playCount ? it.championships / playCount : 0,
    }));
}
