"use client";

import { KnockedOut } from "@/components/KnockedOut";
import "./globals.css";

/** Site iskeleti (üst bar dahil) açılamazsa gösterilir */
export default function GlobalError() {
  return (
    <html lang="tr">
      <body>
        <title>Seçmece şu an açılamıyor</title>
        <KnockedOut code="😵" winner="🔧" title="Seçmece şu an açılamıyor">
          <p className="muted">Birazdan tekrar dene. Sorun sürerse veritabanı kapalı olabilir.</p>
          <div className="acts">
            <button className="pri" onClick={() => location.reload()}>
              Sayfayı yenile
            </button>
          </div>
        </KnockedOut>
      </body>
    </html>
  );
}
