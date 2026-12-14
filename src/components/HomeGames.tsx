import Link from "next/link";

// Ana sayfadaki 4 oyun kartı: her birinin arkasında kendi küçük animasyonlu sahnesi var (yalnızca CSS, JavaScript yok)

const WORD = [
  ["K", "ok"],
  ["E", "near"],
  ["L", "no"],
  ["İ", "ok"],
  ["M", "near"],
] as const;

function WordScene() {
  return (
    <div className="hgs hgs-word" aria-hidden="true">
      {[0, 1].map((r) => (
        <div key={r} className="w-row">
          {WORD.map(([ch, m], c) => (
            <span key={c} className={`w-t ${r === 1 ? "ok" : m}`} style={{ animationDelay: `${r * 0.9 + c * 0.15}s` }}>
              {r === 1 ? "KELİM"[c] : ch}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function PartyScene() {
  const bits = [
    [12, "#ffd23f", 0, 0],
    [28, "#2b50ff", 0.6, 1],
    [44, "#1f9d55", 1.2, 0],
    [60, "#e5484d", 0.3, 1],
    [76, "#8e4ec6", 0.9, 0],
    [88, "#ffd23f", 1.5, 1],
  ] as const;
  return (
    <div className="hgs hgs-party" aria-hidden="true">
      {bits.map(([left, color, delay, round], k) => (
        <i key={k} className={round ? "c-dot" : "c-bar"} style={{ left: `${left}%`, background: color, animationDelay: `${delay}s` }} />
      ))}
      <svg viewBox="0 0 120 90" className="p-crowd">
        {[
          [22, "#ffd23f", 0],
          [60, "#ffffff", 0.25],
          [98, "#a9c3ff", 0.5],
        ].map(([x, fill, d], k) => (
          <g key={k} className="p-head" style={{ animationDelay: `${d}s` }}>
            <circle cx={x as number} cy="52" r="15" fill={fill as string} stroke="#10131f" strokeWidth="3" />
            <circle cx={(x as number) - 5} cy="50" r="2.2" fill="#10131f" />
            <circle cx={(x as number) + 5} cy="50" r="2.2" fill="#10131f" />
            <path d={`M${(x as number) - 5} 57q5 5 10 0`} fill="none" stroke="#10131f" strokeWidth="2.4" strokeLinecap="round" />
            <path d={`M${(x as number) - 16} 90q16-24 32 0`} fill={fill as string} stroke="#10131f" strokeWidth="3" />
          </g>
        ))}
      </svg>
    </div>
  );
}

function HLScene() {
  return (
    <div className="hgs hgs-hl" aria-hidden="true">
      <svg viewBox="0 0 120 90">
        <line x1="6" y1="84" x2="114" y2="84" stroke="#10131f" strokeWidth="3" strokeLinecap="round" />
        <rect className="hl-bar a" x="22" y="14" width="28" height="70" rx="6" fill="#ffffff" stroke="#10131f" strokeWidth="3" />
        <rect className="hl-bar b" x="70" y="14" width="28" height="70" rx="6" fill="#2b50ff" stroke="#10131f" strokeWidth="3" />
        <g className="hl-arrow">
          <circle cx="60" cy="22" r="11" fill="#10131f" />
          <path d="M60 15v14M54 21l6-6 6 6" fill="none" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}

function NumberScene() {
  const strip = "0123456789".split("");
  return (
    <div className="hgs hgs-num" aria-hidden="true">
      <div className="n-box">
        {[3, 7, 1, 5].map((d, k) => (
          <span key={k} className="n-win">
            <span className="n-strip" style={{ animationDuration: `${2.4 + k * 0.7}s`, animationDelay: `${-d * 0.3}s` }}>
              {[...strip, "0"].map((x, i) => (
                <b key={i}>{x}</b>
              ))}
            </span>
          </span>
        ))}
      </div>
      <svg viewBox="0 0 60 60" className="n-target">
        <circle cx="30" cy="30" r="26" fill="#fff" stroke="#10131f" strokeWidth="3" />
        <circle cx="30" cy="30" r="17" fill="#e5484d" stroke="#10131f" strokeWidth="3" />
        <circle cx="30" cy="30" r="8" fill="#fff" stroke="#10131f" strokeWidth="3" />
        <g className="n-dart">
          <path d="M30 30 52 8" stroke="#10131f" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M48 6l6-2-2 6z" fill="#ffd23f" stroke="#10131f" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
}

export function HomeGames({ day }: { day: number }) {
  const cards = [
    { href: "/kelime", cls: "hg-word", title: `Günün kelimesi #${day}`, sub: "5 harfli kelimeyi 6 denemede bul", scene: <WordScene /> },
    { href: "/parti", cls: "hg-party", title: "Parti kur", sub: "Arkadaşlarınla kodla aynı testi oyna", scene: <PartyScene /> },
    { href: "/yuksek-alcak", cls: "hg-hl", title: "Yüksek mi Alçak mı", sub: "Hangisi daha fazla? Seriyi uzat", scene: <HLScene /> },
    { href: "/sayi-tahmin", cls: "hg-num", title: "Sayı Tahmini", sub: "Yaklaştıkça puan topla", scene: <NumberScene /> },
  ];
  return (
    <div className="hgames">
      {cards.map((c) => (
        <Link key={c.href} href={c.href} className={`hg ${c.cls}`}>
          {c.scene}
          <span className="hg-txt">
            <b>{c.title}</b>
            <small>{c.sub}</small>
          </span>
          <span className="hg-go" aria-hidden="true">
            Oyna →
          </span>
        </Link>
      ))}
    </div>
  );
}
