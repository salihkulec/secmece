// Şikayet nedenleri ve hedef türleri (tarayıcı ve sunucu ortak)
export const REPORT_REASONS = ["Uygunsuz ya da müstehcen içerik", "Hakaret, nefret söylemi", "Spam ya da reklam", "Telif hakkı ihlali", "Yanlış ya da yanıltıcı bilgi", "Diğer"] as const;
export const REPORT_TARGETS = ["tournament", "quiz", "tierlist", "comment", "user"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];
export const TARGET_NAME: Record<ReportTarget, string> = { tournament: "Turnuva", quiz: "Test", tierlist: "Tier list", comment: "Yorum", user: "Kullanıcı" };
