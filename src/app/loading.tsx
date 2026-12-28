/** Sayfa hazırlanırken: iki kart sırayla öne çıkar */
export default function Loading() {
  return (
    <div className="vsload" role="status">
      <div className="vsl-stage" aria-hidden="true">
        <i className="vsl-card red">?</i>
        <span className="vsl-vs">VS</span>
        <i className="vsl-card blue">?</i>
      </div>
      <b>Rakipler sahaya çıkıyor…</b>
    </div>
  );
}
