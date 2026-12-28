import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { prisma } from "./db";
import { hueOf } from "./bracket";

// Bağlantı paylaşılınca çıkan önizleme resmi: kırmızı-mavi düello düzeni
export const OG_SIZE = { width: 1200, height: 630 };

const font = (f: string) => readFile(join(process.cwd(), "src/assets/fonts", f));
let fonts: Promise<{ name: string; data: Buffer; weight: 800 }[]> | null = null;
const loadFonts = () =>
  (fonts ??= Promise.all(
    [
      ["U", "unbounded.woff"],
      ["UX", "unbounded-ext.woff"], // ğ, ş, ı, İ
      ["M", "manrope.woff"],
      ["MX", "manrope-ext.woff"],
    ].map(async ([name, f]) => ({ name, data: await font(f), weight: 800 as const })),
  ));

export type OgSide = { name: string; imageId?: string | null; color?: string | null };

/** Resmi gömülü hâle getirir. Onaysız resimler ve önizleme aracının okuyamadığı biçimler (WebP) atlanır. */
async function embed(id: string | null | undefined) {
  if (!id) return null;
  const img = await prisma.image.findFirst({ where: { id, status: "approved", mime: { in: ["image/jpeg", "image/png"] } }, select: { mime: true, data: true } });
  return img ? `data:${img.mime};base64,${Buffer.from(img.data).toString("base64")}` : null;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function Side({ s, src, color }: { s: OgSide; src: string | null; color: string }) {
  return (
    <div style={{ display: "flex", flex: 1, height: "100%", background: color, alignItems: "center", justifyContent: "center", position: "relative" }}>
      <div
        style={{
          display: "flex",
          width: 330,
          height: 330,
          marginTop: -212,
          borderRadius: 28,
          border: "8px solid #10131f",
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          background: s.color ?? `hsl(${hueOf(s.name)}, 70%, 45%)`,
        }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img src={src} width={314} height={314} style={{ objectFit: "cover" }} />
        ) : (
          <div style={{ display: "flex", padding: 18, textAlign: "center", color: "#fff", fontFamily: "U, UX", fontSize: 38, lineHeight: 1.1 }}>{clip(s.name, 28)}</div>
        )}
      </div>
    </div>
  );
}

export async function duelImage({ title, kicker, left, right }: { title: string; kicker: string; left: OgSide; right: OgSide }) {
  const [f, a, b] = await Promise.all([loadFonts(), embed(left.imageId), embed(right.imageId)]);
  const t = clip(title, 80);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", fontFamily: "M, MX" }}>
        <Side s={left} src={a} color="#ff4d5e" />
        <Side s={right} src={b} color="#2b50ff" />
        <div
          style={{
            position: "absolute",
            left: 540,
            top: 148,
            width: 120,
            height: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#ffd23f",
            border: "8px solid #10131f",
            borderRadius: 28,
            transform: "rotate(45deg)",
          }}
        >
          <div style={{ display: "flex", transform: "rotate(-45deg)", fontFamily: "U, UX", fontSize: 42, color: "#10131f" }}>VS</div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 212, display: "flex", flexDirection: "column", justifyContent: "center", background: "#10131f", padding: "0 52px", color: "#fff" }}>
          <div style={{ display: "flex", fontFamily: "U, UX", fontSize: t.length > 48 ? 34 : t.length > 28 ? 42 : 52, lineHeight: 1.12 }}>{t}</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18, fontSize: 28 }}>
            <div style={{ display: "flex", color: "#ffd23f" }}>{kicker}</div>
            <div style={{ display: "flex", fontFamily: "U, UX" }}>Seçmece</div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: f, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
