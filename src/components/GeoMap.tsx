"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { shuffle } from "@/lib/client";
import { COUNTRIES, type Country } from "@/lib/geo";

const ROUNDS = 10;
const W = 960;
const H = 480;
// Dünya haritası verisi (tarayıcıda yüklenir)
const TOPO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

type Feat = { id: number; name?: string; d: string };
type Round = { target: Country; byCapital: boolean };

export function GeoMap() {
  const [feats, setFeats] = useState<Feat[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [rounds, setRounds] = useState<Round[] | null>(null);
  const [i, setI] = useState(0);
  const [clicked, setClicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const started = useRef(false);

  // haritayı bir kez yükle
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const res = await fetch(TOPO_URL);
        if (!res.ok) throw new Error("Harita verisi indirilemedi");
        const topo = await res.json();
        const geo = feature(topo, topo.objects.countries);
        const projection = geoNaturalEarth1().fitSize([W, H], geo);
        const path = geoPath(projection);
        const list: Feat[] = geo.features.map((f: { id: string; properties?: { name?: string } }) => ({
          id: Number(f.id),
          name: f.properties?.name,
          d: path(f) ?? "",
        }));
        setFeats(list.filter((f) => f.d));
      } catch (e) {
        setErr((e as Error).message);
      }
    })();
  }, []);

  // haritada bulunan ülkelerle soru havuzu
  const playable = useMemo(() => {
    if (!feats) return [];
    const ids = new Set(feats.map((f) => f.id));
    return COUNTRIES.filter((c) => ids.has(c.code));
  }, [feats]);

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem("secmece-geomap")) || 0);
    } catch {}
  }, []);

  const start = () => {
    const picks = shuffle(playable).slice(0, ROUNDS);
    setRounds(picks.map((target) => ({ target, byCapital: false })));
    setI(0);
    setClicked(null);
    setScore(0);
  };

  const round = rounds?.[i];
  const done = !!rounds && i >= rounds.length;

  useEffect(() => {
    if (!done) return;
    if (score > best) {
      setBest(score);
      try {
        localStorage.setItem("secmece-geomap", String(score));
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const onClick = (id: number) => {
    if (!round || clicked !== null) return;
    setClicked(id);
    if (id === round.target.code) setScore((s) => s + 1);
  };
  const next = () => {
    setClicked(null);
    setI((x) => x + 1);
  };

  if (err) {
    return (
      <div className="empty">
        Harita yüklenemedi: {err}. İnternet bağlantını kontrol edip sayfayı yenile. (Harita verisi jsdelivr CDN&apos;den gelir.)
      </div>
    );
  }
  if (!feats) return <p className="muted">Harita yükleniyor…</p>;
  if (playable.length < ROUNDS) return <div className="empty">Harita verisiyle yeterli ülke eşleşmedi.</div>;

  const Map = ({ interactive }: { interactive: boolean }) => (
    <svg viewBox={`0 0 ${W} ${H}`} className="gm-svg" role="img" aria-label="Dünya haritası">
      {feats.map((f) => {
        let cls = "gm-c";
        if (clicked !== null && round) {
          if (f.id === round.target.code) cls += " correct";
          else if (f.id === clicked) cls += " wrong";
        }
        return <path key={f.id} d={f.d} className={cls} onClick={interactive ? () => onClick(f.id) : undefined} />;
      })}
    </svg>
  );

  if (!rounds) {
    return (
      <div className="gm-setup">
        <p className="muted" style={{ margin: 0, textAlign: "center" }}>
          {ROUNDS} soru. Haritada istenen ülkeyi bul ve üzerine tıkla. Küçük ülkelerde yakınlaşmak için tarayıcıdan büyütebilirsin.
        </p>
        <div className="gm-wrap gm-faded">
          <Map interactive={false} />
        </div>
        <span className="muted">En iyi skorun: {best} / {ROUNDS} · haritada {playable.length} ülke var</span>
        <button className="pri big" onClick={start}>
          Başla
        </button>
      </div>
    );
  }

  if (done) {
    const msg = score >= 9 ? "Harita dehası! 🌟" : score >= 6 ? "İyi iş! 🗺️" : "Biraz daha pratik 🧭";
    return (
      <div className="gm-end">
        <div className="gq-total">
          <span>Skorun</span>
          <b>
            {score} <small>/ {rounds.length}</small>
          </b>
          <span>{score >= best && score > 0 ? "Yeni rekor! 🎉" : `En iyi: ${best}`}</span>
        </div>
        <p className="muted">{msg}</p>
        <button className="pri" onClick={start} autoFocus>
          Tekrar oyna
        </button>
      </div>
    );
  }

  return (
    <div className="gm">
      <div className="score">
        <span>
          Soru {i + 1}/{rounds.length}
        </span>
        <span>Doğru {score}</span>
      </div>
      <div className="gm-ask">
        {round!.byCapital ? (
          <>
            Başkenti <b>{round!.target.capital}</b> olan ülkeyi tıkla
          </>
        ) : (
          <>
            <b>{round!.target.name}</b> ülkesini haritada bul
          </>
        )}
      </div>
      <div className="gm-wrap">
        <Map interactive={clicked === null} />
      </div>
      {clicked !== null && (
        <div className="gm-next">
          <b className={clicked === round!.target.code ? "ok" : "no"}>
            {clicked === round!.target.code ? "Doğru! 🎯" : `Yanlış · Doğrusu: ${round!.target.name} (yeşil)`}
          </b>
          <button className="pri" onClick={next} autoFocus>
            {i + 1 >= rounds.length ? "Sonucu gör" : "Sonraki"}
          </button>
        </div>
      )}
    </div>
  );
}
