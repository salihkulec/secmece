// Testler sayfasındaki soru kartı çizimi
const INK = "#10131f";
const YEL = "#ffd23f";

export function QuizArt() {
  const answers = [142, 194, 246, 298];
  const bars = [120, 130, 140, 96];
  return (
    <svg viewBox="0 0 400 410" aria-hidden="true">
      {/* soru kartı */}
      <rect x="46" y="26" width="270" height="334" rx="18" fill={INK} />
      <rect x="40" y="20" width="270" height="334" rx="18" fill="#fff" stroke={INK} strokeWidth="3" />
      <rect x="62" y="40" width="226" height="12" rx="6" fill="#e6e9ff" stroke={INK} strokeWidth="2" />
      <rect x="62" y="40" width="136" height="12" rx="6" fill={YEL} stroke={INK} strokeWidth="2" />
      <circle cx="88" cy="98" r="24" fill={YEL} stroke={INK} strokeWidth="3" />
      <path d="M80 92a8 8 0 1 1 12 7c-3 2-4 3-4 7" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="88" cy="114" r="3" fill={INK} />
      <rect x="124" y="84" width="162" height="12" rx="6" fill={INK} />
      <rect x="124" y="104" width="110" height="12" rx="6" fill={INK} />
      {answers.map((y, i) => {
        const on = i === 1;
        return (
          <g key={y}>
            <rect x="62" y={y} width="226" height="40" rx="11" fill={on ? YEL : "#fff"} stroke={INK} strokeWidth="2.5" />
            <circle cx="84" cy={y + 20} r="10" fill={on ? INK : "#fff"} stroke={INK} strokeWidth="2.5" />
            <rect x="104" y={y + 15} width={bars[i]} height="10" rx="5" fill={on ? INK : "#c9cee3"} />
          </g>
        );
      })}
      <path d="M260 214l6 6 11-12" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* sonuç rozeti */}
      <path d="M318 214c8 2 6 20 6 52" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="6 6" />
      <circle cx="336" cy="318" r="52" fill={INK} />
      <circle cx="330" cy="312" r="52" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx="330" cy="312" r="36" fill="none" stroke="#e6e9ff" strokeWidth="14" />
      <circle cx="330" cy="312" r="36" fill="none" stroke={YEL} strokeWidth="14" strokeDasharray="86 300" transform="rotate(-90 330 312)" />
      <circle cx="330" cy="312" r="43" fill="none" stroke={INK} strokeWidth="2" />
      <circle cx="330" cy="312" r="29" fill="none" stroke={INK} strokeWidth="2" />
      <text x="330" y="319" textAnchor="middle" fontSize="19" fontWeight="900" fill={INK} style={{ fontFamily: "var(--font-display), sans-serif" }}>
        %38
      </text>
      {/* parıltılar */}
      <g fill={YEL} stroke={INK} strokeWidth="2">
        <path d="M350 60l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" />
        <path d="M362 150l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
      </g>
    </svg>
  );
}
