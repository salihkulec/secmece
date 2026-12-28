import crypto from "node:crypto";
import { prisma } from "./db";
import { istanbulDay } from "./level";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|curl|wget|python/i;
const KEEP_DAYS = 90;

/** Gün + IP + tarayıcı özeti. Gün değişince özet de değişir; ham IP hiçbir yere yazılmaz. */
function visitorHash(req: Request, day: string) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "yerel";
  const secret = process.env.DATABASE_URL ?? "";
  return crypto.createHmac("sha256", secret).update(`${day}|${ip}|${req.headers.get("user-agent") ?? ""}`).digest("hex").slice(0, 32);
}

// aynı ziyaretçi dakikada en fazla 60 görüntüleme sayılır (sunucu başına, bellekte)
const recent = new Map<string, { from: number; n: number }>();
function tooMany(hash: string) {
  const now = Date.now();
  if (recent.size > 5000) recent.clear();
  const r = recent.get(hash);
  if (!r || now - r.from > 60_000) {
    recent.set(hash, { from: now, n: 1 });
    return false;
  }
  return ++r.n > 60;
}

export async function recordHit(req: Request, rawPath: string) {
  if (BOT.test(req.headers.get("user-agent") ?? "bot")) return;
  const path = rawPath.replace(/\/+$/, "") || "/";
  if (!/^\/[a-z0-9\-_/]*$/i.test(path) || /^\/(admin|api)(\/|$)/.test(path)) return;
  const day = istanbulDay(new Date());
  const hash = visitorHash(req, day);
  if (tooMany(hash)) return;
  await Promise.all([
    prisma.dailyPath.upsert({ where: { day_path: { day, path } }, create: { day, path, views: 1 }, update: { views: { increment: 1 } } }),
    prisma.dailyVisitor.upsert({ where: { day_hash: { day, hash } }, create: { day, hash }, update: { lastSeen: new Date() } }),
  ]);
  // eski kayıtları arada bir temizle
  if (Math.random() < 0.01) {
    const old = istanbulDay(new Date(Date.now() - KEEP_DAYS * 864e5));
    await Promise.all([prisma.dailyPath.deleteMany({ where: { day: { lt: old } } }), prisma.dailyVisitor.deleteMany({ where: { day: { lt: old } } })]);
  }
}

const PAGE_NAMES: Record<string, string> = {
  "/": "Ana sayfa",
  "/turnuvalar": "Turnuvalar",
  "/testler": "Testler",
  "/tierlist": "Tier listler",
  "/yuksek-alcak": "Yüksek mi Alçak mı",
  "/sayi-tahmin": "Sayı Tahmini",
  "/kelime": "Kelime",
  "/parti": "Parti",
  "/cografya": "Coğrafya",
  "/liderlik": "Liderlik tablosu",
  "/olustur": "Oyun oluştur",
};

export async function siteStats(days = 14) {
  const list = Array.from({ length: days }, (_, i) => istanbulDay(new Date(Date.now() - (days - 1 - i) * 864e5)));
  const from = list[0];
  const [views, visitors, top, online] = await Promise.all([
    prisma.dailyPath.groupBy({ by: ["day"], where: { day: { gte: from } }, _sum: { views: true } }),
    prisma.dailyVisitor.groupBy({ by: ["day"], where: { day: { gte: from } }, _count: { hash: true } }),
    prisma.dailyPath.groupBy({ by: ["path"], where: { day: { gte: from } }, _sum: { views: true }, orderBy: { _sum: { views: "desc" } }, take: 10 }),
    prisma.dailyVisitor.count({ where: { lastSeen: { gte: new Date(Date.now() - 5 * 60_000) } } }),
  ]);
  const v = new Map(views.map((x) => [x.day, x._sum.views ?? 0]));
  const u = new Map(visitors.map((x) => [x.day, x._count.hash]));

  // içerik sayfalarının başlıklarını bul
  const ids = (re: RegExp) => top.map((t) => re.exec(t.path)?.[1]).filter((x): x is string => !!x);
  const [tours, quizzes, tiers] = await Promise.all([
    prisma.tournament.findMany({ where: { id: { in: ids(/^\/t\/([^/]+)/) } }, select: { id: true, title: true } }),
    prisma.quiz.findMany({ where: { id: { in: ids(/^\/test\/([^/]+)/) } }, select: { id: true, title: true } }),
    prisma.tierTemplate.findMany({ where: { id: { in: ids(/^\/tierlist\/([^/]+)/) } }, select: { id: true, title: true } }),
  ]);
  const titles = new Map([...tours, ...quizzes, ...tiers].map((x) => [x.id, x.title]));
  const name = (p: string) => {
    if (PAGE_NAMES[p]) return PAGE_NAMES[p];
    const t = titles.get(p.split("/")[2] ?? "");
    return t ? `${t}${p.endsWith("/oyna") ? " · oynama" : ""}` : p;
  };
  return {
    online,
    days: list.map((day) => ({ day, views: v.get(day) ?? 0, visitors: u.get(day) ?? 0 })),
    top: top.map((t) => ({ path: t.path, name: name(t.path), views: t._sum.views ?? 0 })),
  };
}
