"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, toast } from "@/lib/client";
import type { ReportTarget } from "@/lib/reports";

const DELETE_URL: Partial<Record<ReportTarget, (id: string) => string>> = {
  tournament: (id) => `/api/tournaments/${id}`,
  quiz: (id) => `/api/quizzes/${id}`,
  tierlist: (id) => `/api/tierlists/${id}`,
  comment: (id) => `/api/comments/${id}`,
};

function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast(ok);
      router.refresh();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

/** Şikayet satırı: içeriği sil (ya da kullanıcıyı askıya al) ve kapat, çözüldü, yoksay */
export function ReportActions({ reportId, targetType, targetId, exists }: { reportId: string; targetType: ReportTarget; targetId: string; exists: boolean }) {
  const { busy, run } = useRun();
  const [armed, setArmed] = useState(false);
  const close = (status: "resolved" | "dismissed") => api(`/api/reports/${reportId}`, { status }, "PATCH");
  const del = DELETE_URL[targetType];
  return (
    <>
      {exists && (del || targetType === "user") && (
        <button
          className={armed ? "danger" : undefined}
          disabled={busy}
          onBlur={() => setArmed(false)}
          onClick={() => {
            if (!armed) return setArmed(true);
            run(async () => {
              if (targetType === "user") await api(`/api/admin/users/${targetId}`, { action: "ban", reason: "Şikayet üzerine" }, "PATCH");
              else await api(del!(targetId), undefined, "DELETE");
              await close("resolved");
            }, targetType === "user" ? "Kullanıcı askıya alındı" : "Silindi ve şikayet kapatıldı");
          }}
        >
          {armed ? "Emin misin?" : targetType === "user" ? "Askıya al" : "Sil"}
        </button>
      )}
      <button disabled={busy} onClick={() => run(() => close("resolved"), "Çözüldü olarak işaretlendi")}>
        Çözüldü
      </button>
      <button disabled={busy} onClick={() => run(() => close("dismissed"), "Şikayet yoksayıldı")}>
        Yoksay
      </button>
    </>
  );
}

/** Kullanıcı satırı: admin yap/al, askıya al/kaldır */
export function UserActions({ userId, isAdmin, banned, self }: { userId: string; isAdmin: boolean; banned: boolean; self: boolean }) {
  const { busy, run } = useRun();
  const [armed, setArmed] = useState(false);
  const act = (action: string, ok: string) => run(() => api(`/api/admin/users/${userId}`, { action }, "PATCH"), ok);
  if (self) return <span className="muted" style={{ fontSize: 13 }}>Bu sensin</span>;
  return (
    <>
      {!banned &&
        (isAdmin ? (
          <button disabled={busy} onClick={() => act("unadmin", "Adminlik kaldırıldı")}>
            Adminliği al
          </button>
        ) : (
          <button disabled={busy} onClick={() => act("admin", "Artık admin")}>
            Admin yap
          </button>
        ))}
      {banned ? (
        <button disabled={busy} onClick={() => act("unban", "Askı kaldırıldı")}>
          Askıyı kaldır
        </button>
      ) : (
        !isAdmin && (
          <button
            className={armed ? "danger" : undefined}
            disabled={busy}
            onBlur={() => setArmed(false)}
            onClick={() => (armed ? act("ban", "Kullanıcı askıya alındı") : setArmed(true))}
          >
            {armed ? "Emin misin?" : "Askıya al"}
          </button>
        )
      )}
    </>
  );
}
