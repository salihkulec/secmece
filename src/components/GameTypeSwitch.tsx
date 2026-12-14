import Link from "next/link";

/** Oyun oluştur: turnuva ya da test seçimi */
export function GameTypeSwitch({ active }: { active: "turnuva" | "test" | "tierlist" }) {
  return (
    <nav className="gswitch" aria-label="Oyun türü">
      <span className="muted">Oyun oluştur:</span>
      <Link href="/olustur" className={active === "turnuva" ? "on" : undefined} aria-current={active === "turnuva" ? "page" : undefined}>
        <b>Turnuva</b>
        <span>İkiden birini seçtiren eleme</span>
      </Link>
      <Link href="/test/olustur" className={active === "test" ? "on" : undefined} aria-current={active === "test" ? "page" : undefined}>
        <b>Test</b>
        <span>Kişilik ya da bilgi testi</span>
      </Link>
      <Link href="/tierlist/olustur" className={active === "tierlist" ? "on" : undefined} aria-current={active === "tierlist" ? "page" : undefined}>
        <b>Tier list</b>
        <span>S&apos;den F&apos;ye sıralama şablonu</span>
      </Link>
    </nav>
  );
}
