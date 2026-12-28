import { z } from "zod";
import { body, route } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { recordHit } from "@/lib/stats";

const schema = z.object({ path: z.string().min(1).max(200) });

// Sayfa görüntülemesi. Adminin kendi gezintisi sayılmaz; sayaç hatası siteyi etkilemez.
export const POST = route(async (req) => {
  const { path } = await body(req, schema);
  if (!(await getUser())?.isAdmin) await recordHit(req, path).catch((e) => console.error("Ziyaret sayılamadı:", (e as Error).message));
  return new Response(null, { status: 204 });
});
