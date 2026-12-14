import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { createSession } from "@/lib/auth";

const schema = z.object({ username: z.string().trim().min(1), password: z.string().min(1) });

export const POST = route(async (req) => {
  const { username, password } = await body(req, schema);
  const user = await prisma.user.findFirst({ where: { username: { equals: username, mode: "insensitive" } } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "Kullanıcı adı veya şifre hatalı");
  }
  if (user.bannedAt) throw new ApiError(403, `Hesabın askıya alındı${user.banReason ? `: ${user.banReason}` : ""}`);
  await createSession(user.id);
  return NextResponse.json({ ok: true });
});
