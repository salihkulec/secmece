"use client";

import Link from "next/link";
import { useEffect } from "react";
import { KnockedOut } from "@/components/KnockedOut";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <KnockedOut code="😵" winner="🔧" title="Maç yarıda kaldı">
      <p className="muted">Bizden kaynaklı bir sorun oldu. Çoğu zaman tekrar denemek yeter.</p>
      <div className="acts">
        <button className="pri" onClick={reset}>
          Tekrar dene
        </button>
        <Link className="btn" href="/">
          Ana sayfaya dön
        </Link>
      </div>
      {error.digest && <small className="muted">Hata kodu: {error.digest}</small>}
    </KnockedOut>
  );
}
