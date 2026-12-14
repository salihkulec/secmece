import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { ensureHandle } from "@/lib/profile";

const schema = z.object({
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_]{3,20}$/, "Kullanıcı adı 3-20 karakter olmalı; harf, rakam ve _ kullanılabilir"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı").max(100),
});

export const POST = route(async (req) => {
  const { username, password } = await body(req, schema);
  const exists = await prisma.user.findFirst({ where: { username: { equals: username, mode: "insensitive" } } });
  if (exists) throw new ApiError(409, "Bu kullanıcı adı alınmış");
  const user = await prisma.user.create({ data: { username, passwordHash: await bcrypt.hash(password, 12) } });
  await ensureHandle(user);
  await createSession(user.id);
  return NextResponse.json({ ok: true });
});
