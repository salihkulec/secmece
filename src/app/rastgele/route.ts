import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const count = await prisma.tournament.count();
  if (!count) return NextResponse.redirect(new URL("/olustur", req.url));
  const [t] = await prisma.tournament.findMany({ skip: Math.floor(Math.random() * count), take: 1, select: { id: true } });
  return NextResponse.redirect(new URL(`/t/${t.id}/oyna`, req.url));
}
