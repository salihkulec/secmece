"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, toast } from "@/lib/client";

export function ClearNotifications() {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  return (
    <button
      style={{ justifySelf: "start" }}
      onClick={async () => {
        if (!armed) return setArmed(true);
        try {
          await api("/api/notifications", undefined, "DELETE");
          toast("Bildirimler temizlendi");
          router.refresh();
        } catch (e) {
          toast((e as Error).message);
        }
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? "Emin misin? Hepsi silinecek" : "Tümünü temizle"}
    </button>
  );
}
