import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, body, route } from "@/lib/api";
import { dailyDuel, voteDuel } from "@/lib/duel";
import { ensureVoter } from "@/lib/voter";

const schema = z.object({ day: z.number().int(), side: z.union([z.literal(0), z.literal(1)]) });

// Günün Kapışması'na oy ver; güncel oyları döner
export const POST = route(async (req) => {
  const { day, side } = await body(req, schema);
  const cur = await dailyDuel(null);
  if (!cur || cur.day !== day) throw new ApiError(409, "Bu kapışma bitti, yenisi başladı. Sayfayı yenile.");
  const voter = await ensureVoter();
  await voteDuel(voter, side);
  return NextResponse.json(await dailyDuel(voter));
});
