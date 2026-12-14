import { GeoTabs } from "@/components/GeoTabs";

export const metadata = { title: "Coğrafya" };

export default function GeoPage() {
  return (
    <section className="wrap hl">
      <h1>Coğrafya</h1>
      <GeoTabs />
    </section>
  );
}
