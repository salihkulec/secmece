import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ApiError, body, route } from "@/lib/api";
import { destroySession, requireUser } from "@/lib/auth";
import { HANDLE_COOLDOWN_DAYS, HANDLE_RE, RESERVED, SOCIALS } from "@/lib/socials";

const socialShape = Object.fromEntries(SOCIALS.map(([k]) => [k, z.string().trim().max(120).default("")])) as Record<string, z.ZodDefault<z.ZodString>>;

const schema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("username"),
    username: z.string().trim().regex(/^[a-zA-Z0-9_]{3,20}$/, "Kullanıcı adı 3-20 karakter olmalı; harf, rakam ve _ kullanılabilir"),
  }),
  z.object({ kind: z.literal("handle"), handle: z.string().trim().toLowerCase() }),
  z.object({ kind: z.literal("bio"), bio: z.string().trim().max(200, "Biyografi en fazla 200 karakter olabilir") }),
  z.object({ kind: z.literal("socials"), socials: z.object(socialShape) }),
  z.object({ kind: z.literal("privacy"), isPublic: z.boolean(), spoilerBlur: z.boolean() }),
  z.object({
    kind: z.literal("password"),
    current: z.string().min(1, "Mevcut şifreni gir"),
    next: z.string().min(8, "Yeni şifre en az 8 karakter olmalı").max(100),
  }),
]);

// Ayarları güncelle (her bölüm ayrı kaydedilir)
export const PATCH = route(async (req) => {
  const user = await requireUser();
  const data = await body(req, schema);

  switch (data.kind) {
    case "username": {
      const taken = await prisma.user.findFirst({
        where: { username: { equals: data.username, mode: "insensitive" }, id: { not: user.id } },
        select: { id: true },
      });
      if (taken) throw new ApiError(409, "Bu kullanıcı adı alınmış");
      await prisma.user.update({ where: { id: user.id }, data: { username: data.username } });
      return NextResponse.json({ ok: true, message: "Kullanıcı adın güncellendi. Artık bu adla giriş yapacaksın." });
    }
    case "handle": {
      const h = data.handle;
      if (!HANDLE_RE.test(h)) throw new ApiError(400, "Profil adresi 3-30 karakter olmalı; küçük harf, rakam ve tire kullanılabilir");
      if (RESERVED.has(h)) throw new ApiError(400, "Bu adres kullanılamaz");
      if (h === user.handle) return NextResponse.json({ ok: true, message: "Profil adresin zaten bu" });
      if (user.handleChangedAt) {
        const next = user.handleChangedAt.getTime() + HANDLE_COOLDOWN_DAYS * 864e5;
        if (Date.now() < next) {
          throw new ApiError(429, `Profil adresini ${new Date(next).toLocaleDateString("tr-TR")} tarihinden sonra değiştirebilirsin`);
        }
      }
      const taken = await prisma.user.count({ where: { handle: h } });
      if (taken) throw new ApiError(409, "Bu profil adresi alınmış");
      await prisma.user.update({ where: { id: user.id }, data: { handle: h, handleChangedAt: new Date() } });
      return NextResponse.json({ ok: true, handle: h, message: "Profil adresin değişti" });
    }
    case "bio":
      await prisma.user.update({ where: { id: user.id }, data: { bio: data.bio } });
      return NextResponse.json({ ok: true, message: "Biyografin kaydedildi" });
    case "socials": {
      const clean = Object.fromEntries(Object.entries(data.socials).filter(([, v]) => v));
      if (clean.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) throw new ApiError(400, "İletişim e-postası geçersiz");
      await prisma.user.update({ where: { id: user.id }, data: { socials: clean } });
      return NextResponse.json({ ok: true, message: "Sosyal bağlantıların kaydedildi" });
    }
    case "privacy":
      await prisma.user.update({ where: { id: user.id }, data: { isPublic: data.isPublic, spoilerBlur: data.spoilerBlur } });
      return NextResponse.json({ ok: true, message: "Gizlilik ayarların kaydedildi" });
    case "password": {
      if (!(await bcrypt.compare(data.current, user.passwordHash))) throw new ApiError(400, "Mevcut şifre yanlış");
      await prisma.$transaction([
        prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(data.next, 12) } }),
        // güvenlik için tüm cihazlardaki oturumlar kapanır; kullanıcı yeni şifreyle tekrar giriş yapar
        prisma.session.deleteMany({ where: { userId: user.id } }),
      ]);
      await destroySession();
      return NextResponse.json({ ok: true, relogin: true, message: "Şifren değişti. Lütfen yeniden giriş yap." });
    }
  }
});

const deleteSchema = z.object({
  password: z.string().min(1, "Şifreni gir"),
  confirm: z.string().refine((v) => ["SİL", "SIL"].includes(v.trim().toLocaleUpperCase("tr")), "Onaylamak için SİL yaz"),
});

// Hesabı kalıcı olarak sil: turnuvalar, testler, yorumlar ve resimler de silinir
export const DELETE = route(async (req) => {
  const user = await requireUser();
  const { password } = await body(req, deleteSchema);
  if (!(await bcrypt.compare(password, user.passwordHash))) throw new ApiError(400, "Şifre yanlış");

  const [items, tours, quizzes, tierItems, tierTpls] = await Promise.all([
    prisma.item.findMany({ where: { tournament: { authorId: user.id }, imageId: { not: null } }, select: { imageId: true } }),
    prisma.tournament.findMany({ where: { authorId: user.id, coverId: { not: null } }, select: { coverId: true } }),
    prisma.quiz.findMany({
      where: { authorId: user.id },
      select: { coverId: true, questions: { select: { imageId: true } }, results: { select: { imageId: true } } },
    }),
    prisma.tierItem.findMany({ where: { template: { authorId: user.id }, imageId: { not: null } }, select: { imageId: true } }),
    prisma.tierTemplate.findMany({ where: { authorId: user.id, coverId: { not: null } }, select: { coverId: true } }),
  ]);
  const imgs = [
    user.avatarId,
    ...items.map((x) => x.imageId),
    ...tours.map((x) => x.coverId),
    ...quizzes.flatMap((q) => [q.coverId, ...q.questions.map((x) => x.imageId), ...q.results.map((x) => x.imageId)]),
    ...tierItems.map((x) => x.imageId),
    ...tierTpls.map((x) => x.coverId),
  ].filter((x): x is string => !!x);

  await prisma.$transaction([prisma.user.delete({ where: { id: user.id } }), prisma.image.deleteMany({ where: { id: { in: imgs } } })]);
  await destroySession();
  return NextResponse.json({ ok: true });
});
