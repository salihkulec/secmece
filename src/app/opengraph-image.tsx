import { duelImage, OG_SIZE } from "@/lib/og";

export const dynamic = "force-dynamic";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Seçmece: ikiden birini seç";

export default function Image() {
  return duelImage({
    title: "İkiden birini seç, şampiyonu sen belirle",
    kicker: "Turnuva · Test · Tier list · Günlük oyunlar",
    left: { name: "Bu mu?", color: "#c81f35" },
    right: { name: "O mu?", color: "#1733c4" },
  });
}
