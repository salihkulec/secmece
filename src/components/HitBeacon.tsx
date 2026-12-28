"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Sayfa görüntülemesini sayar. Çerez kullanmaz, kişisel bilgi göndermez. */
export function HitBeacon() {
  const path = usePathname();
  const last = useRef("");
  useEffect(() => {
    if (!path || last.current === path) return;
    last.current = path;
    fetch("/api/hit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path }), keepalive: true }).catch(() => null);
  }, [path]);
  return null;
}
