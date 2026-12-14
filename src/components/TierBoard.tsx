"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { hueOf } from "@/lib/bracket";
import { api, shrinkImage, toast } from "@/lib/client";
import { TIER_COLORS, inkOn, type RankedRow, type TierRow } from "@/lib/tier";

export type TierBoardItem = { id: string; name: string; color: string | null; imageId: string | null; preview?: string; votes?: number };
type Row = TierRow & { key: number; items: string[] };
type Drag = { id: string; from: string; x: number; y: number; dx: number; dy: number; started: boolean };

let rk = 0;
const toRows = (t: (TierRow & { items?: string[] })[]): Row[] => t.map((r) => ({ key: ++rk, label: r.label, color: r.color, items: [...(r.items ?? [])] }));

const imgSrc = (it: TierBoardItem) => it.preview ?? (it.imageId ? `/api/images/${it.imageId}` : null);

function Tile({ it, small }: { it: TierBoardItem; small?: boolean }) {
  const src = imgSrc(it);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" draggable={false} className="tt-img" />;
  }
  const h = hueOf(it.name);
  return (
    <span className="tt-txt" style={{ background: it.color ?? `linear-gradient(135deg,hsl(${h} 75% 50%),hsl(${(h + 40) % 360} 80% 40%))` }}>
      <span style={{ fontSize: small ? 10 : 12 }}>{it.name}</span>
    </span>
  );
}

/** Yerleşim hedefini bulur: bırakılan bölge ve o bölgedeki sıra */
function hitTest(x: number, y: number, dragId: string): { zone: string; index: number } | null {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-zone]");
  if (!el) return null;
  const tiles = [...el.querySelectorAll<HTMLElement>("[data-tile]")].filter((t) => t.dataset.tile !== dragId);
  let index = tiles.length;
  for (let i = 0; i < tiles.length; i++) {
    const r = tiles[i].getBoundingClientRect();
    if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) {
      index = i;
      break;
    }
  }
  return { zone: el.dataset.zone!, index };
}

export function TierBoard({
  templateId,
  title,
  items,
  defaultTiers,
  loggedIn,
  readOnly = false,
  initialRows,
  initialBackground = "#1a1a1a",
  saveable = true,
}: {
  templateId: string;
  title: string;
  items: TierBoardItem[];
  defaultTiers: TierRow[];
  loggedIn: boolean;
  readOnly?: boolean;
  initialRows?: RankedRow[];
  initialBackground?: string;
  /** false: siteye kaydetme yok, yalnızca PNG indirme (turnuvadaki tier list modu) */
  saveable?: boolean;
}) {
  const router = useRouter();
  const draftKey = `tier-taslak-${templateId}`;
  const [rows, setRows] = useState<Row[]>(() => toRows(initialRows ?? defaultTiers));
  const [extras, setExtras] = useState<TierBoardItem[]>([]);
  const [bg, setBg] = useState(initialBackground);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState<{ zone: string; index: number } | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [gear, setGear] = useState<number | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const all = useMemo(() => new Map([...items, ...extras].map((i) => [i.id, i])), [items, extras]);
  const placed = useMemo(() => new Set(rows.flatMap((r) => r.items)), [rows]);
  const pool = useMemo(() => [...items, ...extras].map((i) => i.id).filter((id) => !placed.has(id)), [items, extras, placed]);

  // Taslak: giriş yapmak için sayfadan ayrılınca liste kaybolmasın (yalnızca bu tarayıcıda)
  useEffect(() => {
    if (readOnly) return setLoaded(true);
    try {
      const d = JSON.parse(localStorage.getItem(draftKey) ?? "null");
      if (d?.rows) {
        const valid = new Set(items.map((i) => i.id));
        setRows(toRows(d.rows.map((r: RankedRow) => ({ ...r, items: r.items.filter((x) => valid.has(x)) }))));
        if (d.bg) setBg(d.bg);
      }
    } catch {}
    setLoaded(true);
  }, [draftKey, items, readOnly]);
  useEffect(() => {
    if (readOnly || !loaded) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ rows: rows.map((r) => ({ label: r.label, color: r.color, items: r.items.filter((x) => !x.startsWith("ek-")) })), bg }));
    } catch {}
  }, [rows, bg, draftKey, readOnly, loaded]);

  /** Seçeneği bir bölgeye (satır anahtarı ya da "pool") belirli bir sıraya taşı */
  const move = useCallback((id: string, zone: string, index?: number) => {
    setRows((rs) => {
      const next = rs.map((r) => ({ ...r, items: r.items.filter((x) => x !== id) }));
      if (zone !== "pool") {
        const r = next.find((x) => String(x.key) === zone);
        if (r) r.items.splice(index ?? r.items.length, 0, id);
      }
      return next;
    });
  }, []);

  // ---------- Sürükle-bırak (fare ve dokunmatik) ----------
  const onPointerDown = (e: React.PointerEvent, id: string, from: string) => {
    if (readOnly || e.button !== 0) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setDrag({ id, from, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, started: false });
  };
  useEffect(() => {
    if (!drag) return;
    const mv = (e: PointerEvent) => {
      const started = drag.started || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5;
      if (!started) return;
      e.preventDefault();
      setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, started: true });
      setOver(hitTest(e.clientX, e.clientY, drag.id));
    };
    const up = (e: PointerEvent) => {
      if (drag.started) {
        const t = hitTest(e.clientX, e.clientY, drag.id);
        if (t) move(drag.id, t.zone, t.index);
      } else {
        // dokun-seç: önce seçeneğe, sonra satıra dokun
        setSel((s) => (s === drag.id ? null : drag.id));
      }
      setDrag(null);
      setOver(null);
    };
    window.addEventListener("pointermove", mv, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [drag, move]);

  const zoneClick = (zone: string) => {
    if (sel) {
      move(sel, zone);
      setSel(null);
    }
  };

  // Klavye: seçeneğe odaklanıp 1-9 ile satıra, 0 ile havuza gönder; ← → ile sırasını değiştir
  const onKey = (e: React.KeyboardEvent, id: string, zone: string) => {
    if (readOnly) return;
    const n = Number(e.key);
    if (e.key >= "1" && e.key <= "9" && rows[n - 1]) {
      e.preventDefault();
      move(id, String(rows[n - 1].key));
    } else if (e.key === "0" || e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      move(id, "pool");
    } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && zone !== "pool") {
      e.preventDefault();
      const r = rows.find((x) => String(x.key) === zone)!;
      const i = r.items.indexOf(id);
      move(id, zone, Math.max(0, Math.min(r.items.length - 1, i + (e.key === "ArrowLeft" ? -1 : 1))));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSel((s) => (s === id ? null : id));
    }
  };

  // ---------- Satır işlemleri ----------
  const setRow = (key: number, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const moveRow = (i: number, d: -1 | 1) =>
    setRows((rs) => {
      const j = i + d;
      if (j < 0 || j >= rs.length) return rs;
      const n = [...rs];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const addRow = (i: number) =>
    setRows((rs) => (rs.length >= 12 ? rs : [...rs.slice(0, i), { key: ++rk, label: "Yeni", color: TIER_COLORS[rs.length % TIER_COLORS.length], items: [] }, ...rs.slice(i)]));

  const reset = () => {
    setRows(toRows(defaultTiers));
    setBg("#1a1a1a");
    setSel(null);
    toast("Liste sıfırlandı");
  };

  const addExtras = async (files: FileList | null) => {
    if (!files) return;
    const out: TierBoardItem[] = [];
    for (const f of [...files].filter((x) => x.type.startsWith("image/")).slice(0, 50)) {
      const p = await shrinkImage(f, 240);
      if (p) out.push({ id: `ek-${Date.now()}-${out.length}`, name: f.name.replace(/\.[^.]+$/, ""), color: null, imageId: null, preview: p });
    }
    setExtras((x) => [...x, ...out]);
  };

  // ---------- PNG indir ----------
  const download = async () => {
    setBusy(true);
    try {
      const S = 96, G = 4, L = 140, W = 1200, P = 12;
      const perRow = Math.floor((W - L - P * 2 - G) / (S + G));
      const heights = rows.map((r) => Math.max(1, Math.ceil(r.items.length / perRow)) * (S + G) + G);
      const H = heights.reduce((a, b) => a + b, 0) + rows.length * 2 + 56;
      const cv = document.createElement("canvas");
      cv.width = W;
      cv.height = H;
      const c = cv.getContext("2d")!;
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      const load = (src: string) =>
        new Promise<HTMLImageElement | null>((res) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = () => res(null);
          im.src = src;
        });
      let y = 0;
      for (const [ri, r] of rows.entries()) {
        const h = heights[ri];
        c.fillStyle = r.color;
        c.fillRect(0, y, L, h);
        c.fillStyle = inkOn(r.color);
        c.font = "bold 20px sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(r.label.slice(0, 14), L / 2, y + h / 2, L - 12);
        for (const [i, id] of r.items.entries()) {
          const it = all.get(id);
          if (!it) continue;
          const x = L + P + G + (i % perRow) * (S + G);
          const ty = y + G + Math.floor(i / perRow) * (S + G);
          const src = imgSrc(it);
          const im = src ? await load(src) : null;
          if (im) {
            const s = Math.min(im.width, im.height);
            c.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, x, ty, S, S);
          } else {
            const hh = hueOf(it.name);
            c.fillStyle = it.color ?? `hsl(${hh} 70% 45%)`;
            c.fillRect(x, ty, S, S);
            c.fillStyle = "#fff";
            c.font = "bold 13px sans-serif";
            c.fillText(it.name.slice(0, 12), x + S / 2, ty + S / 2, S - 8);
          }
        }
        y += h + 2;
      }
      c.fillStyle = inkOn(bg);
      c.font = "bold 18px sans-serif";
      c.textAlign = "left";
      c.fillText(`${title} · Seçmece`, P, H - 28);
      const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, "image/png"));
      if (!blob) throw new Error("Resim oluşturulamadı");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${title.replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "tier-list"}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
  };

  const save = async () => {
    setBusy(true);
    try {
      const r = await api<{ id: string }>(`/api/tierlists/${templateId}/rankings`, {
        title: saveTitle,
        background: bg,
        tiers: rows.map((x) => ({ label: x.label, color: x.color, items: x.items.filter((id) => !id.startsWith("ek-")) })),
      });
      try {
        localStorage.removeItem(draftKey);
      } catch {}
      toast("Listen kaydedildi");
      router.push(`/tierlist/r/${r.id}`);
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  };

  const renderTile = (id: string, zone: string) => {
    const it = all.get(id);
    if (!it) return null;
    return (
      <div
        key={id}
        data-tile={id}
        className={`ttile${sel === id ? " sel" : ""}${readOnly ? " ro" : ""}`}
        title={it.votes ? `${it.name} · ${it.votes} oy` : it.name}
        tabIndex={readOnly ? -1 : 0}
        role={readOnly ? "img" : "button"}
        aria-label={it.name}
        aria-pressed={readOnly ? undefined : sel === id}
        onPointerDown={(e) => onPointerDown(e, id, zone)}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => onKey(e, id, zone)}
      >
        <Tile it={it} />
      </div>
    );
  };

  const slot = (zone: string, list: string[]) => {
    const els = list.filter((id) => !(drag?.started && drag.id === id)).map((id) => renderTile(id, zone));
    if (over && over.zone === zone) els.splice(over.index, 0, <div key="__slot" className="tslot" aria-hidden="true" />);
    return els;
  };

  const ghost = drag?.started ? all.get(drag.id) : null;

  return (
    <div className="tierwrap">
      <div className="tboard" style={{ background: bg }}>
        {rows.map((r, i) => (
          <div className="trow" key={r.key}>
            <div className="tlabel" style={{ background: r.color, color: inkOn(r.color) }}>
              {readOnly ? (
                <span>{r.label}</span>
              ) : (
                <span contentEditable suppressContentEditableWarning spellCheck={false} onBlur={(e) => setRow(r.key, { label: (e.currentTarget.textContent ?? "").trim().slice(0, 40) || "?" })} aria-label="Satır adı">
                  {r.label}
                </span>
              )}
            </div>
            <div
              className={`tzone${over?.zone === String(r.key) ? " hot" : ""}${sel ? " pick" : ""}`}
              data-zone={readOnly ? undefined : String(r.key)}
              onClick={() => zoneClick(String(r.key))}
            >
              {slot(String(r.key), r.items)}
            </div>
            {!readOnly && (
              <div className="tctl">
                <button className="tgear" onClick={() => setGear(gear === r.key ? null : r.key)} aria-label={`${r.label} satırı ayarları`} aria-expanded={gear === r.key}>
                  ⚙
                </button>
                <div className="tarrows">
                  <button onClick={() => moveRow(i, -1)} disabled={i === 0} aria-label="Satırı yukarı taşı">
                    ▲
                  </button>
                  <button onClick={() => moveRow(i, 1)} disabled={i === rows.length - 1} aria-label="Satırı aşağı taşı">
                    ▼
                  </button>
                </div>
                {gear === r.key && (
                  <div className="tpop" role="dialog" aria-label="Satır ayarları">
                    <label>
                      Satır adı
                      <input value={r.label} maxLength={40} onChange={(e) => setRow(r.key, { label: e.target.value })} />
                    </label>
                    <div className="swatches">
                      {TIER_COLORS.map((c) => (
                        <button key={c} aria-label={c} className={r.color === c ? "on" : undefined} style={{ background: c }} onClick={() => setRow(r.key, { color: c })} />
                      ))}
                    </div>
                    <div className="tpop-acts">
                      <button onClick={() => addRow(i)} disabled={rows.length >= 12}>Üste satır ekle</button>
                      <button onClick={() => addRow(i + 1)} disabled={rows.length >= 12}>Alta satır ekle</button>
                      <button onClick={() => setRow(r.key, { items: [] })}>Satırı boşalt</button>
                      <button
                        className="danger"
                        disabled={rows.length <= 1}
                        onClick={() => {
                          setRows((rs) => rs.filter((x) => x.key !== r.key));
                          setGear(null);
                        }}
                      >
                        Satırı sil
                      </button>
                      <button onClick={() => setGear(null)}>Kapat</button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {!readOnly && (
        <>
          <div className="pooltitle">
            <b>Resimler</b>
            <span className="muted">
              {pool.length} yerleştirilmedi · Sürükleyip bir satıra bırak. Dokunmatikte: önce resme, sonra satıra dokun. Klavyede: 1-{Math.min(9, rows.length)} satıra, 0 geri.
            </span>
          </div>
          <div className={`tpool${over?.zone === "pool" ? " hot" : ""}${sel ? " pick" : ""}`} data-zone="pool" onClick={() => zoneClick("pool")}>
            {pool.length ? slot("pool", pool) : <span className="muted" style={{ padding: 12 }}>Bütün resimleri yerleştirdin.</span>}
          </div>

          <div className="tactions">
            {!saveable ? null : loggedIn ? (
              saveOpen ? (
                <div className="tsave">
                  <input value={saveTitle} onChange={(e) => setSaveTitle(e.target.value)} maxLength={90} placeholder="Listene bir başlık ver (isteğe bağlı)" autoFocus />
                  <button className="pri" onClick={save} disabled={busy}>
                    {busy ? "Kaydediliyor…" : "Kaydet ve paylaş"}
                  </button>
                  <button onClick={() => setSaveOpen(false)}>Vazgeç</button>
                </div>
              ) : (
                <button className="pri big" onClick={() => setSaveOpen(true)} disabled={!placed.size}>
                  Kaydet
                </button>
              )
            ) : (
              <Link className="btn pri big" href={`/giris?next=/tierlist/${templateId}`}>
                Kaydetmek için giriş yap
              </Link>
            )}
            <button className="big" onClick={download} disabled={busy}>
              PNG olarak indir
            </button>
          </div>

          <div className="ttools">
            <label className="btn">
              Ek resim ekle
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  addExtras(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            <label className="btn">
              Arka plan rengi
              <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="colorpick" aria-label="Arka plan rengi" />
            </label>
            <button onClick={reset}>Sıfırla</button>
          </div>
          <p className="muted" style={{ fontSize: 13, textAlign: "center", margin: 0 }}>
            Ek resimler siteye yüklenmez; yalnızca indirdiğin PNG&apos;de görünür ve kaydedilen listeye girmez. Listen bu tarayıcıda taslak olarak saklanır.
          </p>
        </>
      )}

      {readOnly && (
        <div className="tactions">
          <button className="big" onClick={download} disabled={busy}>
            PNG olarak indir
          </button>
        </div>
      )}

      {ghost && drag && (
        <div className="tghost" style={{ left: drag.x - drag.dx, top: drag.y - drag.dy }} aria-hidden="true">
          <Tile it={ghost} />
        </div>
      )}
    </div>
  );
}
