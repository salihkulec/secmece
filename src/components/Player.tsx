"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { hueOf, placeName, roundName, sizesFor } from "@/lib/bracket";
import { api, reducedMotion, shuffle, toast } from "@/lib/client";
import { DEFAULT_TIERS } from "@/lib/tier";
import { Face } from "./Face";
import { TierBoard } from "./TierBoard";
import { Avatar } from "./Avatar";
import { levelInfo } from "@/lib/level";
import { tasteTitle, type Taste } from "@/lib/taste";
import { creditText, type Credit } from "@/lib/credit";

type Item = { id: string; name: string; color: string | null; imageId: string | null; credit?: Credit | null };
export type PlayerInfo = {
  id: string;
  title: string;
  description: string;
  category: string;
  coverId: string | null;
  playCount: number;
  author: { username: string; handle: string | null; avatarId: string | null; xp: number; bio: string } | null;
};
type Info = PlayerInfo;

export type Mode = "bracket" | "koth" | "blind" | "tier";

const MODES: Record<Mode, { name: string; desc: string; winner: string; sizeLabel: string }> = {
  bracket: { name: "Turnuva Ağacı", desc: "İkişerli eşleşmeler, kazanan üst tura çıkar.", winner: "ŞAMPİYON", sizeLabel: "Turlar" },
  koth: { name: "O mu, Bu mu?", desc: "Seçtiğin kalır, sıradaki rakiple karşılaşır.", winner: "KRAL", sizeLabel: "Kaç seçenek" },
  blind: { name: "Kör Sıralama", desc: "Seçenekler tek tek gelir; yerini hemen seç, sonrakini göremezsin.", winner: "1 NUMARA", sizeLabel: "Kaç sıra" },
  tier: { name: "Tier List", desc: "Seçenekleri S'den F'ye satırlara sürükle.", winner: "S", sizeLabel: "Kaç seçenek" },
};
const MODE_KEYS = Object.keys(MODES) as Mode[];

function ModeIcon({ m }: { m: Mode }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      {m === "bracket" && <path {...p} d="M3 5h5v4H3zM3 15h5v4H3zM8 7h3v10H8M11 12h4M15 10h6v4h-6z" />}
      {m === "koth" && <path {...p} d="M4 18h16M5 18 3.5 8l5 4L12 5l3.5 7 5-4L19 18" />}
      {m === "blind" && <path {...p} d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />}
      {m === "tier" && <path {...p} d="M3 4h18v16H3zM3 9.3h18M3 14.6h18M8 4v16" />}
    </svg>
  );
}

/** Mod için seçilebilecek oyun büyüklükleri */
function sizesForMode(m: Mode, n: number): number[] {
  if (m === "bracket") return sizesFor(n);
  if (m === "blind") {
    const s = [5, 10, 15, 20].filter((x) => x <= n);
    return s.length ? s : n >= 2 ? [n] : [];
  }
  return [...new Set([...sizesFor(n), n])].filter((x) => x >= 2).sort((a, b) => a - b);
}

const sizeText = (m: Mode, s: number, total: number) =>
  m === "bracket" ? `${roundName(s)} · ${s}` : s === total && m !== "blind" ? `Hepsi · ${s}` : String(s);

export function Player({ t, items, initialMode = "bracket" }: { t: Info; items: Item[]; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const sizes = sizesForMode(mode, items.length);
  const [size, setSize] = useState<number>(() => {
    const s = sizesForMode(initialMode, items.length);
    return s[s.length - 1] ?? 0;
  });
  const [game, setGame] = useState<{ mode: Mode; pool: Item[]; n: number } | null>(null);
  const [result, setResult] = useState<{ order: Item[]; saved: "idle" | "ok" | "err" | "none"; note?: { title: string; value: (k: number, it: Item) => string }; taste?: Taste | null } | null>(null);

  const pickMode = (m: Mode) => {
    setMode(m);
    const s = sizesForMode(m, items.length);
    // mümkünse aynı büyüklük kalsın; yoksa en büyüğü (kör sıralamada en küçüğü)
    setSize((cur) => (s.includes(cur) ? cur : m === "blind" ? (s[0] ?? 0) : (s[s.length - 1] ?? 0)));
  };

  const start = () => {
    const n = Math.min(size, items.length);
    setResult(null);
    setGame({ mode, pool: shuffle(items).slice(0, n), n });
  };

  const saveBracket = useCallback(
    async (order: Item[]) => {
      setGame(null);
      setResult({ order, saved: "idle", note: { title: "Elendiği tur", value: (k) => placeName(k) } });
      try {
        const res = await api<{ taste: Taste | null }>(`/api/tournaments/${t.id}/results`, { order: order.map((x) => x.id) });
        setResult((r) => (r ? { ...r, saved: "ok", taste: res.taste } : r));
      } catch (e) {
        setResult((r) => (r ? { ...r, saved: "err" } : r));
        toast((e as Error).message);
      }
    },
    [t.id],
  );

  const exit = () => setGame(null);
  const toModes = () => {
    setGame(null);
    setResult(null);
  };

  if (result) {
    return (
      <Result t={t} order={result.order} saved={result.saved} note={result.note} taste={result.taste} mode={game?.mode ?? mode} onAgain={start} onModes={toModes} />
    );
  }

  if (game?.mode === "bracket") return <BracketGame t={t} pool={game.pool} onDone={saveBracket} onExit={exit} />;
  if (game?.mode === "koth")
    return (
      <KothGame
        t={t}
        pool={game.pool}
        onExit={exit}
        onDone={(order, wins) => {
          setGame(null);
          setResult({ order, saved: "none", note: { title: "Galibiyet", value: (_k, it) => String(wins[it.id] ?? 0) } });
        }}
      />
    );
  if (game?.mode === "blind")
    return (
      <BlindGame
        t={t}
        pool={game.pool}
        onExit={exit}
        onDone={(order, at) => {
          setGame(null);
          setResult({ order, saved: "none", note: { title: "Geldiği sıra", value: (_k, it) => `${at[it.id]}.` } });
        }}
      />
    );
  if (game?.mode === "tier") {
    return (
      <div className="play">
        <div className="ph">
          <h1>{t.title}</h1>
          <span className="board">Tier List · {game.pool.length} seçenek</span>
        </div>
        <TierBoard
          templateId={`t-${t.id}-${game.pool.length}`}
          title={t.title}
          items={game.pool.map(({ id, name, color, imageId }) => ({ id, name, color, imageId }))}
          defaultTiers={DEFAULT_TIERS}
          loggedIn={false}
          saveable={false}
        />
        <div className="pctl">
          <button onClick={exit}>Modlara dön</button>
        </div>
        <p className="hint muted">Bu mod genel sıralamaya sayılmaz; listeni PNG olarak indirebilirsin.</p>
      </div>
    );
  }

  return (
    <div className="psetup">
      <aside className="pinfo">
        <div className="pcover">
          {t.coverId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/images/${t.coverId}`} alt="" />
          ) : (
            <div className="pmos">
              {items.slice(0, 4).map((it) => (
                <div key={it.id}>
                  <Face item={it} />
                </div>
              ))}
            </div>
          )}
          <div className="pcover-t">
            <h2>{t.title}</h2>
            <div className="pchips">
              <span className="chip">🏆 {items.length} seçim</span>
              <span className="chip">▶ {t.playCount.toLocaleString("tr-TR")} oynanma</span>
              <span className="chip">{t.category}</span>
            </div>
          </div>
        </div>
        <AuthorBox author={t.author} />
      </aside>

      <div className="pmain">
        <span className="pk">TURNUVA</span>
        <h1>{t.title}</h1>
        {t.description && <p className="muted" style={{ margin: 0 }}>{t.description}</p>}

        <span className="pk">OYUN MODU</span>
        <div className="pmodes" role="radiogroup" aria-label="Oyun modu">
          {MODE_KEYS.map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={m === mode}
              className={m === mode ? "on" : undefined}
              onClick={() => pickMode(m)}
              disabled={sizesForMode(m, items.length).length === 0}
              title={MODES[m].desc}
            >
              <span className="pmi">
                <ModeIcon m={m} />
              </span>
              <b>{MODES[m].name}</b>
            </button>
          ))}
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>{MODES[mode].desc}</p>

        {sizes.length === 0 ? (
          <div className="empty">Bu modda oynamak için yeterli seçenek yok.</div>
        ) : (
          <>
            <span className="pk">{MODES[mode].sizeLabel.toLocaleUpperCase("tr")}</span>
            <div className="rounds">
              {sizes.map((s) => (
                <button key={s} className={s === size ? "on" : undefined} onClick={() => setSize(s)} aria-pressed={s === size}>
                  {sizeText(mode, s, items.length)}
                </button>
              ))}
            </div>
            <span className="muted" style={{ fontSize: 14 }}>
              {items.length > size ? `${items.length} seçenekten ${size} tanesi rastgele seçilir.` : `Tüm ${size} seçenek yer alır.`}{" "}
              {mode === "bracket" && `Toplam ${size - 1} eşleşme.`}
              {mode === "koth" && `Toplam ${size - 1} karşılaşma.`}
              {mode === "blind" && `Her seçeneği gelir gelmez 1-${size} arasında bir yere koyacaksın.`}
              {mode === "tier" && "Bitince PNG olarak indirebilirsin."}
            </span>
            <button className="pri pstart" onClick={start} disabled={!sizes.includes(size)}>
              Başla
            </button>
          </>
        )}
        <Link className="btn" href={`/t/${t.id}`} style={{ justifySelf: "start" }}>
          Sıralamayı gör
        </Link>
      </div>
    </div>
  );
}

/** Oluşturan kişinin kartı: avatar, ad, seviye rozeti, kısa biyografi ve profil bağlantısı */
function AuthorBox({ author }: { author: Info["author"] }) {
  if (!author) {
    return (
      <div className="pauthor">
        <span className="pa-ava pa-sys" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-96.png" alt="" width={44} height={44} />
        </span>
        <span className="pa-txt">
          <span className="muted">Oluşturan</span>
          <b>Seçmece seçkisi</b>
        </span>
      </div>
    );
  }
  const lv = levelInfo(author.xp);
  const inner = (
    <>
      <span className="pa-ava">
        <Avatar name={author.username} avatarId={author.avatarId} size={44} />
      </span>
      <span className="pa-txt">
        <span className="muted">Oluşturan</span>
        <b>{author.username}</b>
        <span className="pa-meta">
          <span className="lvchip" style={{ background: lv.badge.color }}>
            Seviye {lv.level} · {lv.badge.name}
          </span>
        </span>
      </span>
      {author.handle && (
        <span className="pa-go" aria-hidden="true">
          Profil →
        </span>
      )}
    </>
  );
  return author.handle ? (
    <Link className="pauthor" href={`/u/${author.handle}`}>
      {inner}
    </Link>
  ) : (
    <div className="pauthor">{inner}</div>
  );
}

/* ---------------- Turnuva ağacı ---------------- */

type BGame = { round: Item[]; next: Item[]; k: number; out: Item[]; done: number; total: number };

function useKeys(on: (e: KeyboardEvent) => void, active = true) {
  const ref = useRef(on);
  ref.current = on;
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      ref.current(e);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [active]);
}

function Duel({ a, b, pick, k, onPick, badgeA }: { a: Item; b: Item; pick: 0 | 1 | null; k: string | number; onPick: (w: 0 | 1) => void; badgeA?: string }) {
  return (
    <div className="duel">
      {[a, b].map((it, w) => {
        const src = it.imageId ? `/api/images/${it.imageId}` : null;
        const side = w === 0 ? "red" : "blue";
        const bg = it.color ?? `hsl(${hueOf(it.name)} 70% 45%)`;
        return (
          <button
            key={`${k}-${w}`}
            className={`pick ${side}${pick === w ? " win" : pick !== null ? " lose" : ""}`}
            onClick={() => onPick(w as 0 | 1)}
          >
            <span className="sbg" aria-hidden="true" style={src ? { backgroundImage: `url(${src})` } : { background: bg }} />
            <span className="sveil" aria-hidden="true" />
            <span className="card">
              <Face item={it} big />
            </span>
            {w === 0 && badgeA && <span className="pbadge">{badgeA}</span>}
            {it.imageId && it.credit && <span className="pcredit">{creditText(it.credit)}</span>}
            <span className="nm">{it.name}</span>
          </button>
        );
      })}
      <div className="vs" aria-hidden="true"><span>VS</span></div>
    </div>
  );
}

function BracketGame({ t, pool, onDone, onExit }: { t: Info; pool: Item[]; onDone: (order: Item[]) => void; onExit: () => void }) {
  const [g, setG] = useState<BGame>({ round: pool, next: [], k: 0, out: [], done: 0, total: pool.length - 1 });
  const [hist, setHist] = useState<BGame[]>([]);
  const [pick, setPick] = useState<0 | 1 | null>(null);
  const busy = useRef(false);

  const choose = (w: 0 | 1) => {
    if (busy.current) return;
    busy.current = true;
    setPick(w);
    setTimeout(
      () => {
        const a = g.round[g.k];
        const b = g.round[g.k + 1];
        const n: BGame = { ...g, next: [...g.next, w ? b : a], out: [...g.out, w ? a : b], done: g.done + 1, k: g.k + 2 };
        setHist((h) => [...h, g]);
        setPick(null);
        busy.current = false;
        if (n.k >= n.round.length) {
          if (n.next.length === 1) return onDone([n.next[0], ...[...n.out].reverse()]);
          n.round = n.next;
          n.next = [];
          n.k = 0;
        }
        setG(n);
      },
      reducedMotion() ? 60 : 380,
    );
  };
  const undo = () => {
    if (busy.current || !hist.length) return;
    setG(hist[hist.length - 1]);
    setHist((h) => h.slice(0, -1));
  };
  useKeys((e) => {
    if (e.key === "ArrowLeft") choose(0);
    if (e.key === "ArrowRight") choose(1);
    if ((e.ctrlKey || e.metaKey) && e.key === "z") undo();
  });

  const n = g.round.length;
  return (
    <div className="play">
      <div className="ph">
        <h1>{t.title}</h1>
        <span className="board">
          {roundName(n)} <b>{g.k / 2 + 1}/{n / 2}</b>
        </span>
      </div>
      <div className="prog" aria-hidden="true">
        <i style={{ width: `${(g.done / g.total) * 100}%` }} />
      </div>
      <Duel a={g.round[g.k]} b={g.round[g.k + 1]} pick={pick} k={g.done} onPick={choose} />
    </div>
  );
}

/* ---------------- O mu, Bu mu? (kazanan kalır) ---------------- */

type KGame = { champ: Item; queue: Item[]; out: Item[]; wins: Record<string, number>; done: number };

function KothGame({ t, pool, onDone, onExit }: { t: Info; pool: Item[]; onDone: (order: Item[], wins: Record<string, number>) => void; onExit: () => void }) {
  const total = pool.length - 1;
  const [g, setG] = useState<KGame>({ champ: pool[0], queue: pool.slice(1), out: [], wins: {}, done: 0 });
  const [hist, setHist] = useState<KGame[]>([]);
  const [pick, setPick] = useState<0 | 1 | null>(null);
  const busy = useRef(false);

  const choose = (w: 0 | 1) => {
    if (busy.current) return;
    busy.current = true;
    setPick(w);
    setTimeout(
      () => {
        const ch = g.queue[0];
        const win = w ? ch : g.champ;
        const lose = w ? g.champ : ch;
        const n: KGame = {
          champ: win,
          queue: g.queue.slice(1),
          out: [...g.out, lose],
          wins: { ...g.wins, [win.id]: (g.wins[win.id] ?? 0) + 1 },
          done: g.done + 1,
        };
        setHist((h) => [...h, g]);
        setPick(null);
        busy.current = false;
        if (!n.queue.length) {
          // kral ilk; sonra en son elenenden ilk elenene doğru
          return onDone([n.champ, ...[...n.out].reverse()], n.wins);
        }
        setG(n);
      },
      reducedMotion() ? 60 : 380,
    );
  };
  const undo = () => {
    if (busy.current || !hist.length) return;
    setG(hist[hist.length - 1]);
    setHist((h) => h.slice(0, -1));
  };
  useKeys((e) => {
    if (e.key === "ArrowLeft") choose(0);
    if (e.key === "ArrowRight") choose(1);
    if ((e.ctrlKey || e.metaKey) && e.key === "z") undo();
  });

  const streak = g.wins[g.champ.id] ?? 0;
  return (
    <div className="play">
      <div className="ph">
        <h1>{t.title}</h1>
        <span className="board">
          O mu, Bu mu? <b>{g.done + 1}/{total}</b>
        </span>
      </div>
      <div className="prog" aria-hidden="true">
        <i style={{ width: `${(g.done / total) * 100}%` }} />
      </div>
      <Duel a={g.champ} b={g.queue[0]} pick={pick} k={g.done} onPick={choose} badgeA={streak ? `👑 ${streak} galibiyet` : "👑 Kral"} />
      <div className="pctl">
        <button onClick={undo} disabled={!hist.length}>
          Geri al
        </button>
        <button onClick={onExit}>Oyundan çık</button>
      </div>
      <p className="hint muted">Soldaki kral: seçtiğin kalır, kalan {g.queue.length} rakiple tek tek karşılaşır. Klavye: ← / →</p>
    </div>
  );
}

/* ---------------- Kör sıralama ---------------- */

type LGame = { slots: (Item | null)[]; i: number };

function BlindGame({ t, pool, onDone, onExit }: { t: Info; pool: Item[]; onDone: (order: Item[], at: Record<string, number>) => void; onExit: () => void }) {
  const [g, setG] = useState<LGame>({ slots: pool.map(() => null), i: 0 });
  const [hist, setHist] = useState<LGame[]>([]);
  const [flash, setFlash] = useState<number | null>(null);
  const busy = useRef(false);
  const cur = pool[g.i];

  const place = (slot: number) => {
    if (busy.current || g.slots[slot] || !cur) return;
    busy.current = true;
    const slots = [...g.slots];
    slots[slot] = cur;
    setHist((h) => [...h, g]);
    setFlash(slot);
    setG({ slots, i: g.i + 1 });
    setTimeout(
      () => {
        busy.current = false;
        setFlash(null);
        if (g.i + 1 >= pool.length) {
          const at = Object.fromEntries(pool.map((it, k) => [it.id, k + 1]));
          onDone(slots as Item[], at);
        }
      },
      reducedMotion() ? 60 : 450,
    );
  };
  const undo = () => {
    if (busy.current || !hist.length) return;
    setG(hist[hist.length - 1]);
    setHist((h) => h.slice(0, -1));
  };
  useKeys((e) => {
    const d = Number(e.key);
    if (e.key >= "1" && e.key <= "9" && d <= pool.length) place(d - 1);
    if (e.key === "0" && pool.length >= 10) place(9);
    if ((e.ctrlKey || e.metaKey) && e.key === "z") undo();
  });

  return (
    <div className="play">
      <div className="ph">
        <h1>{t.title}</h1>
        <span className="board">
          Kör Sıralama <b>{Math.min(g.i + 1, pool.length)}/{pool.length}</b>
        </span>
      </div>
      <div className="prog" aria-hidden="true">
        <i style={{ width: `${(g.i / pool.length) * 100}%` }} />
      </div>
      <div className="blind">
        <div className="bcur">
          {cur ? (
            <>
              <div className="bimg">
                <Face item={cur} big />
                {cur.imageId && cur.credit && <span className="pcredit">{creditText(cur.credit)}</span>}
              </div>
              <b className="bnm">{cur.name}</b>
              <span className="muted">Bunu kaçıncı sıraya koyarsın? Sonra gelecekleri göremezsin.</span>
            </>
          ) : (
            <b className="bnm">Sıralama tamam!</b>
          )}
        </div>
        <ol className="bslots">
          {g.slots.map((it, k) => (
            <li key={k}>
              <button className={`${it ? "full" : ""}${flash === k ? " flash" : ""}`} onClick={() => place(k)} disabled={!!it || !cur}>
                <span className="bn">{k + 1}</span>
                {it ? (
                  <>
                    <span className="th">
                      <Face item={it} />
                    </span>
                    <span className="bt">{it.name}</span>
                  </>
                ) : (
                  <span className="bt muted">Buraya koy</span>
                )}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="pctl">
        <button onClick={undo} disabled={!hist.length}>
          Geri al
        </button>
        <button onClick={onExit}>Oyundan çık</button>
      </div>
      <p className="hint muted">Boş bir sıraya tıkla ya da klavyede numarasına bas{pool.length >= 10 ? " (10. sıra için 0)" : ""}.</p>
    </div>
  );
}

/* ---------------- Sonuç ---------------- */

function Result({
  t,
  order,
  saved,
  onAgain,
  onModes,
  mode,
  note,
  taste,
}: {
  t: Info;
  order: Item[];
  saved: "idle" | "ok" | "err" | "none";
  onAgain: () => void;
  onModes: () => void;
  mode: Mode;
  taste?: Taste | null;
  /** tablo üçüncü sütunu: başlık ve her sıra için değer */
  note?: { title: string; value: (k: number, it: Item) => string };
}) {
  const champ = order[0];
  const karne = taste ? tasteTitle(taste) : null;
  const [conf, setConf] = useState<{ l: number; c: string; d: number; r: number }[]>([]);
  useEffect(() => {
    if (reducedMotion()) return;
    const cols = ["#2b50ff", "#ff4d5e", "#10131f", "#fff", "#20c997"];
    setConf(Array.from({ length: 60 }, () => ({ l: Math.random() * 100, c: cols[Math.floor(Math.random() * 5)], d: Math.random() * 0.8, r: Math.random() * 180 })));
  }, []);
  const copy = async () => {
    const txt = `${t.title} (${MODES[mode].name}) — ${MODES[mode].winner.toLocaleLowerCase("tr")}: ${champ.name}\n` + order.slice(0, 8).map((x, k) => `${k + 1}. ${x.name}`).join("\n") + (karne ? `\nZevk karnem: ${karne.emoji} ${karne.name}` : "");
    try {
      await navigator.clipboard.writeText(txt);
      toast("Sonuç panoya kopyalandı");
    } catch {
      toast("Kopyalanamadı");
    }
  };
  return (
    <div className="res">
      <div className="champ">
        <div className="conf" aria-hidden="true">
          {conf.map((c, k) => (
            <i key={k} style={{ left: `${c.l}%`, background: c.c, animationDelay: `${c.d}s`, transform: `rotate(${c.r}deg)` }} />
          ))}
        </div>
        <div className="img">
          <Face item={champ} big />
        </div>
        <div>
          <span className="k">{MODES[mode].winner}</span>
          <h2>{champ.name}</h2>
          <span>
            {t.title} · {MODES[mode].name} modunda senin seçimin.{" "}
            {saved === "ok"
              ? "Sonucun genel sıralamaya eklendi."
              : saved === "err"
                ? "Sonuç kaydedilemedi."
                : saved === "none"
                  ? "Genel sıralamaya yalnızca Turnuva Ağacı modu sayılır."
                  : "Kaydediliyor…"}
          </span>
          {karne && (
            <div className="taste">
              <span aria-hidden="true">{karne.emoji}</span>
              <div>
                <small>ZEVK KARNEN</small>
                <b>{karne.name}</b>
                <span>{karne.text}</span>
              </div>
            </div>
          )}
          <div className="acts">
            <button className="pri" onClick={onAgain}>
              Tekrar oyna
            </button>
            <Link className="btn" href={`/t/${t.id}`}>
              Genel sıralama
            </Link>
            <button onClick={copy}>Sonucu kopyala</button>
            <button onClick={onModes}>Mod değiştir</button>
          </div>
        </div>
      </div>
      <h2 style={{ fontSize: 24 }}>Bu oyundaki sıralaman</h2>
      <div className="scroll">
        <table className="stack">
          <thead>
            <tr>
              <th className="n">#</th>
              <th>Seçenek</th>
              {note && <th>{note.title}</th>}
            </tr>
          </thead>
          <tbody>
            {order.map((it, k) => (
              <tr key={it.id}>
                <td className="n" data-l="#">{k + 1}</td>
                <td data-l="Seçenek">
                  <span className="nmc">
                    <span className="th">
                      <Face item={it} />
                    </span>
                    {it.name}
                  </span>
                </td>
                {note && <td data-l={note.title}>{note.value(k, it)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
