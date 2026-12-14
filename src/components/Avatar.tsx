import { hueOf } from "@/lib/bracket";

/** Kullanıcı avatarı: yüklenmiş fotoğraf ya da adın baş harfi. */
export function Avatar({ name, avatarId, size = 36, src }: { name: string; avatarId?: string | null; size?: number; src?: string }) {
  const url = src ?? (avatarId ? `/api/images/${avatarId}` : null);
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) };
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="av" src={url} alt="" style={style} />;
  }
  return (
    <span className="av" aria-hidden="true" style={{ ...style, background: `hsl(${hueOf(name)} 75% 50%)` }}>
      {name.slice(0, 1).toLocaleUpperCase("tr")}
    </span>
  );
}
