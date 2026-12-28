import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic"; // SITE_URL sunucu açılırken okunur

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/images/"],
      disallow: ["/api/", "/admin", "/ayarlar", "/benim", "/bildirimler", "/gecmis", "/giris", "/kayit", "/profil", "/rastgele", "/*/duzenle", "/ara"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
