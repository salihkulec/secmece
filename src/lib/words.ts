// Kelime oyunu (Word Up) için Türkçe kelimeler, uzunluğa göre gruplanmış. Büyük harfle, Türkçe kurallarıyla (i → İ, ı → I).
// Cevaplar bu listelerden gelir. Tahminlerde sözlük kontrolü yok: doğru uzunluktaki her deneme kabul edilir.

const LEN5 = ["KALEM", "KİTAP", "ARABA", "DENİZ", "GÜNEŞ", "BULUT", "ÇİÇEK", "ORMAN", "NEHİR", "KUMRU", "SABAH", "AKŞAM", "ÖĞLEN", "BAHAR", "KAPAK", "DUVAR", "TAVAN", "ZEMİN", "SALON", "BANYO", "BAHÇE", "YEMEK", "EKMEK", "ÇORBA", "PİLAV", "KÖFTE", "KEBAP", "DÖNER", "LOKUM", "HELVA", "ŞEKER", "BİBER", "SOĞAN", "HAVUÇ", "LİMON", "ARMUT", "KİRAZ", "KAVUN", "İNCİR", "ÇİLEK", "KÖPEK", "ASLAN", "TİLKİ", "TAVUK", "HOROZ", "KOYUN", "BALIK", "YILAN", "GEYİK", "ZEBRA", "ÖRDEK", "ŞAHİN", "KARGA", "SERÇE", "BÖCEK", "KİRPİ", "KATIR", "YUNUS", "MİDYE", "BEYAZ", "SİYAH", "YEŞİL", "PEMBE", "BORDO", "KULAK", "BURUN", "DUDAK", "DİLİM", "BİLEK", "BACAK", "TOPUK", "GÖĞÜS", "KARIN", "BEYİN", "CİĞER", "DAMAR", "KEMİK", "KANAT", "POLİS", "ASKER", "PİLOT", "ŞOFÖR", "TERZİ", "HAKİM", "YAZAR", "MÜDÜR", "MEMUR", "SEVGİ", "KORKU", "HAYAL", "MUTLU", "ÜZGÜN", "KEDER", "MERAK", "SABIR", "GURUR", "UTANÇ", "ÖZLEM", "TUTKU", "ÇANTA", "KAĞIT", "SİLGİ", "TAHTA", "TABAK", "KAŞIK", "ÇATAL", "BIÇAK", "FIRIN", "PERDE", "LAMBA", "AMPUL", "KABLO", "ÇAMUR", "YAYLA", "DÜNYA", "EVREN", "ROKET", "BUZUL", "HAFTA", "TARİH", "BUGÜN", "YARIN", "TENİS", "YÜZME", "KAYAK", "GÜREŞ", "VOLEY", "HAKEM", "TAKIM", "REKOR", "FORMA", "KÖPRÜ", "CADDE", "SOKAK", "ÇARŞI", "PAZAR", "SINIF", "SARAY", "LİMAN", "DURAK", "METRO", "TAKSİ", "VAPUR", "MOTOR", "ŞARKI", "TÜRKÜ", "DAVUL", "ZURNA", "GİTAR", "KEMAN", "RİTİM", "SAHNE", "BARIŞ", "SAVAŞ", "HUKUK", "KANUN", "VATAN", "ZAFER", "SANAT", "BİLİM", "FİKİR", "BİLGİ", "CÜMLE", "LİSAN", "OKUMA", "DERGİ", "HABER", "ROMAN", "MASAL", "KOMŞU", "TEYZE", "TORUN", "KUZEN", "GELİN", "DAMAT", "BEBEK", "ÇOCUK", "YAŞLI", "İNSAN", "KADIN", "ERKEK", "GÜZEL", "BÜYÜK", "KÜÇÜK", "GENİŞ", "DERİN", "HAFİF", "SICAK", "SOĞUK", "BAYAT", "TEMİZ", "KİRLİ", "YAVAŞ", "HIZLI", "KOLAY", "BASİT", "TATLI", "TUZLU", "SAKİN", "KİBAR", "NAZİK", "CESUR", "FAKİR", "HASTA", "ZAYIF", "YAKIN", "AYDIN", "KAYIK", "SEPET", "KAZAK", "CEKET", "ÇORAP", "ŞAPKA", "KEMER", "DÜĞME", "YÜZÜK", "KOLYE", "RADYO", "EKRAN"];
const LEN4 = ["ADAM", "OKUL", "KAPI", "MASA", "ARAÇ", "AYAK", "ELMA", "ERİK", "ÜZÜM", "NANE", "SAAT", "PARA", "RENK", "MAVİ", "SARI", "KUZU", "OYUN", "ÖDEV", "AĞAÇ", "KURT", "FARE", "İNEK", "KEDİ", "KULE", "TREN", "UÇAK", "GEMİ", "BİNA", "ÇATI", "KASE", "HALI", "KOVA", "KOLA", "DERS", "HARF", "SAYI", "SORU", "ÖDÜL", "PUAN", "SKOR", "ŞİİR", "IŞIK", "HAVA", "KENT", "YAKA", "YELE", "KOZA", "BOYA"];
const LEN6 = ["BALKON", "MUTFAK", "YORGAN", "KOLTUK", "SANDIK", "TABLET", "KALKAN", "BARDAK", "SALATA", "ZEYTİN", "PEYNİR", "KAPLAN", "ZÜRAFA", "CEYLAN", "BALİNA", "TAVŞAN", "MAYMUN", "KARTAL", "YILDIZ", "YAĞMUR", "RÜZGAR", "ŞİMŞEK", "PARMAK", "DİRSEK", "BÖBREK", "DOKTOR", "AVUKAT", "ÇİFTÇİ", "SEVİNÇ", "MARKET", "SİNEMA", "BAKKAL", "ECZANE", "OTOBÜS", "KAMYON", "KAKTÜS", "ORKİDE"];
const LEN7 = ["PENCERE", "TELEFON", "TENCERE", "ÇEKMECE", "HASTANE", "LOKANTA", "TİYATRO", "PASTANE", "KELEBEK", "KARINCA", "ÖRÜMCEK", "GEZEGEN", "FIRTINA", "GÖKYÜZÜ", "HEMŞİRE", "MENEKŞE", "PAPATYA", "DOMATES", "PATATES", "ISPANAK", "MAKARNA", "ANAHTAR", "ŞEMSİYE", "HEYECAN", "MERHABA", "SEVGİLİ", "ARKADAŞ", "MAHALLE", "ÖĞRENCİ", "OKULLAR"];
const LEN8 = ["PATLICAN", "APARTMAN", "ÖĞRETMEN", "MÜHENDİS", "MUTLULUK", "TEŞEKKÜR", "ÖZGÜRLÜK", "KARDEŞİM", "SEVGİLİM", "YILDIZLI", "DENİZLER", "ORMANLAR", "ÇİÇEKLER", "KALEMLER", "DEFTERİM", "KİTAPLAR", "DOKTORUM", "LAHMACUN", "SEVİNÇLİ", "KORKUSUZ", "ŞEHİRLER", "SOKAKLAR", "CADDELER"];

export const WORD_LISTS: Record<number, string[]> = { 4: LEN4, 5: LEN5, 6: LEN6, 7: LEN7, 8: LEN8 };
export const WORD_LENGTHS = [4, 5, 6, 7, 8] as const;
export type WordLen = (typeof WORD_LENGTHS)[number];

export const MAX_TRIES = 6;
export const TR_LETTERS = "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ";

export const trUpper = (s: string) => s.toLocaleUpperCase("tr");

/** İstanbul saatine göre bugünün gün numarası (her gece 00:00'da değişir) */
export const dayNumber = (now = Date.now()) => Math.floor((now + 3 * 3600_000) / 86_400_000);

export const wordsOf = (len: number) => WORD_LISTS[len] ?? WORD_LISTS[5];

/** Günün uzunluğu: güne göre 4-8 arası, tekrar edebilir (bir gün 5, ertesi gün 7, bazen iki gün aynı) */
export const dailyLength = (day = dayNumber()): WordLen => WORD_LENGTHS[((day * 2654435761) >>> 0) % WORD_LENGTHS.length];

/** Günün kelimesi: herkese aynı. Önce o günün uzunluğu seçilir, sonra o listeden bir kelime. */
export function dailyWord(day = dayNumber()): string {
  const list = wordsOf(dailyLength(day));
  return list[(day * 7919) % list.length];
}

/** Belirtilen uzunlukta rastgele kelime (serbest oyun) */
export const randomWord = (len: number) => {
  const list = wordsOf(len);
  return list[Math.floor(Math.random() * list.length)];
};

export type Mark = "ok" | "near" | "no";

/** Wordle kuralı: önce doğru yerdekiler, sonra kalan harf sayısı kadar "yanlış yerde" */
export function markGuess(guess: string, answer: string): Mark[] {
  const g = [...guess];
  const a = [...answer];
  const res: Mark[] = g.map(() => "no");
  const left: Record<string, number> = {};
  g.forEach((ch, i) => {
    if (ch === a[i]) res[i] = "ok";
    else left[a[i]] = (left[a[i]] ?? 0) + 1;
  });
  g.forEach((ch, i) => {
    if (res[i] === "ok") return;
    if (left[ch]) {
      res[i] = "near";
      left[ch]--;
    }
  });
  return res;
}
