import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Manrope, Unbounded } from "next/font/google";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureHandle } from "@/lib/profile";
import { SITE_URL } from "@/lib/site";
import { istanbulDay } from "@/lib/level";
import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";
import { HitBeacon } from "@/components/HitBeacon";
import { Toast } from "@/components/Toast";
import "./globals.css";

const display = Unbounded({ subsets: ["latin", "latin-ext"], weight: ["600", "800"], variable: "--font-display" });
const bodyFont = Manrope({ subsets: ["latin", "latin-ext"], weight: ["400", "600", "800"], variable: "--font-body" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Seçmece", template: "%s · Seçmece" },
  description: "İkiden birini seç, şampiyonu sen belirle. Eleme turnuvaları ve testler oyna, kendi oyununu oluştur.",
  openGraph: { siteName: "Seçmece", locale: "tr_TR", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, jar] = await Promise.all([getUser(), cookies()]);
  const t = jar.get("theme")?.value;
  const theme = t === "light" || t === "dark" ? t : null;
  const menuUser = user
    ? {
        username: user.username,
        handle: await ensureHandle(user),
        avatarId: user.avatarId,
        xp: user.xp,
        isAdmin: user.isAdmin,
        unread: await prisma.notification.count({ where: { userId: user.id, read: false } }),
        checkedIn: !!user.lastCheckIn && istanbulDay(user.lastCheckIn) === istanbulDay(new Date()),
      }
    : null;
  return (
    <html lang="tr" className={`${display.variable} ${bodyFont.variable}`} data-theme={theme ?? undefined}>
      <body>
        <Header user={menuUser} theme={theme} />
        <main>{children}</main>
        <SiteFooter />
        <Toast />
        <HitBeacon />
      </body>
    </html>
  );
}
