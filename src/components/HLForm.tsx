"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { api, toast } from "@/lib/client";
import { hlFormat, hlItemsToText, parseHLItems, type HLMode } from "@/lib/hlData";
import { DeleteButton } from "./DeleteButton";

type Init = HLMode & { id?: string; sort?: number };

const BLANK: Init = {
  slug: "",
  label: "",
  emoji: "",
  question: "",
  unit: "",
  sub: "",
  decimals: 0,
  more: "Daha fazla",
  less: "Daha az",
  winText: "Hepsini bildin!",
  source: "",
  items: [],
  sort: 0,
};

const PRESETS: [string, string][] = [
  ["Daha fazla", "Daha az"],
  ["Daha yüksek", "Daha alçak"],
  ["Daha büyük", "Daha küçük"],
  ["Daha uzun", "Daha kısa"],
  ["Daha eski", "Daha yeni"],
];

export function HLForm({ initial }: { initial?: Init }) {
  const router = useRouter();
  const [f, setF] = useState<Init>(initial ?? BLANK);
  const [text, setText] = useState(() => hlItemsToText(initial?.items ?? []));
  const [busy, setBusy] = useState(false);
  const parsed = useMemo(() => parseHLItems(text), [text]);
  const set = <K extends keyof Init>(k: K, v: Init[K]) => setF((p) => ({ ...p, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed.errors.length) return toast(parsed.errors[0]);
    setBusy(true);
    try {
      const { id: _id, ...rest } = f;
      const payload = { ...rest, items: parsed.items };
      if (initial?.id) await api(`/api/hl/${initial.id}`, payload, "PATCH");
      else await api("/api/hl", payload);
      toast("Kaydedildi");
      router.push("/admin?bolum=yuksek-alcak");
      router.refresh();
    } catch (err) {
      toast((err as Error).message);
      setBusy(false);
    }
  };

  const sample = parsed.items[0];

  return (
    <form className="hlf" onSubmit={save}>
      <div className="grid2">
        <label>
          Tür adı
          <input value={f.label} onChange={(e) => set("label", e.target.value)} placeholder="Dağ yüksekliği" maxLength={40} required />
        </label>
        <label>
          Emoji <small>(isteğe bağlı)</small>
          <input value={f.emoji} onChange={(e) => set("emoji", e.target.value)} placeholder="🏔️" maxLength={8} />
        </label>
        <label>
          Adres kısa adı <small>/yuksek-alcak?tur=…</small>
          <input value={f.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} placeholder="dag" maxLength={30} required pattern="[a-z0-9-]{2,30}" />
        </label>
        <label>
          Menüdeki sırası <small>(küçük olan önce)</small>
          <input type="number" min={0} max={999} value={f.sort ?? 0} onChange={(e) => set("sort", Number(e.target.value))} />
        </label>
      </div>
      <label>
        Soru
        <input value={f.question} onChange={(e) => set("question", e.target.value)} placeholder="Hangi dağ daha yüksek?" maxLength={90} required />
      </label>
      <div className="grid2">
        <label>
          Birim <small>(sayıdan sonra)</small>
          <input value={f.unit} onChange={(e) => set("unit", e.target.value)} placeholder="m" maxLength={16} />
        </label>
        <label>
          Alt yazı <small>(sayının altında)</small>
          <input value={f.sub} onChange={(e) => set("sub", e.target.value)} placeholder="yüksekliğinde" maxLength={40} />
        </label>
        <label>
          Ondalık basamak
          <select value={f.decimals} onChange={(e) => set("decimals", Number(e.target.value))}>
            {[0, 1, 2, 3].map((d) => (
              <option key={d} value={d}>
                {d === 0 ? "Yok (8.849)" : `${d} (${(8.849).toFixed(d).replace(".", ",")})`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid2">
        <label>
          Düğmeler
          <select
            value={PRESETS.findIndex(([a, b]) => a === f.more && b === f.less)}
            onChange={(e) => {
              const p = PRESETS[Number(e.target.value)];
              if (p) setF((x) => ({ ...x, more: p[0], less: p[1] }));
            }}
          >
            <option value={-1}>Özel</option>
            {PRESETS.map(([a, b], i) => (
              <option key={a} value={i}>
                {a} / {b}
              </option>
            ))}
          </select>
        </label>
        <label>
          Fazla düğmesi
          <input value={f.more} onChange={(e) => set("more", e.target.value)} maxLength={24} required />
        </label>
        <label>
          Az düğmesi
          <input value={f.less} onChange={(e) => set("less", e.target.value)} maxLength={24} required />
        </label>
      </div>
      <label>
        Hepsini bilince çıkan yazı
        <input value={f.winText} onChange={(e) => set("winText", e.target.value)} maxLength={60} required />
      </label>
      <label>
        Kaynak <small>(oyunun altında görünür)</small>
        <input value={f.source} onChange={(e) => set("source", e.target.value)} maxLength={300} placeholder="Örn. NASA verileri, yuvarlanmış değerler." />
      </label>
      <label>
        Seçenekler <small>— her satıra bir tane: ad; değer (örn. Everest; 8849 ya da İstanbul; 15,66). Binlik ayırıcı kullanma.</small>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={"Everest; 8849\nK2; 8611\nAğrı Dağı; 5137"} spellCheck={false} />
      </label>
      <p className="muted" style={{ margin: 0, fontSize: 14 }}>
        {parsed.items.length} seçenek
        {sample && ` · kartta böyle görünür: ${sample[0]} — ${hlFormat(f, sample[1])}${f.sub ? ` ${f.sub}` : ""}`}
        {parsed.errors.length > 0 && <span style={{ color: "var(--red)", display: "block" }}>{parsed.errors.slice(0, 3).join(" · ")}</span>}
      </p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="pri" type="submit" disabled={busy}>
          {initial?.id ? "Kaydet" : "Türü ekle"}
        </button>
        <button type="button" onClick={() => router.push("/admin?bolum=yuksek-alcak")}>
          Vazgeç
        </button>
        {initial?.id && <DeleteButton id={initial.id} url={`/api/hl/${initial.id}`} redirectTo="/admin?bolum=yuksek-alcak" label="Türü sil" />}
      </div>
    </form>
  );
}
