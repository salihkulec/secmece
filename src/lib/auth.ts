import crypto from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { ApiError } from "./api";

const COOKIE = "sc_session";
const DAYS = Number(process.env.SESSION_DAYS ?? 30);

const hashToken = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + DAYS * 864e5);
  await prisma.session.create({ data: { id: hashToken(token), userId, expiresAt } });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { id: hashToken(token) } });
  jar.delete(COOKIE);
}

export async function getUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const s = await prisma.session.findUnique({ where: { id: hashToken(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || s.user.bannedAt) return null;
  return s.user;
}

/** İçeriği düzenleyip silebilir mi: sahibi ya da admin. Sahibi olmayan (hazır) içerikleri yalnızca admin yönetir. */
export const canManage = (user: { id: string; isAdmin: boolean } | null | undefined, ownerId: string | null | undefined) =>
  !!user && (user.isAdmin || (!!ownerId && user.id === ownerId));

export async function requireAdmin() {
  const u = await requireUser();
  if (!u.isAdmin) throw new ApiError(403, "Bu işlem için admin yetkisi gerekiyor");
  return u;
}

export async function requireUser() {
  const u = await getUser();
  if (!u) throw new ApiError(401, "Giriş yapman gerekiyor");
  return u;
}
