// Profil yardımcıları (tarayıcıya da gider)

const TR: Record<string, string> = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u" };

/** "Salih Bey_2" → "salih-bey-2" */
export const slugify = (s: string) =>
  s
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (c) => TR[c] ?? c)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30) || "kullanici";

export const HANDLE_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;
export const RESERVED = new Set(["admin", "api", "ayarlar", "giris", "kayit", "profil", "seçmece", "secmece", "test", "testler", "olustur"]);
export const HANDLE_COOLDOWN_DAYS = 30;

export const SOCIALS = [
  ["youtube", "YouTube", "Kanal adı ya da bağlantı"],
  ["instagram", "Instagram", "Kullanıcı adı"],
  ["x", "X (Twitter)", "Kullanıcı adı"],
  ["tiktok", "TikTok", "Kullanıcı adı"],
  ["twitch", "Twitch", "Kullanıcı adı"],
  ["discord", "Discord", "kullanici ya da davet bağlantısı"],
  ["email", "İletişim e-postası", "ornek@eposta.com"],
] as const;

export type SocialKey = (typeof SOCIALS)[number][0];

/** Sosyal bağlantıyı tıklanabilir adrese çevirir (Discord kullanıcı adı ve e-posta metin olarak kalır). */
export function socialHref(key: SocialKey, v: string): string | null {
  const u = v.trim().replace(/^@/, "");
  if (!u) return null;
  if (/^https?:\/\//i.test(u)) return u;
  switch (key) {
    case "youtube":
      return `https://www.youtube.com/@${encodeURIComponent(u)}`;
    case "instagram":
      return `https://www.instagram.com/${encodeURIComponent(u)}`;
    case "x":
      return `https://x.com/${encodeURIComponent(u)}`;
    case "tiktok":
      return `https://www.tiktok.com/@${encodeURIComponent(u)}`;
    case "twitch":
      return `https://www.twitch.tv/${encodeURIComponent(u)}`;
    case "email":
      return `mailto:${u}`;
    default:
      return null;
  }
}
