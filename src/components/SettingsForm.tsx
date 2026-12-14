"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, toast } from "@/lib/client";
import { HANDLE_COOLDOWN_DAYS, HANDLE_RE, SOCIALS } from "@/lib/socials";
import { AvatarForm } from "./AvatarForm";

type Init = {
  username: string;
  handle: string;
  bio: string;
  socials: Record<string, string>;
  isPublic: boolean;
  spoilerBlur: boolean;
  avatarId: string | null;
  nextHandleChange: string | null;
};

const TABS = [
  ["hesap", "Hesap"],
  ["sosyal", "Sosyal bağlantılar"],
  ["gizlilik", "Gizlilik"],
  ["guvenlik", "Güvenlik"],
] as const;
type Tab = (typeof TABS)[number][0];

async function save(data: object) {
  const r = await api<{ message?: string; relogin?: boolean; handle?: string }>("/api/me", data, "PATCH");
  if (r.message) toast(r.message);
  return r;
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch${on ? " on" : ""}`} onClick={() => onChange(!on)}>
      <i />
    </button>
  );
}

export function SettingsForm({ initial }: { initial: Init }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("hesap");
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
    const h = window.location.hash.slice(1) as Tab;
    if (TABS.some(([k]) => k === h)) setTab(h);
  }, []);
  const pick = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", `#${t}`);
  };

  // Hesap
  const [username, setUsername] = useState(initial.username);
  const [handle, setHandle] = useState(initial.handle);
  const [newHandle, setNewHandle] = useState("");
  const [bio, setBio] = useState(initial.bio);
  // Sosyal
  const [socials, setSocials] = useState<Record<string, string>>(initial.socials);
  // Gizlilik
  const [isPublic, setIsPublic] = useState(initial.isPublic);
  const [spoiler, setSpoiler] = useState(initial.spoilerBlur);
  // Güvenlik
  const [cur, setCur] = useState("");
  const [nw, setNw] = useState("");
  const [delPw, setDelPw] = useState("");
  const [delOk, setDelOk] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
  };

  const handleOk = HANDLE_RE.test(newHandle);

  return (
    <div className="settings">
      <h1>Ayarlar</h1>
      <div className="stabs" role="tablist">
        {TABS.map(([k, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : undefined} onClick={() => pick(k)}>
            {n}
          </button>
        ))}
      </div>

      {tab === "hesap" && (
        <div className="sgrid">
          <section className="scard">
            <h2>Profil fotoğrafı</h2>
            <AvatarForm username={username} avatarId={initial.avatarId} />
          </section>

          <section className="scard">
            <h2>Kullanıcı adı</h2>
            <p className="muted">Herkesin gördüğü ad. Giriş yaparken de bu adı kullanırsın.</p>
            <div className="srow">
              <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={20} aria-label="Kullanıcı adı" />
              <button disabled={busy || username === initial.username} onClick={() => run(async () => { await save({ kind: "username", username }); router.refresh(); })}>
                Kaydet
              </button>
            </div>
          </section>

          <section className="scard">
            <h2>Profil adresi</h2>
            <p className="muted">Kullanıcı adın insanların gördüğü ad, profil adresin ise ziyaret ettikleri bağlantı.</p>
            <dl className="sdl">
              <dt>Şu anki adres</dt>
              <dd>
                <Link href={`/u/${handle}`}>
                  {origin}/u/{handle}
                </Link>
              </dd>
            </dl>
            <div className="warnbox">
              <b>Adresi değiştirirsen eski bağlantılar çalışmaz.</b> Paylaştığın ve kaydedilen eski bağlantılar yeni adrese yönlenmez.
            </div>
            <label className="slabel">
              Yeni adres
              <div className="prefix">
                <span>/u/</span>
                <input value={newHandle} onChange={(e) => setNewHandle(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} maxLength={30} placeholder="yeni-adresin" />
              </div>
            </label>
            <p className="muted" style={{ fontSize: 13 }}>
              Küçük harf, rakam ve tire; 3-30 karakter. Adresini {HANDLE_COOLDOWN_DAYS} günde bir değiştirebilirsin.
              {initial.nextHandleChange && ` Bir sonraki değişiklik: ${new Date(initial.nextHandleChange).toLocaleDateString("tr-TR")}.`}
            </p>
            <button
              disabled={busy || !handleOk || !!initial.nextHandleChange}
              onClick={() =>
                run(async () => {
                  const r = await save({ kind: "handle", handle: newHandle });
                  if (r.handle) {
                    setHandle(r.handle);
                    setNewHandle("");
                    router.refresh();
                  }
                })
              }
            >
              Adresi değiştir
            </button>
          </section>

          <section className="scard">
            <div className="srow" style={{ justifyContent: "space-between" }}>
              <h2>Biyografi</h2>
              <span className="muted">{bio.length}/200</span>
            </div>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} rows={3} placeholder="Kendinden bahset…" aria-label="Biyografi" />
            <button disabled={busy || bio === initial.bio} onClick={() => run(() => save({ kind: "bio", bio }))}>
              Biyografiyi kaydet
            </button>
          </section>
        </div>
      )}

      {tab === "sosyal" && (
        <section className="scard">
          <h2>Sosyal bağlantılar</h2>
          <p className="muted">Profil sayfanda görünür. Boş bıraktıkların gösterilmez.</p>
          <div className="socgrid">
            {SOCIALS.map(([k, name, ph]) => (
              <label key={k} className="slabel">
                {name}
                <input
                  value={socials[k] ?? ""}
                  onChange={(e) => setSocials((s) => ({ ...s, [k]: e.target.value }))}
                  placeholder={ph}
                  maxLength={120}
                  type={k === "email" ? "email" : "text"}
                />
              </label>
            ))}
          </div>
          <button className="pri" disabled={busy} onClick={() => run(() => save({ kind: "socials", socials: Object.fromEntries(SOCIALS.map(([k]) => [k, socials[k] ?? ""])) }))}>
            Hepsini kaydet
          </button>
        </section>
      )}

      {tab === "gizlilik" && (
        <section className="scard">
          <h2>Gizlilik</h2>
          <div className="sopt">
            <div>
              <b>Herkese açık profil</b>
              <p className="muted">Kapalıysa profil sayfan başkalarına gizlenir. Turnuva ve testlerin oynanmaya devam eder.</p>
            </div>
            <Switch on={isPublic} onChange={setIsPublic} label="Herkese açık profil" />
          </div>
          <div className="sopt">
            <div>
              <b>Sıralamaları bulanık göster</b>
              <p className="muted">Turnuva sayfasındaki sıralama, sen dokunana kadar bulanık görünür; böylece hangi seçeneğin önde olduğunu görüp etkilenmezsin.</p>
            </div>
            <Switch on={spoiler} onChange={setSpoiler} label="Sıralamaları bulanık göster" />
          </div>
          <button className="pri" disabled={busy || (isPublic === initial.isPublic && spoiler === initial.spoilerBlur)} onClick={() => run(async () => { await save({ kind: "privacy", isPublic, spoilerBlur: spoiler }); router.refresh(); })}>
            Kaydet
          </button>
        </section>
      )}

      {tab === "guvenlik" && (
        <div className="sgrid">
          <section className="scard">
            <h2>Şifre değiştir</h2>
            <label className="slabel">
              Mevcut şifre
              <input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
            </label>
            <label className="slabel">
              Yeni şifre (en az 8 karakter)
              <input type="password" value={nw} onChange={(e) => setNw(e.target.value)} autoComplete="new-password" minLength={8} />
            </label>
            <button
              disabled={busy || !cur || nw.length < 8}
              onClick={() =>
                run(async () => {
                  const r = await save({ kind: "password", current: cur, next: nw });
                  if (r.relogin) {
                    router.push("/giris?next=/ayarlar");
                    router.refresh();
                  }
                })
              }
            >
              Şifreyi değiştir
            </button>
          </section>

          <section className="scard danger">
            <h2>Hesabı sil</h2>
            <p>
              Hesabın, oluşturduğun turnuvalar ve testler, yorumların ve yüklediğin resimler <b>kalıcı olarak silinir</b>. Bu işlem geri alınamaz.
              Oynadığın oyunların istatistikleri isimsiz olarak kalır.
            </p>
            <label className="slabel">
              Şifren
              <input type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" />
            </label>
            <label className="slabel">
              Onaylamak için <b>SİL</b> yaz
              <input value={delOk} onChange={(e) => setDelOk(e.target.value)} />
            </label>
            <button
              className="redbtn"
              disabled={busy || !delPw || !["SİL", "SIL"].includes(delOk.trim().toLocaleUpperCase("tr"))}
              onClick={() =>
                run(async () => {
                  await api("/api/me", { password: delPw, confirm: delOk }, "DELETE");
                  toast("Hesabın silindi");
                  router.push("/");
                  router.refresh();
                })
              }
            >
              Hesabımı kalıcı olarak sil
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
