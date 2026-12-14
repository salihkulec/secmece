import Link from "next/link";

export default function NotFound() {
  return (
    <section className="wrap" style={{ textAlign: "center", padding: "60px 0" }}>
      <h1 style={{ fontSize: "clamp(28px,4vw,40px)" }}>Sayfa bulunamadı</h1>
      <p className="muted">
        Aradığın turnuva silinmiş ya da hiç var olmamış olabilir. <Link href="/">Keşfete dön</Link>.
      </p>
    </section>
  );
}
