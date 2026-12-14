import { NextResponse } from "next/server";
import { z } from "zod";
import { body, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { findWikiImage } from "@/lib/wiki";

const schema = z.object({ name: z.string().trim().min(1).max(60) });

// Bir seçenek adı için Vikipedi'den serbest lisanslı resim bul
export const POST = route(async (req) => {
  await requireUser(); // yalnızca üyeler (kötüye kullanımı azaltmak için)
  const { name } = await body(req, schema);
  try {
    const r = await findWikiImage(name);
    return NextResponse.json(r ? { found: true, image: r.dataUrl, credit: r.credit } : { found: false });
  } catch (e) {
    console.error("Vikipedi araması başarısız:", e);
    return NextResponse.json({ found: false, error: "Vikipedi'ye ulaşılamadı" });
  }
});
