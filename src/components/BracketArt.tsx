// Ana sayfadaki eleme tablosu çizimi
export function BracketArt() {
  const parts: React.ReactNode[] = [];
  let prev = [30, 80, 130, 180, 230, 280, 330, 380];
  const counts = [8, 4, 2];
  counts.forEach((n, l) => {
    const cur: number[] = [];
    for (let k = 0; k < n; k++) {
      const y = prev[k];
      parts.push(
        <rect key={`r${l}-${k}`} x={10 + l * 100} y={y - 14} width="78" height="28" rx="7" fill={l === 2 ? "#ffd23f" : "#fff"} stroke="#10131f" strokeWidth="2.5" />,
      );
      if (k % 2 === 1) {
        const y0 = prev[k - 1];
        const ym = (y0 + y) / 2;
        parts.push(<path key={`p${l}-${k}`} d={`M${88 + l * 100} ${y0}h12V${y}h-12M${100 + l * 100} ${ym}h10`} stroke="#fff" strokeWidth="3" fill="none" />);
        cur.push(ym);
      }
    }
    prev = cur;
  });
  const fy = prev[0];
  return (
    <svg viewBox="0 0 400 410" aria-hidden="true">
      {parts}
      <path d={`M300 ${fy}h14`} stroke="#fff" strokeWidth="3" />
      <g transform={`translate(318 ${fy - 40})`}>
        <path d="M10 0h50v22a25 25 0 0 1-50 0z" fill="#ffd23f" stroke="#10131f" strokeWidth="3" />
        <path d="M10 6H0v8a14 14 0 0 0 12 14M60 6h10v8a14 14 0 0 1-12 14" fill="none" stroke="#10131f" strokeWidth="3" />
        <path d="M30 47h10v12H30zM20 59h30v10H20z" fill="#ffd23f" stroke="#10131f" strokeWidth="3" />
      </g>
    </svg>
  );
}
