// Türkçe Vikipedi'den serbest lisanslı resim bulma (yalnızca sunucuda çalışır)
import type { Credit } from "./credit";
import { MAX_IMAGE_BYTES } from "./images";

const API = "https://tr.wikipedia.org/w/api.php";
// Wikimedia, istek yapan uygulamanın kendini tanıtmasını ister
const UA = "SecmeceEgitimProjesi/0.1 (Next.js; ogrenci projesi)";

type ImageInfo = {
  thumburl?: string;
  descriptionurl?: string;
  mime?: string;
  extmetadata?: Record<string, { value?: string } | undefined>;
};
type Page = { title: string; pageimage?: string; index?: number; missing?: boolean; imageinfo?: ImageInfo[] };

async function query(params: Record<string, string>) {
  const u = new URL(API);
  for (const [k, v] of Object.entries({ action: "query", format: "json", formatversion: "2", ...params })) u.searchParams.set(k, v);
  const res = await fetch(u, { headers: { "User-Agent": UA, "Api-User-Agent": UA }, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(`Vikipedi ${res.status}`);
  return (await res.json()) as { query?: { pages?: Page[] } };
}

const strip = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Sayfa adına ya da aramaya göre sayfanın ana (serbest lisanslı) resminin dosya adını bulur. */
async function findPageImage(name: string): Promise<{ file: string; title: string } | null> {
  // 1) Aynı adlı sayfa (yönlendirmeleri izleyerek)
  const direct = await query({ titles: name, redirects: "1", prop: "pageimages", piprop: "name", pilicense: "free" });
  const p = direct.query?.pages?.[0];
  if (p && !p.missing && p.pageimage) return { file: p.pageimage, title: p.title };
  // 2) Arama: ilk üç sonuçtan resmi olan ilki
  const search = await query({
    generator: "search",
    gsrsearch: name,
    gsrlimit: "3",
    gsrnamespace: "0",
    prop: "pageimages",
    piprop: "name",
    pilicense: "free",
  });
  const pages = [...(search.query?.pages ?? [])].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const hit = pages.find((x) => x.pageimage);
  return hit?.pageimage ? { file: hit.pageimage, title: hit.title } : null;
}

export async function findWikiImage(name: string): Promise<{ dataUrl: string; credit: Credit; page: string } | null> {
  const found = await findPageImage(name.trim());
  if (!found) return null;

  const info = await query({ titles: `Dosya:${found.file}`, prop: "imageinfo", iiprop: "url|extmetadata|mime", iiurlwidth: "640" });
  const ii = info.query?.pages?.[0]?.imageinfo?.[0];
  if (!ii?.thumburl || !ii.descriptionurl) return null;

  const meta = ii.extmetadata ?? {};
  // Lisans bilgisi yoksa ya da kamu malı/CC değilse kullanma
  const license = strip(meta.LicenseShortName?.value ?? "");
  if (!license) return null;

  const img = await fetch(ii.thumburl, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000), cache: "no-store" });
  if (!img.ok) return null;
  const type = (img.headers.get("content-type") ?? "").split(";")[0];
  if (!/^image\/(jpeg|png|webp)$/.test(type)) return null;
  const buf = Buffer.from(await img.arrayBuffer());
  if (buf.length > MAX_IMAGE_BYTES) return null;

  const licenseUrl = meta.LicenseUrl?.value && /^https?:\/\//.test(meta.LicenseUrl.value) ? meta.LicenseUrl.value.replace(/^http:/, "https:") : undefined;
  const source = ii.descriptionurl.replace(/^http:/, "https:").replace(/^\/\//, "https://");
  return {
    dataUrl: `data:${type};base64,${buf.toString("base64")}`,
    credit: {
      author: (strip(meta.Artist?.value ?? "") || "Bilinmiyor").slice(0, 150),
      license: license.slice(0, 80),
      ...(licenseUrl ? { licenseUrl } : {}),
      source,
    },
    page: `https://tr.wikipedia.org/wiki/${encodeURIComponent(found.title.replace(/ /g, "_"))}`,
  };
}
