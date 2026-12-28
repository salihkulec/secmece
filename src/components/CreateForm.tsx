"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MIN_ITEMS as T_MIN } from "@/lib/bracket";
import { DEFAULT_TIERS, TIER_COLORS, inkOn, type TierRow } from "@/lib/tier";
import { api, prepareImage, shrinkImage, toast } from "@/lib/client";
import { Face } from "./Face";
import { creditText, type Credit } from "@/lib/credit";

/** Formdaki bir seçenek.
 *  id: var olan seçenek (düzenleme), image: yeni yüklenen resim, imageId: kayıtlı resim,
 *  dropImage: kayıtlı resim kaldırılacak. */
type Draft = {
  key: number;
  id?: string;
  name: string;
  color?: string | null;
  image?: string;
  imageId?: string | null;
  dropImage?: boolean;
  credit?: Credit | null; // otomatik bulunan resmin atıfı
  notFound?: boolean; // otomatik aramada resim bulunamadı
};

export type EditInitial = {
  id: string;
  title: string;
  description: string;
  category: string;
  coverId: string | null;
  items: { id: string; name: string; color: string | null; imageId: string | null; credit?: Credit | null }[];
  tiers?: TierRow[]; // yalnızca tier list
};

/** Formun iki kullanımı: turnuva ve tier list şablonu */
const KINDS = {
  tournament: { api: "/api/tournaments", page: "/t", noun: "turnuva", Noun: "Turnuva", min: T_MIN },
  tierlist: { api: "/api/tierlists", page: "/tierlist", noun: "tier list", Noun: "Tier list", min: 2 },
} as const;

/** Tek kayıtta gönderilebilecek yeni resim verisi. Tarayıcı ve sunucu tek seferde bundan çok fazlasını işleyemez;
 *  kalan resimler düzenleme sayfasından eklenebilir (kayıtlı resimler yeniden gönderilmez). */
const MAX_SAVE_CHARS = 300_000_000;

let seq = 0;

export function CreateForm({
  categories,
  initial,
  kind = "tournament",
}: {
  categories: string[];
  initial?: EditInitial;
  kind?: keyof typeof KINDS;
}) {
  const K = KINDS[kind];
  const MIN_ITEMS = K.min;
  const isTier = kind === "tierlist";
  const [tiers, setTiers] = useState<TierRow[]>(initial?.tiers ?? DEFAULT_TIERS);
  const router = useRouter();
  const editing = !!initial;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [desc, setDesc] = useState(initial?.description ?? "");
  const [cat, setCat] = useState(initial?.category ?? categories[0]);
  const [items, setItems] = useState<Draft[]>(() => (initial?.items ?? []).map((it) => ({ key: ++seq, ...it })));
  const [cover, setCover] = useState<string | null>(null); // yeni yüklenen kapak
  const [coverId, setCoverId] = useState<string | null>(initial?.coverId ?? null); // kayıtlı kapak
  const [text, setText] = useState("");
  const [over, setOver] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState<{ done: number; total: number } | null>(null);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const fs = [...files].filter((f) => f.type.startsWith("image/"));
    let out: Draft[] = [];
    let added = 0;
    let big = 0;
    // çok sayıda resimde ekran boş kalmasın diye parça parça ekle
    const flush = () => {
      const batch = out;
      out = [];
      added += batch.length;
      setItems((p) => [...p, ...batch]);
    };
    for (const f of fs) {
      const image = await prepareImage(f);
      if (image === "too-big") big++;
      else if (image) out.push({ key: ++seq, name: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 40), image });
      if (out.length >= 25) flush();
    }
    flush();
    const skipped = big ? `${big} hareketli resim 10 MB sınırını aştığı için eklenmedi` : "";
    if (added || big) toast([added ? `${added} resim eklendi` : "", skipped].filter(Boolean).join(". "));
  };

  const setImage = async (key: number, file: File | undefined) => {
    if (!file) return;
    const image = await prepareImage(file);
    if (image === "too-big") return toast("Hareketli resim en fazla 10 MB olabilir");
    if (!image) return toast("Resim okunamadı");
    setItems((p) => p.map((x) => (x.key === key ? { ...x, image, dropImage: false, credit: null, notFound: false } : x)));
  };

  const removeImage = (key: number) =>
    setItems((p) => p.map((x) => (x.key === key ? { ...x, image: undefined, dropImage: !!x.imageId, credit: null } : x)));

  const hasImg = (x: Draft) => !!x.image || (!!x.imageId && !x.dropImage);
  const missing = items.filter((x) => !hasImg(x) && !x.color && x.name.trim());

  // Resmi olmayan seçenekler için Vikipedi'de sırayla ara (sunucuyu ve Vikipedi'yi yormamak için tek tek)
  const autoFind = async () => {
    const list = missing.map((x) => ({ key: x.key, name: x.name.trim() }));
    if (!list.length) return;
    setAuto({ done: 0, total: list.length });
    let found = 0;
    for (const [n, it] of list.entries()) {
      try {
        const r = await api<{ found: boolean; image?: string; credit?: Credit; error?: string }>("/api/autoimage", { name: it.name });
        if (r.error && n === 0) {
          toast(r.error);
          break;
        }
        setItems((p) =>
          p.map((x) =>
            x.key !== it.key || hasImg(x)
              ? x
              : r.found && r.image
                ? { ...x, image: r.image, credit: r.credit ?? null, dropImage: false, notFound: false }
                : { ...x, notFound: true },
          ),
        );
        if (r.found) found++;
      } catch (e) {
        toast((e as Error).message);
        break;
      }
      setAuto({ done: n + 1, total: list.length });
    }
    setAuto(null);
    toast(`${found}/${list.length} seçenek için resim bulundu. Beğenmediklerini kaldırıp kaydet.`);
  };

  const pickCover = async (file: File | undefined) => {
    if (!file) return;
    const img = await shrinkImage(file, 1000, 16 / 10);
    if (!img) return toast("Resim okunamadı");
    setCover(img);
  };
  const coverChanged = cover !== null || (initial?.coverId ?? null) !== coverId;
  const coverSrc = cover ?? (coverId ? `/api/images/${coverId}` : null);

  const addText = () => {
    const v = text.trim();
    if (!v) return;
    setItems((p) => [...p, { key: ++seq, name: v.slice(0, 40) }]);
    setText("");
  };

  const move = (k: number, d: -1 | 1) =>
    setItems((p) => {
      const j = k + d;
      if (j < 0 || j >= p.length) return p;
      const n = [...p];
      [n[k], n[j]] = [n[j], n[k]];
      return n;
    });

  const save = async () => {
    setErr("");
    if (title.trim().length < 3) return setErr("Başlık en az 3 karakter olmalı.");
    if (items.length < MIN_ITEMS) return setErr(`En az ${MIN_ITEMS} seçenek gerekli.`);
    if (items.some((x) => !x.name.trim())) return setErr("Her seçeneğin bir adı olmalı.");
    const chars = items.reduce((n, x) => n + (x.image?.length ?? 0), cover?.length ?? 0);
    if (chars > MAX_SAVE_CHARS)
      return setErr("Yeni resimlerin toplamı tek seferde kaydetmek için çok büyük (yaklaşık 220 MB). Bir kısmını çıkarıp kaydet, kalanını düzenleme sayfasından ekle.");
    setBusy(true);
    const payload = {
      title,
      description: desc,
      category: cat,
      ...(cover ? { cover } : coverChanged ? { cover: null } : {}),
      ...(isTier ? { tiers } : {}),
      items: items.map((x) => ({
        ...(x.id ? { id: x.id } : {}),
        name: x.name.trim(),
        ...(x.image ? { image: x.image, ...(x.credit ? { credit: x.credit } : {}) } : x.dropImage ? { image: null } : {}),
      })),
    };
    try {
      const r = editing
        ? await api<{ id: string }>(`${K.api}/${initial!.id}`, payload, "PATCH")
        : await api<{ id: string }>(K.api, payload);
      toast(editing ? "Değişiklikler kaydedildi" : `${K.Noun} yayınlandı`);
      router.push(`${K.page}/${r.id}`);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const left = MIN_ITEMS - items.length;
  const removedExisting = initial ? initial.items.filter((o) => !items.some((x) => x.id === o.id)).length : 0;

  return (
    <div className="form">
      <h1>{editing ? `${K.Noun} düzenle` : `${K.Noun} oluştur`}</h1>
      <p className="muted" style={{ margin: 0 }}>
        En az {MIN_ITEMS} seçenek; üst sınır yok. Yayınladığın {K.noun} herkese açık olur; yalnızca hakkına sahip olduğun resimleri yükle.
      </p>
      <div className="fg">
        <label>
          Başlık
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={isTier ? 90 : 70} placeholder={isTier ? "Örn. Türk dizileri tier list" : "Örn. En iyi çizgi film karakteri"} />
        </label>
        <label>
          Kategori
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Açıklama
        <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} maxLength={isTier ? 300 : 200} placeholder="Kısa bir açıklama (isteğe bağlı)" />
      </label>
      {isTier && (
        <div className="tiered">
          <div className="qb-h">
            <b>Varsayılan satırlar</b>
            <span className="muted" style={{ fontSize: 13 }}>Oyuncular kendi listelerinde bunları değiştirebilir.</span>
          </div>
          {tiers.map((t, i) => (
            <div className="tierrow-ed" key={i}>
              <span className="tlbl" style={{ background: t.color, color: inkOn(t.color) }}>{t.label || "?"}</span>
              <input value={t.label} maxLength={40} onChange={(e) => setTiers((l) => l.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} aria-label={`${i + 1}. satır adı`} />
              <div className="swatches" role="radiogroup" aria-label="Renk">
                {TIER_COLORS.map((c) => (
                  <button key={c} type="button" role="radio" aria-checked={t.color === c} aria-label={c} className={t.color === c ? "on" : undefined} style={{ background: c }} onClick={() => setTiers((l) => l.map((x, j) => (j === i ? { ...x, color: c } : x)))} />
                ))}
              </div>
              <button type="button" className="x" disabled={tiers.length <= 1} onClick={() => setTiers((l) => l.filter((_, j) => j !== i))} aria-label="Satırı sil">
                ×
              </button>
            </div>
          ))}
          {tiers.length < 12 && (
            <button type="button" className="addans" onClick={() => setTiers((l) => [...l, { label: "Yeni", color: TIER_COLORS[l.length % TIER_COLORS.length] }])}>
              + Satır ekle
            </button>
          )}
        </div>
      )}
      <div className="coverbox">
        <div className="coverprev">
          {coverSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverSrc} alt="Kapak önizlemesi" />
          ) : (
            <span className="muted">Kapak yok: kartta ilk 4 seçeneğin resmi gösterilir</span>
          )}
        </div>
        <div style={{ display: "grid", gap: 8, alignContent: "center" }}>
          <b>Kapak resmi</b>
          <span className="muted" style={{ fontSize: 13 }}>
            İsteğe bağlı. Ortadan 16:10 oranında kırpılır; keşfet kartında ve turnuva sayfasında görünür.
          </span>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <label className="btn">
              {coverSrc ? "Kapağı değiştir" : "Kapak seç"}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  pickCover(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {coverSrc && (
              <button
                onClick={() => {
                  setCover(null);
                  setCoverId(null);
                }}
              >
                Kapağı kaldır
              </button>
            )}
          </div>
        </div>
      </div>
      <div
        className={`drop${over ? " over" : ""}`}
        onDragEnter={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <b>Yeni seçenek olarak resimleri buraya sürükle</b>
        <span className="muted">ya da</span>
        <label className="btn pri" style={{ display: "inline-flex" }}>
          Resim seç
          <input
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <span className="muted" style={{ fontSize: 13 }}>
          Var olan bir seçeneğin resmini değiştirmek için aşağıda kartının üzerindeki “Resim” düğmesini kullan.
        </span>
      </div>
      <div className="autobox">
        <div>
          <b>Resimleri otomatik bul</b>
          <span className="muted">
            {items.length === 0
              ? "Önce aşağıdaki “Resimsiz seçenek ekle” kutusuna seçeneklerin adlarını yazıp her birinden sonra Ekle'ye bas; sonra bu düğme açılır."
              : missing.length === 0
                ? items.every((x) => x.color)
                  ? "Bu turnuvadaki seçenekler renk olduğu için resim aranmaz."
                  : "Bütün seçeneklerin zaten resmi var. Bir resmi değiştirmek istersen kartındaki “Kaldır”a bas; düğme yeniden açılır."
                : `Resmi olmayan ${missing.length} seçenek için Türkçe Vikipedi'de serbest lisanslı fotoğraf aranır. Fotoğrafı çekenin adı otomatik eklenir.`}
          </span>
        </div>
        <button className="yel" onClick={autoFind} disabled={!!auto || busy || missing.length === 0}>
          {auto ? `Aranıyor… ${auto.done}/${auto.total}` : "Vikipedi'den bul"}
        </button>
      </div>
      <div className="addt">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addText();
            }
          }}
          maxLength={40}
          placeholder="Resimsiz seçenek ekle (sadece isim)"
          aria-label="Resimsiz seçenek adı"
        />
        <button onClick={addText}>Ekle</button>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <b>
          {items.length} seçenek{left > 0 ? ` · en az ${left} daha ekle` : ""}
        </b>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {editing && (
            <Link className="btn" href={`${K.page}/${initial!.id}`}>
              Vazgeç
            </Link>
          )}
          <button className="pri" onClick={save} disabled={busy}>
            {busy ? "Kaydediliyor…" : editing ? "Değişiklikleri kaydet" : "Yayınla"}
          </button>
        </div>
      </div>
      {removedExisting > 0 && (
        <p className="warn">
          {removedExisting} seçenek silinecek; istatistikleri de kaybolur. Kaydetmeden önce emin ol.
        </p>
      )}
      <p className="err" role="alert">
        {err}
      </p>
      <div className="items">
        {items.map((it, k) => {
          const face = { name: it.name || "?", color: it.color, preview: it.image, imageId: it.dropImage || it.image ? null : it.imageId };
          const hasImage = !!it.image || (!!it.imageId && !it.dropImage);
          return (
            <div className="it" key={it.key}>
              <div className="ph2">
                <Face item={face} />
                <button className="x" aria-label={`${it.name} seçeneğini kaldır`} onClick={() => setItems((p) => p.filter((_, i) => i !== k))}>
                  ×
                </button>
                <div className="imgacts">
                  <label className="mini-btn">
                    {hasImage ? "Resmi değiştir" : "Resim ekle"}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        setImage(it.key, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {hasImage && (
                    <button className="mini-btn" onClick={() => removeImage(it.key)}>
                      Kaldır
                    </button>
                  )}
                </div>
              </div>
              {it.credit && hasImage && <span className="credit" title={creditText(it.credit)}>{creditText(it.credit)}</span>}
              {it.notFound && !hasImage && <span className="credit nf">Vikipedi&apos;de resim bulunamadı</span>}
              <div className="itrow">
                <input
                  value={it.name}
                  maxLength={40}
                  aria-label="Seçenek adı"
                  onChange={(e) => {
                    const v = e.target.value;
                    setItems((p) => p.map((x, i) => (i === k ? { ...x, name: v } : x)));
                  }}
                />
                <button className="arr" onClick={() => move(k, -1)} disabled={k === 0} aria-label="Öne al">
                  ←
                </button>
                <button className="arr" onClick={() => move(k, 1)} disabled={k === items.length - 1} aria-label="Sona al">
                  →
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
