"use client";

import { useState } from "react";
import { GeoMap } from "./GeoMap";
import { GeoQuiz } from "./GeoQuiz";

export function GeoTabs() {
  const [tab, setTab] = useState<"harita" | "klasik">("harita");
  return (
    <>
      <div className="hlmodes" role="tablist" aria-label="Oyun tipi">
        <button role="tab" aria-selected={tab === "harita"} className={tab === "harita" ? "on" : undefined} onClick={() => setTab("harita")}>
          🗺️ Haritada bul
        </button>
        <button role="tab" aria-selected={tab === "klasik"} className={tab === "klasik" ? "on" : undefined} onClick={() => setTab("klasik")}>
          📝 Çoktan seçmeli
        </button>
      </div>
      {tab === "harita" ? <GeoMap /> : <GeoQuiz />}
    </>
  );
}
