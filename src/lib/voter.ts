import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getUser } from "./auth";

const COOKIE = "sc_misafir";

/** Günün Kapışması'nda oy veren: üye ya da çerezdeki rastgele misafir kimliği */
export async function readVoter(): Promise<string | null> {
  const user = await getUser();
  if (user) return `u:${user.id}`;
  const v = (await cookies()).get(COOKIE)?.value;
  return v && /^[0-9a-f-]{36}$/.test(v) ? `g:${v}` : null;
}

export async function ensureVoter(): Promise<string> {
  const cur = await readVoter();
  if (cur) return cur;
  const id = crypto.randomUUID();
  (await cookies()).set(COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 365 * 86_400 });
  return `g:${id}`;
}
