"use client";

import Link from "next/link";
import { useState } from "react";
import { api, toast } from "@/lib/client";
import type { DuelView } from "@/lib/duel";
import { Face } from "./Face";

const pct = (v: [number, number]): [number, number] => {
  const a = Math.round((v[0] / Math.max(1, v[0] + v[1])) * 100);
  return [a, 100 - a];
};

/** Ana sayfadaki Günün Kapışması: herkese aynı eşleşme, kişi başı tek oy; sonuç oy verince açılır. */
export function DailyDuel({ initial }: { initial: DuelView }) {
  const [d, setD] = useState(initial);
  const [busy, setBusy] = useState(false);
  const p = d.votes ? pct(d.votes) : null;

  const vote = async (side: 0 | 1) => {
    if (busy || d.mine !== null) return;
    setBusy(true);
    try {
      setD(await api<DuelView>("/api/duel", { day: d.day, side }));
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verdict = () => {
    if (!d.votes || d.mine === null || !p) return "";
    if (d.total === 1) return "Günün ilk oyu senden!";
    if (d.votes[0] === d.votes[1]) return "Tam ortadan ikiye bölündük!";
    const mine = p[d.mine];
    if (mine > 50) return `Çoğunluktasın: %${mine} seninle aynı fikirde.`;
    return `Azınlıktasın: yalnızca %${mine} senin gibi düşünüyor.`;
  };

  const share = async () => {
    if (!p) return;
    const red = Math.round(p[0] / 10);
    const txt = `Seçmece Günün Kapışması #${d.no}\n${d.sides[0].name} mı, ${d.sides[1].name} mı?\n${"🟥".repeat(red)}${"🟦".repeat(10 - red)}\n${location.origin}`;
    try {
      await navigator.clipboard.writeText(txt);
      toast("Sonuç panoya kopyalandı");
    } catch {
      toast("Kopyalanamadı");
    }
  };

  return (
    <section className="dd" aria-label="Günün Kapışması">
      <div className="dd-head">
        <b>⚡ Günün Kapışması #{d.no}</b>
        <Link href={`/t/${d.tournamentId}`}>{d.title}</Link>
      </div>
      <div className={`dd-stage${d.mine !== null ? " done" : ""}`}>
        {d.sides.map((s, k) => (
          <button
            key={k}
            className={`dd-side ${k ? "blue" : "red"}${d.mine === k ? " mine" : ""}`}
            onClick={() => vote(k as 0 | 1)}
            disabled={busy || d.mine !== null}
            aria-label={p ? `${s.name}: yüzde ${p[k]}${d.mine === k ? ", senin seçimin" : ""}` : `${s.name} için oy ver`}
          >
            <Face item={s} big />
            {p && (
              <span className="dd-fill" style={{ height: `${p[k]}%` }}>
                <b>%{p[k]}</b>
              </span>
            )}
            <span className="dd-name">
              {d.mine === k && "✓ "}
              {s.name}
            </span>
          </button>
        ))}
        <span className="dd-vs" aria-hidden="true">
          <span>VS</span>
        </span>
      </div>
      <div className="dd-foot" aria-live="polite">
        {d.mine === null ? (
          <span>{d.total ? `${d.total.toLocaleString("tr-TR")} kişi oy verdi. Sonucu görmek için seç.` : "Henüz oy yok. İlk oyu sen ver."}</span>
        ) : (
          <>
            <span>
              <b>{verdict()}</b> Yeni kapışma gece 00:00&apos;da.
            </span>
            <span className="dd-acts">
              <button onClick={share}>Paylaş</button>
              <Link className="btn yel" href={`/t/${d.tournamentId}/oyna`}>
                Turnuvanın tamamını oyna
              </Link>
            </span>
          </>
        )}
        {d.yesterday && (
          <small>
            Dünün galibi: {d.yesterday.name} (%{d.yesterday.percent})
          </small>
        )}
      </div>
    </section>
  );
}
