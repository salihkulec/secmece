/** Sitenin herkese açık adresi: site haritası ve paylaşım önizlemeleri bunu kullanır. */
const raw = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "http://localhost:3000";
export const SITE_URL = (/^https?:\/\//.test(raw) ? raw : `https://${raw}`).replace(/\/+$/, "");
