import { MAX_ANIMATED_BYTES, animatedMime } from "./animated";
import { ApiError } from "./api";

export const MAX_IMAGE_BYTES = 400 * 1024;
const PREFIX = /^data:(image\/(?:jpeg|png|webp|gif));base64,/;

/** Tarayıcıdan gelen data URL'i doğrular ve veritabanına yazılacak hâle getirir.
 *  Admin yüklemeleri hemen yayınlanır; diğer üyelerinki admin onayına düşer. */
export function decodeImage(dataUrl: string, label: string, user: { id: string; isAdmin: boolean }) {
  // yalnızca başına bakılır: tüm metinde regex büyük dosyalarda taşabilir
  const m = PREFIX.exec(dataUrl.slice(0, 40));
  if (!m) throw new ApiError(400, `${label}: resim biçimi desteklenmiyor (JPEG, PNG, WebP veya GIF olmalı)`);
  const data = Buffer.from(dataUrl.slice(m[0].length), "base64");
  if (!data.length) throw new ApiError(400, `${label}: resim boş`);
  const limit = animatedMime(data) ? MAX_ANIMATED_BYTES : MAX_IMAGE_BYTES;
  if (data.length > limit) throw new ApiError(400, `${label}: resim çok büyük`);
  return { mime: m[1], data, uploaderId: user.id, status: user.isAdmin ? "approved" : "pending" };
}
