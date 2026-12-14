"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, toast } from "@/lib/client";

/** redirectTo verilirse silince o sayfaya gider (detay sayfasında kullanılır), yoksa sayfayı yeniler. */
export function DeleteButton({ id, url, redirectTo, label = "Sil" }: { id: string; url?: string; redirectTo?: string; label?: string }) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const del = async () => {
    if (!armed) return setArmed(true);
    setBusy(true);
    try {
      await api(url ?? `/api/tournaments/${id}`, undefined, "DELETE");
      toast("Silindi");
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
      setArmed(false);
    }
  };
  return (
    <button onClick={del} onBlur={() => setArmed(false)} disabled={busy} style={armed ? { background: "var(--red)", color: "#fff" } : undefined}>
      {armed ? "Emin misin?" : label}
    </button>
  );
}
