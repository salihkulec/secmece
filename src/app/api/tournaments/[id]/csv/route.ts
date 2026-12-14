import { prisma } from "@/lib/db";
import { rankItems } from "@/lib/ranking";

type Ctx = { params: Promise<{ id: string }> };

const cell = (v: string | number) => {
  const s = String(v);
  // Excel formül enjeksiyonuna karşı = + - @ ile başlayan metinleri tırnak işaretiyle koru
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",;\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const t = await prisma.tournament.findUnique({
    where: { id },
    select: { title: true, playCount: true, items: { select: { id: true, name: true, wins: true, matches: true, championships: true } } },
  });
  if (!t) return new Response("Bulunamadı", { status: 404 });
  const rows = rankItems(t.items, t.playCount);
  const lines = [
    ["Sıra", "Seçenek", "Şampiyonluk", "Şampiyonluk oranı (%)", "Kazanılan maç", "Oynanan maç", "Kazanma oranı (%)"],
    ...rows.map((r) => [r.rank, r.name, r.championships, (r.champRate * 100).toFixed(1), r.wins, r.matches, (r.winRate * 100).toFixed(1)]),
  ];
  // Excel'in Türkçe karakterleri doğru açması için UTF-8 BOM ve noktalı virgül ayırıcı
  const csv = "﻿" + lines.map((l) => l.map(cell).join(";")).join("\r\n");
  const name = t.title.replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "-") || "siralama";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="siralama.csv"; filename*=UTF-8''${encodeURIComponent(name)}-siralama.csv`,
    },
  });
}
