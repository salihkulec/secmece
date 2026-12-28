"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Alt bilgi çubuğu. Maç/oyun ekranında (turnuva oynama) gizlenir. */
export function SiteFooter() {
  const path = usePathname() || "";
  if (/^\/t\/[^/]+\/oyna\/?$/.test(path)) return null;
  return (
    <footer className="foot wrap">
      <Link href="/liderlik">Liderlik tablosu</Link> · Seçmece · İkiden birini seç, şampiyonu sen belirle.
    </footer>
  );
}
