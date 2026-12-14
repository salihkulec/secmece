/** "3 gün önce" gibi göreli zaman. */
export function ago(d: Date | string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(d).getTime()) / 1000));
  const steps: [number, string][] = [
    [60, "saniye"],
    [60, "dakika"],
    [24, "saat"],
    [30, "gün"],
    [12, "ay"],
  ];
  if (s < 30) return "az önce";
  let v = s;
  for (const [n, unit] of steps) {
    if (v < n) return `${v} ${unit} önce`;
    v = Math.floor(v / n);
  }
  return `${v} yıl önce`;
}
