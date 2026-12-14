"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, toast } from "@/lib/client";

export const partyTokenKey = (code: string) => `parti-${code.toUpperCase()}`;

export function PartyLobbyForms({ loggedIn, quizzes }: { loggedIn: boolean; username: string; quizzes: { id: string; title: string; count: number }[] }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [quizId, setQuizId] = useState(quizzes[0]?.id ?? "");
  const [limit, setLimit] = useState(20);
  const [busy, setBusy] = useState(false);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ code: string; token: string }>("/api/party", { quizId, timeLimit: limit });
      try {
        localStorage.setItem(partyTokenKey(r.code), r.token);
      } catch {}
      router.push(`/parti/${r.code}`);
    } catch (err) {
      toast((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="pt-forms">
      <form
        className="pt-box"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (c.length === 5) router.push(`/parti/${c}`);
          else toast("Kod 5 karakter olmalı");
        }}
      >
        <h2>Partiye katıl</h2>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5))}
          placeholder="KOD"
          aria-label="Parti kodu"
          className="pt-code-in"
          autoComplete="off"
          autoCapitalize="characters"
        />
        <button className="pri big" type="submit" disabled={code.length !== 5}>
          Katıl
        </button>
        <small className="muted">Giriş yapmadan da takma adla katılabilirsin.</small>
      </form>

      <form className="pt-box" onSubmit={create}>
        <h2>Parti kur</h2>
        {!loggedIn ? (
          <>
            <p className="muted" style={{ margin: 0 }}>
              Parti kurmak için giriş yapmalısın.
            </p>
            <Link className="btn pri" href="/giris?next=/parti">
              Giriş yap
            </Link>
          </>
        ) : quizzes.length === 0 ? (
          <>
            <p className="muted" style={{ margin: 0 }}>
              Partide bilgi testleri oynanır ama henüz hiç bilgi testi yok.
            </p>
            <Link className="btn" href="/test/olustur">
              Bilgi testi oluştur
            </Link>
          </>
        ) : (
          <>
            <label>
              Hangi test?
              <select value={quizId} onChange={(e) => setQuizId(e.target.value)}>
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title} ({q.count} soru)
                  </option>
                ))}
              </select>
            </label>
            <label>
              Soru başına süre
              <select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                {[10, 15, 20, 30, 45].map((s) => (
                  <option key={s} value={s}>
                    {s} saniye
                  </option>
                ))}
              </select>
            </label>
            <button className="pri big" type="submit" disabled={busy || !quizId}>
              {busy ? "Kuruluyor…" : "Partiyi kur"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
