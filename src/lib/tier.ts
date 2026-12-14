// Tier list kuralları ve topluluk sıralaması (sunucu ve tarayıcı ortak; ağır bağımlılık yok)

export type TierRow = { label: string; color: string };
export type RankedRow = TierRow & { items: string[] };

export const DEFAULT_TIERS: TierRow[] = [
  { label: "S", color: "#ff7f7f" },
  { label: "A", color: "#ffbf7f" },
  { label: "B", color: "#ffdf7f" },
  { label: "C", color: "#ffff7f" },
  { label: "D", color: "#bfff7f" },
  { label: "F", color: "#7fffff" },
];

/** Satır renk seçenekleri */
export const TIER_COLORS = ["#ff7f7f", "#ffbf7f", "#ffdf7f", "#ffff7f", "#bfff7f", "#7fff7f", "#7fffff", "#7fbfff", "#7f7fff", "#ff7fff", "#bf7fbf", "#cfcfcf"];

export const TIER_LIMITS = { minRows: 1, maxRows: 12, label: 40 };

/**
 * Topluluk sıralaması: her kayıtlı listede bir seçeneğin satırı 0 (en üst) … T-1 (en alt) arasında puanlanır:
 * puan = 1 - satır/(T-1). Seçeneğin ortalama puanı, şablonun satırlarına geri yerleştirilir.
 * Hiçbir listede yer almamış seçenekler sonuçta yer almaz.
 */
export function communityTiers(tiers: TierRow[], rankings: { tiers: RankedRow[] }[]) {
  const sum = new Map<string, number>();
  const n = new Map<string, number>();
  for (const r of rankings) {
    const T = r.tiers.length;
    r.tiers.forEach((row, i) => {
      const score = T <= 1 ? 1 : 1 - i / (T - 1);
      for (const id of row.items) {
        sum.set(id, (sum.get(id) ?? 0) + score);
        n.set(id, (n.get(id) ?? 0) + 1);
      }
    });
  }
  const N = tiers.length;
  const rows = tiers.map((t) => ({ ...t, items: [] as { id: string; avg: number; votes: number }[] }));
  for (const [id, s] of sum) {
    const votes = n.get(id)!;
    const avg = s / votes;
    const idx = N <= 1 ? 0 : Math.min(N - 1, Math.max(0, Math.round((1 - avg) * (N - 1))));
    rows[idx].items.push({ id, avg, votes });
  }
  for (const r of rows) r.items.sort((a, b) => b.avg - a.avg || b.votes - a.votes);
  return rows;
}

/** Renk metninin (#rrggbb) üstünde okunur yazı rengi */
export const inkOn = (hex: string) => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return "#10131f";
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#10131f" : "#ffffff";
};
