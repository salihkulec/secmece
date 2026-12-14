import type { Credit } from "@/lib/credit";

/** Vikipedi'den otomatik eklenen resimlerin atıfları (lisans gereği) */
export function PhotoCredits({ items }: { items: { name: string; credit: Credit | null }[] }) {
  const list = items.filter((i): i is { name: string; credit: Credit } => !!i.credit);
  if (!list.length) return null;
  return (
    <details className="credits">
      <summary>Fotoğraf kaynakları ({list.length})</summary>
      <ul>
        {list.map((i) => (
          <li key={i.name}>
            <b>{i.name}:</b>{" "}
            <a href={i.credit.source} target="_blank" rel="noopener noreferrer nofollow">
              {i.credit.author}
            </a>
            {i.credit.license && (
              <>
                {" · "}
                {i.credit.licenseUrl ? (
                  <a href={i.credit.licenseUrl} target="_blank" rel="noopener noreferrer nofollow">
                    {i.credit.license}
                  </a>
                ) : (
                  i.credit.license
                )}
              </>
            )}
            {" · Wikimedia Commons / Vikipedi"}
          </li>
        ))}
      </ul>
    </details>
  );
}
