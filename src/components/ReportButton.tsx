"use client";

import { useEffect, useRef, useState } from "react";
import { api, toast } from "@/lib/client";
import { REPORT_REASONS, TARGET_NAME, type ReportTarget } from "@/lib/reports";

/** "Şikayet et" düğmesi ve açılan küçük form. compact: yorumlardaki gibi yazı bağlantısı görünümü */
export function ReportButton({ targetType, targetId, compact = false }: { targetType: ReportTarget; targetId: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/reports", { targetType, targetId, reason, note });
      toast("Şikayetin alındı, teşekkürler. Admin inceleyecek.");
      setOpen(false);
      setNote("");
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="rep" ref={box}>
      <button className={compact ? "link rep-link" : "rep-btn"} onClick={() => setOpen((o) => !o)} aria-expanded={open} title="Şikayet et">
        {compact ? "Şikayet et" : "⚑ Şikayet et"}
      </button>
      {open && (
        <form className="rep-pop" onSubmit={send}>
          <b>{TARGET_NAME[targetType]} şikayeti</b>
          <label>
            Neden?
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {REPORT_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Açıklama <small className="muted">(isteğe bağlı)</small>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} />
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="pri" type="submit" disabled={busy}>
              Gönder
            </button>
            <button type="button" onClick={() => setOpen(false)}>
              Vazgeç
            </button>
          </div>
        </form>
      )}
    </span>
  );
}
