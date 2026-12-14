import { hueOf } from "@/lib/bracket";

export type FaceItem = { id?: string; name: string; color?: string | null; imageId?: string | null; preview?: string };

/** Seçeneğin görseli: yüklenmiş resim, renk ya da isimden türetilmiş renkli tipografik kart. */
export function Face({ item, big = false }: { item: FaceItem; big?: boolean }) {
  const src = item.preview ?? (item.imageId ? `/api/images/${item.imageId}` : null);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="face" src={src} alt="" loading="lazy" draggable={false} />;
  }
  const h = hueOf(item.name);
  const a = item.color ?? `hsl(${h} 78% 52%)`;
  const b = item.color ?? `hsl(${(h + 40) % 360} 85% 42%)`;
  return (
    <div
      className="face txt"
      style={{
        background: `radial-gradient(circle at 25% 20%, rgba(255,255,255,.35), transparent 45%), repeating-linear-gradient(135deg, rgba(255,255,255,.08) 0 10px, transparent 10px 22px), linear-gradient(135deg, ${a}, ${b})`,
      }}
    >
      {!(item.color && big) && <span className={big ? "big" : undefined}>{item.name}</span>}
    </div>
  );
}
