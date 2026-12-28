import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { isPow2, matchStats, MIN_ITEMS } from "@/lib/bracket";
import { XP } from "@/lib/level";
import { grantActivityXp } from "@/lib/xp";
import { notifyMilestone } from "@/lib/notify";

type Ctx = { params: Promise<{ id: string }> };

// Bir oynamanın sonucu: şampiyon ilk, sonra finalde kaybeden, sonra yarı finalistler... (elenme sırasının tersi)
const schema = z.object({ order: z.array(z.string().min(1)).min(MIN_ITEMS) });

export const POST = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { order } = await body(req, schema);
  const size = order.length;
  if (!isPow2(size)) throw new ApiError(400, "Turnuva boyutu 2'nin kuvveti olmalı");
  if (new Set(order).size !== size) throw new ApiError(400, "Aynı seçenek birden fazla kez geçiyor");

  const total = await prisma.item.count({ where: { tournamentId: id } });
  if (size > total) throw new ApiError(400, "Sonuç turnuvadaki seçeneklerden uzun");
  const valid = await prisma.item.count({ where: { tournamentId: id, id: { in: order } } });
  if (valid !== size) throw new ApiError(400, "Sonuç bu turnuvaya ait olmayan seçenekler içeriyor");

  const user = await getUser();
  await prisma.$transaction([
    ...order.map((itemId, rank) => {
      const s = matchStats(size, rank);
      return prisma.item.update({
        where: { id: itemId },
        data: {
          wins: { increment: s.wins },
          matches: { increment: s.matches },
          ...(rank === 0 ? { championships: { increment: 1 } } : {}),
        },
      });
    }),
    prisma.tournament.update({ where: { id }, data: { playCount: { increment: 1 } } }),
    prisma.play.create({ data: { tournamentId: id, userId: user?.id ?? null, size, order } }),
  ]);

  const [t, champ] = await Promise.all([
    prisma.tournament.findUnique({ where: { id }, select: { playCount: true, title: true, authorId: true } }),
    prisma.item.findUnique({ where: { id: order[0] }, select: { championships: true } }),
  ]);
  if (t) await notifyMilestone(t.authorId, t.playCount, `"${t.title}" turnuvan`, `/t/${id}`);
  if (user) await grantActivityXp(user.id, XP.playTournament);
  const taste = t && champ && t.playCount ? { percent: Math.round((champ.championships / t.playCount) * 100), plays: t.playCount } : null;
  return NextResponse.json({ ok: true, xp: user ? XP.playTournament : 0, taste });
});
