import { prisma } from "./db";
import { RESERVED, slugify } from "./socials";

export { HANDLE_COOLDOWN_DAYS } from "./socials";

/** Boş profil adresini kullanıcı adından üretir (eski hesaplar için) ve döner. */
export async function ensureHandle(user: { id: string; username: string; handle: string | null }) {
  if (user.handle) return user.handle;
  const base = slugify(user.username);
  for (let i = 0; i < 50; i++) {
    const h = i === 0 ? base : `${base}-${i + 1}`;
    if (RESERVED.has(h)) continue;
    const taken = await prisma.user.count({ where: { handle: h } });
    if (!taken) {
      const r = await prisma.user.updateMany({ where: { id: user.id, handle: null }, data: { handle: h } });
      if (r.count) return h;
      const fresh = await prisma.user.findUnique({ where: { id: user.id }, select: { handle: true } });
      if (fresh?.handle) return fresh.handle;
    }
  }
  return user.id;
}

