/** Zevk karnesi: şampiyonunu başka kaç kişinin seçtiğine göre unvan */
export type Taste = { percent: number; plays: number };

export function tasteTitle({ percent, plays }: Taste) {
  if (plays < 5) return { emoji: "🚀", name: "Öncü", text: "Bu turnuvayı ilk oynayanlardansın, ölçüyü sen koyuyorsun." };
  const who = `Oynayanların yaklaşık %${percent} kadarı bu şampiyonu seçti.`;
  if (percent <= 5) return { emoji: "💎", name: "Eşi benzeri yok", text: who };
  if (percent <= 15) return { emoji: "🦄", name: "Sıra dışı", text: who };
  if (percent <= 35) return { emoji: "🎯", name: "Kendine has", text: who };
  return { emoji: "👑", name: "Halkın sesi", text: who };
}
