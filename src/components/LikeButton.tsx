"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, toast } from "@/lib/client";

export function LikeButton({
  id,
  initialLiked,
  initialCount,
  loggedIn,
  big = false,
  url,
}: {
  id: string;
  initialLiked: boolean;
  initialCount: number;
  loggedIn: boolean;
  big?: boolean;
  /** beğeni uç noktası; verilmezse turnuva varsayılır */
  url?: string;
}) {
  const endpoint = url ?? `/api/tournaments/${id}/like`;
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  const click = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!loggedIn) return router.push(`/giris?next=${encodeURIComponent(location.pathname + location.search)}`);
    if (busy) return;
    setBusy(true);
    // anında tepki: sonucu sunucudan gelince düzelt
    setLiked(!liked);
    setCount(count + (liked ? -1 : 1));
    try {
      const r = await api<{ liked: boolean; count: number }>(endpoint, {});
      setLiked(r.liked);
      setCount(r.count);
    } catch (err) {
      setLiked(liked);
      setCount(count);
      toast((err as Error).message);
    }
    setBusy(false);
  };

  return (
    <button
      type="button"
      className={`like${liked ? " on" : ""}${big ? " big" : ""}`}
      onClick={click}
      aria-pressed={liked}
      aria-label={liked ? "Beğeniyi geri al" : "Beğen"}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M7 10v11H3V10h4zm2 11h8.3a2 2 0 0 0 2-1.6l1.4-7A2 2 0 0 0 18.7 10H14l.8-4.3A2 2 0 0 0 12.8 3.4L9 10v11z"
          fill={liked ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <span>{count.toLocaleString("tr-TR")}</span>
    </button>
  );
}
