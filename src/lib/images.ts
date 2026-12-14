import { ApiError } from "./api";

export const MAX_IMAGE_BYTES = 400 * 1024;
const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

/** Tarayıcıdan gelen data URL'i doğrular ve veritabanına yazılacak hâle getirir. */
export function decodeImage(dataUrl: string, label: string) {
  const m = DATA_URL.exec(dataUrl);
  if (!m) throw new ApiError(400, `${label}: resim biçimi desteklenmiyor (JPEG, PNG veya WebP olmalı)`);
  const data = Buffer.from(m[2], "base64");
  if (data.length > MAX_IMAGE_BYTES) throw new ApiError(400, `${label}: resim çok büyük`);
  return { mime: m[1], data };
}
