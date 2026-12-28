import { z } from "zod";
import { MAX_ANIMATED_BYTES } from "./animated";
import { CATEGORIES, MIN_ITEMS } from "./bracket";

const httpsUrl = z.string().url().max(500).refine((u) => u.startsWith("https://"), "Bağlantı https olmalı");

// Kaynak bağlantısı yalnızca Vikipedi ya da Commons olabilir (sahte bağlantı eklenmesin diye)
export const creditSchema = z.object({
  author: z.string().trim().min(1).max(150),
  license: z.string().trim().max(80).default(""),
  licenseUrl: httpsUrl.optional(),
  source: httpsUrl.refine((u) => /^https:\/\/([a-z-]+\.)?(wikipedia|wikimedia)\.org\//.test(u), "Kaynak Vikipedi ya da Commons olmalı"),
});


// Turnuva oluşturma ve düzenleme isteği
export const tournamentSchema = z.object({
  title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı").max(70),
  description: z.string().trim().max(200).default(""),
  category: z.enum(CATEGORIES as [string, ...string[]], { message: "Geçersiz kategori" }),
  // kapak resmi: data URL = yeni kapak, null = kapağı kaldır, yok = olduğu gibi bırak
  cover: z.string().max(700_000).nullable().optional(),
  items: z
    .array(
      z.object({
        id: z.string().optional(), // düzenlemede var olan seçenek
        name: z.string().trim().min(1, "Her seçeneğin bir adı olmalı").max(40),
        // yeni resim (data URL), null = resmi kaldır, yok = olduğu gibi bırak
        // hareketli resimler büyük olabilir; hareketsizlerin 400 KB sınırını decodeImage denetler
        image: z.string().max(Math.ceil(MAX_ANIMATED_BYTES / 3) * 4 + 100, "Resim çok büyük").nullable().optional(),
        // otomatik bulunan resmin atıfı (yalnızca yeni resimle birlikte gönderilir)
        credit: creditSchema.optional(),
      }),
    )
    .min(MIN_ITEMS, `En az ${MIN_ITEMS} seçenek gerekli`),
});

// Tier list şablonu: turnuvayla aynı alanlar + varsayılan satırlar
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Renk #rrggbb biçiminde olmalı");
const tierRow = z.object({ label: z.string().trim().min(1, "Satır adı boş olamaz").max(40), color: hex });

export const tierTemplateSchema = tournamentSchema.extend({
  title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı").max(90),
  description: z.string().trim().max(300).default(""),
  tiers: z.array(tierRow).min(1, "En az 1 satır gerekli").max(12, "En fazla 12 satır olabilir"),
  // turnuvadaki en az 4 sınırı yerine en az 2 (yeni dizi; eski kontroller taşınmaz)
  items: z.array(tournamentSchema.shape.items.element).min(2, "En az 2 resim ya da seçenek gerekli"),
});

// Kullanıcının kaydettiği tier list
export const tierRankingSchema = z.object({
  title: z.string().trim().max(90).default(""),
  background: hex.default("#1a1a1a"),
  tiers: z
    .array(tierRow.extend({ items: z.array(z.string().min(1)) }))
    .min(1)
    .max(12),
});

export const avatarSchema = z.object({ image: z.string().max(400_000).nullable() });

// Yüksek mi Alçak mı türü (yalnızca admin)
const short = (max: number, msg: string) => z.string().trim().min(1, msg).max(max);
export const hlGameSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,30}$/, "Adres kısa adı 2-30 karakter olmalı; yalnızca küçük harf, rakam ve tire"),
  label: short(40, "Tür adı gerekli"),
  emoji: z.string().trim().max(8).default(""),
  question: short(90, "Soru gerekli"),
  unit: z.string().trim().max(16).default(""),
  sub: z.string().trim().max(40).default(""),
  decimals: z.coerce.number().int().min(0).max(3),
  more: short(24, '"Fazla" düğmesinin yazısı gerekli'),
  less: short(24, '"Az" düğmesinin yazısı gerekli'),
  winText: short(60, "Kazanma yazısı gerekli"),
  source: z.string().trim().max(300).default(""),
  sort: z.coerce.number().int().min(0).max(999).default(0),
  items: z
    .array(z.tuple([z.string().trim().min(1).max(60), z.number().finite()]))
    .min(3, "En az 3 seçenek gerekli")
    .max(300, "En fazla 300 seçenek olabilir")
    .refine((a) => new Set(a.map((x) => x[0].toLocaleLowerCase("tr"))).size === a.length, "Aynı isim iki kez yazılmış"),
});
