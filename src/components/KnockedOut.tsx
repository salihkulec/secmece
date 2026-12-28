/** Hata ve 404 ekranlarının ortak çizimi: devrilen kart */
export function KnockedOut({ code, winner, title, children }: { code: string; winner: string; title: string; children: React.ReactNode }) {
  return (
    <section className="wrap ko">
      <div className="ko-stage" aria-hidden="true">
        <i className="vsl-card red down">{code}</i>
        <span className="vsl-vs">VS</span>
        <i className="vsl-card blue up">{winner}</i>
      </div>
      <h1>{title}</h1>
      {children}
    </section>
  );
}
