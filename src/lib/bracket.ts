// Turnuva kuralları: sunucu ve istemci aynı fonksiyonları kullanır.

export const MIN_ITEMS = 4;

/** Oynanabilecek tur büyüklükleri: 4, 8, 16... seçenek sayısına kadar (üst sınır yok). */
export const sizesFor = (count: number) => {
  const sizes: number[] = [];
  for (let s = MIN_ITEMS; s <= count; s *= 2) sizes.push(s);
  return sizes;
};

export const roundName = (n: number) =>
  n === 2 ? "Final" : n === 4 ? "Yarı final" : n === 8 ? "Çeyrek final" : `Son ${n}`;

/** Sonuç listesindeki sıraya göre (0 = şampiyon) elendiği turun büyüklüğü. Şampiyon için 1. */
export const eliminatedAt = (rank: number) => (rank === 0 ? 1 : 2 ** Math.ceil(Math.log2(rank + 1)));

export const placeName = (rank: number) => (rank === 0 ? "Şampiyon" : roundName(eliminatedAt(rank)));

/** Bir sonuçtaki her seçeneğin kazandığı ve oynadığı maç sayısı. */
export function matchStats(size: number, rank: number) {
  const rounds = Math.log2(size);
  if (rank === 0) return { wins: rounds, matches: rounds };
  const wins = rounds - Math.log2(eliminatedAt(rank));
  return { wins, matches: wins + 1 };
}

export const isPow2 = (n: number) => Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0;

export const CATEGORIES = ["Yemek", "Teknoloji", "Tasarım", "Seyahat", "Eğlence", "Oyun", "Müzik", "Film & Dizi", "Spor", "Diğer"];

/** Resimsiz seçenekler için isimden türetilen renk tonu. */
export const hueOf = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
