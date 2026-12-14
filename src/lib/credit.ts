/** Otomatik bulunan resmin atıf bilgisi (Vikipedi / Wikimedia Commons) */
export type Credit = { author: string; license: string; licenseUrl?: string; source: string };

export const creditText = (c: Credit) => `Fotoğraf: ${c.author}${c.license ? ` · ${c.license}` : ""} · Vikipedi`;
