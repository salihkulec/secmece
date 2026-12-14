// "Yüksek mi Alçak mı" türleri: ortak tipler, biçimlendirme ve ilk kurulumdaki hazır türler.
// Türler veritabanında (HLGame) tutulur ve admin panelinden düzenlenir; buradaki liste yalnızca seed içindir.
// Değerler yuvarlanmış, yaklaşık rakamlardır; kaynaklara göre küçük farklar olabilir. Yayına almadan önce doğrulayın.

export type HLItem = [name: string, value: number];

export type HLMode = {
  slug: string; // adres: /yuksek-alcak?tur=<slug>
  label: string; // seçim düğmesi
  emoji: string;
  question: string; // başlık
  unit: string; // sayıdan sonra
  sub: string; // kartta sayının altında
  decimals: number;
  more: string;
  less: string;
  winText: string;
  source: string;
  items: HLItem[];
};

export const HL_DEFAULTS: HLMode[] = [
  {
    slug: "il",
    label: "İl nüfusu",
    emoji: "🏙️",
    question: "Hangi ilin nüfusu daha fazla?",
    unit: "milyon",
    sub: "kişi yaşıyor",
    decimals: 2,
    more: "Daha fazla",
    less: "Daha az",
    winText: "Tüm illeri bildin!",
    source: "TÜİK Adrese Dayalı Nüfus Kayıt Sistemi 2023, yuvarlanmış değerler.",
    items: [
      ["İstanbul", 15.66], ["Ankara", 5.8], ["İzmir", 4.48], ["Bursa", 3.21], ["Antalya", 2.7], ["Konya", 2.32], ["Adana", 2.27],
      ["Şanlıurfa", 2.21], ["Gaziantep", 2.16], ["Kocaeli", 2.1], ["Mersin", 1.92], ["Diyarbakır", 1.82], ["Hatay", 1.54],
      ["Manisa", 1.47], ["Kayseri", 1.44], ["Samsun", 1.38], ["Balıkesir", 1.27], ["Tekirdağ", 1.17], ["Van", 1.13],
      ["Kahramanmaraş", 1.12], ["Aydın", 1.16], ["Denizli", 1.06], ["Sakarya", 1.1], ["Muğla", 1.05], ["Eskişehir", 0.92],
      ["Mardin", 0.88], ["Trabzon", 0.82], ["Malatya", 0.74], ["Erzurum", 0.75], ["Ordu", 0.77],
    ],
  },
  {
    slug: "ulke-nufus",
    label: "Ülke nüfusu",
    emoji: "🌍",
    question: "Hangi ülkenin nüfusu daha fazla?",
    unit: "milyon",
    sub: "kişi yaşıyor",
    decimals: 1,
    more: "Daha fazla",
    less: "Daha az",
    winText: "Tüm ülkeleri bildin!",
    source: "BM Dünya Nüfus Beklentileri 2024 tahminleri, yuvarlanmış değerler.",
    items: [
      ["Hindistan", 1450.9], ["Çin", 1419.3], ["ABD", 345.4], ["Endonezya", 283.5], ["Pakistan", 251.3], ["Nijerya", 232.7],
      ["Brezilya", 211.9], ["Bangladeş", 173.6], ["Rusya", 144.8], ["Etiyopya", 132.1], ["Meksika", 130.9], ["Japonya", 123.8],
      ["Mısır", 116.5], ["Filipinler", 115.8], ["Kongo DC", 109.3], ["Vietnam", 101.0], ["İran", 91.6], ["Türkiye", 87.5],
      ["Almanya", 84.6], ["Tayland", 71.7], ["Birleşik Krallık", 69.1], ["Fransa", 66.5], ["Güney Afrika", 64.0], ["İtalya", 59.3],
      ["İspanya", 47.9], ["Arjantin", 45.7], ["Kanada", 39.7], ["Polonya", 38.5], ["Suudi Arabistan", 33.9], ["Avustralya", 26.7],
      ["Hollanda", 18.2], ["Portekiz", 10.4], ["Azerbaycan", 10.3], ["Yunanistan", 10.0],
    ],
  },
  {
    slug: "yuzolcum",
    label: "Ülke yüzölçümü",
    emoji: "🗺️",
    question: "Hangi ülke daha büyük?",
    unit: "km²",
    sub: "yüzölçümü",
    decimals: 0,
    more: "Daha büyük",
    less: "Daha küçük",
    winText: "Haritayı ezberlemişsin!",
    source: "CIA World Factbook toplam yüzölçümü (kara + iç sular), yuvarlanmış değerler.",
    items: [
      ["Rusya", 17098242], ["Kanada", 9984670], ["ABD", 9833517], ["Çin", 9596960], ["Brezilya", 8515770], ["Avustralya", 7741220],
      ["Hindistan", 3287263], ["Arjantin", 2780400], ["Kazakistan", 2724900], ["Cezayir", 2381740], ["Kongo DC", 2344858],
      ["Suudi Arabistan", 2149690], ["Meksika", 1964375], ["Endonezya", 1904569], ["İran", 1648195], ["Mısır", 1001450],
      ["Türkiye", 783562], ["İspanya", 505370], ["İsveç", 450295], ["Japonya", 377915], ["Almanya", 357022], ["İtalya", 301340],
      ["Birleşik Krallık", 243610], ["Yunanistan", 131957], ["Portekiz", 92090], ["Azerbaycan", 86600], ["Hollanda", 41543],
      ["Belçika", 30528], ["Katar", 11586], ["Lüksemburg", 2586], ["Malta", 316], ["Monako", 2],
    ],
  },
  {
    slug: "dag",
    label: "Dağ yüksekliği",
    emoji: "🏔️",
    question: "Hangi dağ daha yüksek?",
    unit: "m",
    sub: "yüksekliğinde",
    decimals: 0,
    more: "Daha yüksek",
    less: "Daha alçak",
    winText: "Zirvedesin!",
    source: "Deniz seviyesinden yükseklikler, yaygın kabul gören ölçümler; kaynaklara göre birkaç metre fark olabilir.",
    items: [
      ["Everest", 8849], ["K2", 8611], ["Kançenjunga", 8586], ["Lhotse", 8516], ["Makalu", 8485], ["Aconcagua", 6961],
      ["Denali", 6190], ["Kilimanjaro", 5895], ["Elbruz", 5642], ["Ağrı Dağı", 5137], ["Vinson", 4892], ["Mont Blanc", 4806],
      ["Matterhorn", 4478], ["Süphan Dağı", 4058], ["Kaçkar Dağı", 3937], ["Erciyes", 3917], ["Fuji", 3776], ["Etna", 3357],
      ["Hasan Dağı", 3268], ["Palandöken", 3176], ["Zugspitze", 2962], ["Olimpos (Yunanistan)", 2918], ["Uludağ", 2543],
      ["Nemrut Dağı (Adıyaman)", 2134], ["Ben Nevis", 1345],
    ],
  },
  {
    slug: "nehir",
    label: "Nehir uzunluğu",
    emoji: "🌊",
    question: "Hangi nehir daha uzun?",
    unit: "km",
    sub: "uzunluğunda",
    decimals: 0,
    more: "Daha uzun",
    less: "Daha kısa",
    winText: "Tüm nehirleri bildin!",
    source: "Yaygın kabul gören uzunluklar; ölçüm yöntemine göre kaynaklar arasında fark olabilir.",
    items: [
      ["Nil", 6650], ["Amazon", 6400], ["Yangtze", 6300], ["Mississippi-Missouri", 6275], ["Yenisey", 5539], ["Sarı Irmak", 5464],
      ["Ob-İrtiş", 5410], ["Kongo", 4700], ["Amur", 4444], ["Lena", 4400], ["Mekong", 4350], ["Nijer", 4200], ["Volga", 3530],
      ["İndus", 3180], ["Tuna", 2850], ["Fırat", 2800], ["Zambezi", 2574], ["Ganj", 2525], ["Colorado", 2330], ["Dinyeper", 2201],
      ["Dicle", 1850], ["Kızılırmak", 1355], ["Ren", 1230], ["Elbe", 1094], ["Sakarya", 824], ["Sen", 777], ["Yeşilırmak", 519],
      ["Thames", 346],
    ],
  },
  {
    slug: "yapi",
    label: "Yapı yüksekliği",
    emoji: "🏗️",
    question: "Hangi yapı daha yüksek?",
    unit: "m",
    sub: "boyunda",
    decimals: 0,
    more: "Daha yüksek",
    less: "Daha alçak",
    winText: "Gökdelen uzmanısın!",
    source: "Mimari yükseklikler (CTBUH ve resmi kaynaklar), yuvarlanmış değerler.",
    items: [
      ["Burj Khalifa (Dubai)", 828], ["Merdeka 118 (Kuala Lumpur)", 679], ["Tokyo Skytree", 634], ["Shanghai Tower", 632],
      ["Abraj Al-Bait (Mekke)", 601], ["Ping An (Shenzhen)", 599], ["Lotte World Tower (Seul)", 555], ["One World Trade Center", 541],
      ["Taipei 101", 508], ["Petronas Kuleleri", 452], ["Willis Tower (Chicago)", 442], ["Empire State Binası", 381],
      ["Çamlıca Kulesi", 369], ["Eyfel Kulesi", 330], ["Chrysler Binası", 319], ["The Shard (Londra)", 310],
      ["Keops Piramidi", 139], ["Big Ben (Elizabeth Kulesi)", 96], ["Özgürlük Heykeli (kaideyle)", 93], ["Pisa Kulesi", 56],
    ],
  },
  {
    slug: "gokcismi",
    label: "Gök cismi çapı",
    emoji: "🪐",
    question: "Hangi gök cismi daha büyük?",
    unit: "km",
    sub: "çapında",
    decimals: 0,
    more: "Daha büyük",
    less: "Daha küçük",
    winText: "Evreni çözdün!",
    source: "NASA verilerine göre ortalama çaplar, yuvarlanmış değerler.",
    items: [
      ["Güneş", 1392700], ["Jüpiter", 139820], ["Satürn", 116460], ["Uranüs", 50724], ["Neptün", 49244], ["Dünya", 12742],
      ["Venüs", 12104], ["Mars", 6779], ["Ganymede", 5268], ["Titan", 5150], ["Merkür", 4879], ["Callisto", 4821], ["Io", 3643],
      ["Ay", 3475], ["Europa", 3122], ["Triton", 2707], ["Plüton", 2377], ["Eris", 2326], ["Ceres", 939],
    ],
  },
];

export const hlFormat = (m: HLMode, n: number) =>
  `${n.toLocaleString("tr-TR", { minimumFractionDigits: m.decimals, maximumFractionDigits: m.decimals })} ${m.unit}`;

/** "Everest; 8849" satırlarını [ad, değer] listesine çevirir. Ayırıcı: ; veya sekme. 1.450,9 ve 1450.9 yazımları kabul edilir. */
export function parseHLItems(text: string): { items: HLItem[]; errors: string[] } {
  const items: HLItem[] = [];
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const l = line.trim();
    if (!l) return;
    const cut = Math.max(l.lastIndexOf(";"), l.lastIndexOf("\t"));
    if (cut < 1) return errors.push(`${i + 1}. satır: "ad; değer" biçiminde olmalı`);
    const name = l.slice(0, cut).trim();
    const raw = l.slice(cut + 1).replace(/\s/g, "");
    const value = parseTrNumber(raw);
    if (!name) return errors.push(`${i + 1}. satır: ad boş`);
    if (!raw || !Number.isFinite(value)) return errors.push(`${i + 1}. satır: "${l.slice(cut + 1).trim()}" bir sayı değil`);
    items.push([name, value]);
  });
  return { items, errors };
}

export const hlItemsToText = (items: HLItem[]) => items.map(([n, v]) => `${n}; ${String(v).replace(".", ",")}`).join("\n");

/** "1.450,9", "1450.9", "15,66", "1.392.700" → sayı. Geçersizse NaN. */
export function parseTrNumber(input: string): number {
  let raw = input.replace(/\s/g, "");
  if (!raw) return NaN;
  if (raw.includes(",")) raw = raw.replace(/\./g, "").replace(",", ".");
  else if ((raw.match(/\./g) ?? []).length > 1) raw = raw.replace(/\./g, "");
  return Number(raw);
}
