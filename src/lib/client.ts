// Tarayıcı tarafı yardımcıları
import { MAX_ANIMATED_BYTES, animatedMime } from "./animated";

export async function api<T>(url: string, data?: unknown, method?: string): Promise<T> {
  const m = method ?? (data === undefined ? "GET" : "POST");
  const res = await fetch(url, {
    method: m,
    headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "İstek başarısız");
  return json as T;
}

export const toast = (msg: string) => window.dispatchEvent(new CustomEvent("toast", { detail: msg }));

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Seçenek resmini hazırlar: hareketli GIF/WebP/APNG olduğu gibi kalır (canvas tek kareye indirir),
 *  diğerleri küçültülür. Hareketli dosya sınırı aşarsa "too-big" döner. */
export async function prepareImage(file: File): Promise<string | "too-big" | null> {
  const mime = animatedMime(new Uint8Array(await file.arrayBuffer()));
  if (!mime) return shrinkImage(file);
  if (file.size > MAX_ANIMATED_BYTES) return "too-big";
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onerror = () => resolve(null);
    r.onload = () => resolve(r.result as string);
    r.readAsDataURL(new Blob([file], { type: mime }));
  });
}

/** Resmi tarayıcıda küçültür ve JPEG data URL döner (sunucuya daha az veri gider).
 *  aspect: verilirse ortadan bu en/boy oranında kırpar (1 = kare profil fotoğrafı, 16/10 = kapak). */
export function shrinkImage(file: File, max = 480, aspect?: number): Promise<string | null> {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onerror = () => resolve(null);
    r.onload = () => {
      const im = new Image();
      im.onerror = () => resolve(null);
      im.onload = () => {
        const cv = document.createElement("canvas");
        const ctx = cv.getContext("2d");
        if (!ctx) return resolve(null);
        if (aspect) {
          // kaynakta bu orana uyan en büyük ortalanmış dikdörtgen
          let sw = im.width;
          let sh = sw / aspect;
          if (sh > im.height) {
            sh = im.height;
            sw = sh * aspect;
          }
          const s = Math.min(1, max / Math.max(sw, sh));
          cv.width = Math.round(sw * s);
          cv.height = Math.round(sh * s);
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 0, 0, cv.width, cv.height);
        } else {
          const s = Math.min(1, max / Math.max(im.width, im.height));
          cv.width = Math.round(im.width * s);
          cv.height = Math.round(im.height * s);
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.drawImage(im, 0, 0, cv.width, cv.height);
        }
        resolve(cv.toDataURL("image/jpeg", 0.8));
      };
      im.src = r.result as string;
    };
    r.readAsDataURL(file);
  });
}
