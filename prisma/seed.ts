import { PrismaClient } from "@prisma/client";
import { HL_DEFAULTS } from "../src/lib/hlData";

const prisma = new PrismaClient();

type SeedItem = string | { n: string; c: string };

const BUILT: { title: string; category: string; description: string; items: SeedItem[] }[] = [
  {
    title: "En lezzetli Türk yemeği",
    category: "Yemek",
    description: "Sofranın şampiyonu hangisi?",
    items: ["Mantı", "İskender", "Lahmacun", "Karnıyarık", "İçli köfte", "Hünkâr beğendi", "Adana kebap", "Menemen", "Kumpir", "Mercimek çorbası", "Pide", "Çiğ köfte", "Sarma", "Hamsili pilav", "Künefe", "Baklava"],
  },
  {
    title: "En iyi programlama dili",
    category: "Teknoloji",
    description: "Yazılımcılar arasında bitmeyen tartışma.",
    items: ["Python", "JavaScript", "TypeScript", "Rust", "Go", "Java", "C", "C++", "C#", "Kotlin", "Swift", "PHP", "Ruby", "Haskell", "Elixir", "Lua"],
  },
  {
    title: "En güzel renk",
    category: "Tasarım",
    description: "Sadece göz zevkine kalmış.",
    items: [
      { n: "Gece mavisi", c: "#1b2a6b" }, { n: "Mercan", c: "#ff6f61" }, { n: "Zümrüt", c: "#0f9d6b" }, { n: "Hardal", c: "#e1ad01" },
      { n: "Lavanta", c: "#b497d6" }, { n: "Turkuaz", c: "#1cc5c9" }, { n: "Bordo", c: "#7b1e3a" }, { n: "Şeftali", c: "#ffb38a" },
      { n: "Zeytin", c: "#7a7a2e" }, { n: "Elektrik moru", c: "#7b2cff" }, { n: "Gök mavisi", c: "#6ec6ff" }, { n: "Kiremit", c: "#c3532b" },
      { n: "Nane", c: "#98f5c9" }, { n: "Antrasit", c: "#33363d" }, { n: "Pembe", c: "#ff5fa8" }, { n: "Limon", c: "#f4f142" },
    ],
  },
  {
    title: "Tatile en güzel yer",
    category: "Seyahat",
    description: "Bavulu hazırla, hangisine gidiyoruz?",
    items: ["İstanbul", "Kapadokya", "Bodrum", "Kaş", "Mardin", "Trabzon", "Safranbolu", "Çeşme", "Fethiye", "Gaziantep", "Antalya", "Rize", "Eskişehir", "Amasra", "Bozcaada", "Alaçatı"],
  },
  {
    title: "En iyi sütlü ve şerbetli tatlı",
    category: "Yemek",
    description: "Hızlı bir 8'li turnuva.",
    items: ["Sütlaç", "Kazandibi", "Tulumba", "Revani", "Aşure", "Profiterol", "Trileçe", "Şekerpare"],
  },
  {
    title: "Hangi süper güce sahip olmak isterdin?",
    category: "Eğlence",
    description: "Tek bir güç seçebilirsin.",
    items: ["Uçmak", "Görünmezlik", "Işınlanma", "Zihin okuma", "Zamanı durdurmak", "Süper güç", "Süper hız", "Şekil değiştirmek", "Geleceği görmek", "Hayvanlarla konuşmak", "Ölümsüzlük", "Telekinezi", "Zaman yolculuğu", "İyileştirme", "Her dili konuşmak", "Hiç uyumamak"],
  },
];

async function main() {
  for (const t of BUILT) {
    // Aynı başlıkta bir turnuva varsa (kime ait olursa olsun, ör. devredilmişse) yeniden oluşturma
    const exists = await prisma.tournament.findFirst({ where: { title: t.title } });
    if (exists) continue;
    await prisma.tournament.create({
      data: {
        title: t.title,
        category: t.category,
        description: t.description,
        items: {
          create: t.items.map((it, i) =>
            typeof it === "string" ? { name: it, sort: i } : { name: it.n, color: it.c, sort: i },
          ),
        },
      },
    });
  }
  console.log(`✓ ${BUILT.length} hazır turnuva hazır`);
  await seedQuizzes();
  await seedAdminQuizzes();
  await seedTierList();
  await seedAnimeTierList();
  await seedHL();
}

// ---------- Yüksek mi Alçak mı türleri ----------
// Yalnızca eksik olanları ekler; admin panelinde düzenlenen ya da silinen türlere dokunmaz (silineni geri getirmek için seed'i tekrar çalıştır).
async function seedHL() {
  const have = new Set((await prisma.hLGame.findMany({ select: { slug: true } })).map((g) => g.slug));
  let n = 0;
  for (const [i, g] of HL_DEFAULTS.entries()) {
    if (have.has(g.slug)) continue;
    await prisma.hLGame.create({ data: { ...g, sort: i } });
    n++;
  }
  if (n) console.log(`✓ ${n} Yüksek mi Alçak mı türü eklendi`);
}

// ---------- Anime tier list (TierMaker'daki "Anime (300+ Anime)" şablonunun düzeniyle) ----------
// Resimler eklenmez: afişler ve görseller stüdyolara ait. İsimler yazı kutusu olarak gelir; istersen düzenleme sayfasından kendi resimlerini ekleyebilirsin.
// Admin hesabı varsa şablon ona yazılır.
const ANIME: string[] = [
  "Naruto",
  "Naruto Shippuden",
  "Boruto",
  "One Piece",
  "Bleach",
  "Dragon Ball",
  "Dragon Ball Z",
  "Dragon Ball Super",
  "Hunter x Hunter",
  "Fullmetal Alchemist: Brotherhood",
  "Attack on Titan",
  "Demon Slayer",
  "Jujutsu Kaisen",
  "My Hero Academia",
  "Chainsaw Man",
  "Death Note",
  "Code Geass",
  "Tokyo Ghoul",
  "Fairy Tail",
  "Black Clover",
  "One Punch Man",
  "Mob Psycho 100",
  "JoJo's Bizarre Adventure",
  "Haikyu!!",
  "Kuroko's Basketball",
  "Blue Lock",
  "Hajime no Ippo",
  "Slam Dunk",
  "Yu Yu Hakusho",
  "Inuyasha",
  "Rurouni Kenshin",
  "Gintama",
  "Soul Eater",
  "Fire Force",
  "Dr. Stone",
  "The Promised Neverland",
  "Spy x Family",
  "Frieren: Beyond Journey's End",
  "Solo Leveling",
  "Kaiju No. 8",
  "Dandadan",
  "Oshi no Ko",
  "Vinland Saga",
  "Berserk (1997)",
  "Claymore",
  "Hellsing Ultimate",
  "Parasyte: The Maxim",
  "Steins;Gate",
  "Re:Zero",
  "Sword Art Online",
  "Overlord",
  "That Time I Got Reincarnated as a Slime",
  "Mushoku Tensei",
  "KonoSuba",
  "No Game No Life",
  "The Rising of the Shield Hero",
  "Log Horizon",
  "Made in Abyss",
  "Erased",
  "Your Lie in April",
  "Clannad",
  "Clannad: After Story",
  "Anohana",
  "Violet Evergarden",
  "Toradora!",
  "Kaguya-sama: Love Is War",
  "Horimiya",
  "Fruits Basket",
  "Ouran High School Host Club",
  "Nana",
  "Kimi ni Todoke",
  "Bunny Girl Senpai",
  "Oregairu",
  "The Quintessential Quintuplets",
  "Rent-a-Girlfriend",
  "Komi Can't Communicate",
  "My Dress-Up Darling",
  "Bocchi the Rock!",
  "K-On!",
  "Lucky Star",
  "Nichijou",
  "Azumanga Daioh",
  "The Melancholy of Haruhi Suzumiya",
  "Lycoris Recoil",
  "Cowboy Bebop",
  "Samurai Champloo",
  "Neon Genesis Evangelion",
  "Ghost in the Shell: Stand Alone Complex",
  "Psycho-Pass",
  "Akira",
  "Serial Experiments Lain",
  "Monster",
  "Ergo Proxy",
  "Paranoia Agent",
  "Perfect Blue",
  "Paprika",
  "Trigun",
  "Outlaw Star",
  "Black Lagoon",
  "Baccano!",
  "Durarara!!",
  "Darker than Black",
  "Mobile Suit Gundam",
  "Gundam: Iron-Blooded Orphans",
  "Gurren Lagann",
  "Kill la Kill",
  "Promare",
  "Cyberpunk: Edgerunners",
  "Devilman Crybaby",
  "Dorohedoro",
  "Hell's Paradise",
  "Fate/Zero",
  "Fate/stay night: Unlimited Blade Works",
  "Puella Magi Madoka Magica",
  "Sailor Moon",
  "Cardcaptor Sakura",
  "Pokémon",
  "Digimon Adventure",
  "Yu-Gi-Oh!",
  "Beyblade",
  "Detective Conan",
  "The Apothecary Diaries",
  "Bungo Stray Dogs",
  "Noragami",
  "Blue Exorcist",
  "Seraph of the End",
  "Akame ga Kill!",
  "Assassination Classroom",
  "Food Wars!",
  "Toilet-Bound Hanako-kun",
  "Angel Beats!",
  "Another",
  "Higurashi: When They Cry",
  "Future Diary",
  "Elfen Lied",
  "Highschool of the Dead",
  "Kakegurui",
  "Classroom of the Elite",
  "Tokyo Revengers",
  "Great Teacher Onizuka",
  "Beck",
  "Initial D",
  "Wolf Children",
  "A Silent Voice",
  "Your Name",
  "Weathering with You",
  "Suzume",
  "Spirited Away",
  "My Neighbor Totoro",
  "Princess Mononoke",
  "Howl's Moving Castle",
  "Kiki's Delivery Service",
  "Grave of the Fireflies",
  "Nausicaä of the Valley of the Wind",
  "Castle in the Sky",
  "Ponyo",
  "The Boy and the Heron",
  "The Girl Who Leapt Through Time",
  "5 Centimeters per Second",
  "Jujutsu Kaisen 0",
  "Demon Slayer: Mugen Train",
  "Mushishi",
  "Natsume's Book of Friends",
  "March Comes in Like a Lion",
  "Barakamon",
  "Kino's Journey",
  "Planetes",
  "Odd Taxi",
  "Ranking of Kings",
  "Delicious in Dungeon",
  "Spice and Wolf",
  "Golden Kamuy",
  "Dororo",
  "Banana Fish",
  "Yuri!!! on Ice",
  "Free!",
  "SK8 the Infinity",
  "Zom 100",
  "Undead Unluck",
  "Mashle",
  "Sakamoto Days",
  "The Eminence in Shadow",
  "Wind Breaker"
];

async function seedAnimeTierList() {
  const title = "Anime tier list (183 anime)";
  if (await prisma.tierTemplate.findFirst({ where: { title } })) return;
  const admin = await prisma.user.findFirst({ where: { isAdmin: true }, orderBy: { createdAt: "asc" }, select: { id: true } });
  await prisma.tierTemplate.create({
    data: {
      title,
      category: "Film & Dizi",
      description: "Farklı türlerden 183 anime dizisi ve filmi. Birden çok sezonu olan diziler tek parça olarak sıralanır.",
      authorId: admin?.id ?? null,
      tiers: [
        { label: "GOD TIER", color: "#ff7f7f" },
        { label: "Top Tier", color: "#ffbf7f" },
        { label: "High Tier", color: "#ffdf7f" },
        { label: "Mid Tier", color: "#ffff7f" },
        { label: "Low Tier", color: "#bfff7f" },
        { label: "Crap Tier", color: "#7fffff" },
      ],
      items: { create: ANIME.map((name, sort) => ({ name, sort })) },
    },
  });
  console.log("✓ anime tier list hazır");
}

// ---------- Örnek tier list ----------
async function seedTierList() {
  const title = "Türk yemekleri tier list";
  if (await prisma.tierTemplate.findFirst({ where: { title } })) return;
  const foods = ["Mantı", "İskender", "Lahmacun", "Karnıyarık", "İçli köfte", "Hünkâr beğendi", "Adana kebap", "Menemen", "Kumpir", "Mercimek çorbası", "Pide", "Çiğ köfte", "Sarma", "Hamsili pilav", "Künefe", "Baklava", "Kokoreç", "Midye dolma", "Tantuni", "Simit"];
  await prisma.tierTemplate.create({
    data: {
      title,
      category: "Yemek",
      description: "20 klasik Türk lezzetini S'den F'ye sırala.",
      tiers: [
        { label: "S", color: "#ff7f7f" },
        { label: "A", color: "#ffbf7f" },
        { label: "B", color: "#ffdf7f" },
        { label: "C", color: "#ffff7f" },
        { label: "D", color: "#bfff7f" },
        { label: "F", color: "#7fffff" },
      ],
      items: { create: foods.map((name, sort) => ({ name, sort })) },
    },
  });
  console.log("✓ örnek tier list hazır");
}

// ---------- Örnek testler ----------
async function seedQuizzes() {
  // Kişilik testi: her cevap bir sonuca bağlı (indeks)
  const yemek = { title: "Hangi Türk yemeğisin?", category: "Yemek", description: "5 soruda içindeki yemeği bulalım." };
  if (!(await prisma.quiz.findFirst({ where: { title: yemek.title } }))) {
    const R = [
      ["Mantı", "Sabırlısın, detaycısın ve emeğe değer verirsin. Küçük şeylerden büyük mutluluklar çıkarırsın."],
      ["Lahmacun", "Hızlı, pratik ve herkesin sevdiği birisin. Nereye gitsen ortamı ısıtırsın."],
      ["Baklava", "Özel günlerin vazgeçilmezisin. Biraz nazlısın ama olduğun her yeri tatlandırırsın."],
      ["Menemen", "Samimi ve sıcakkanlısın. Tartışmalardan kaçmazsın (soğanlı mı soğansız mı?)."],
    ];
    const Q: [string, string[]][] = [
      ["Hafta sonu sabahı ne yaparsın?", ["Uzun uzun kahvaltı hazırlarım", "Hemen dışarı çıkarım", "Misafir ağırlarım", "Yataktan çıkmam, sonra bakarız"]],
      ["Arkadaşların seni nasıl tarif eder?", ["Titiz", "Enerjik", "Cömert", "Rahat"]],
      ["Tatilde nereye gidersin?", ["Sakin bir köy evi", "Kalabalık bir şehir", "Lüks bir otel", "Neresi olursa, yeter ki deniz olsun"]],
      ["Bir sorunla karşılaşınca…", ["Adım adım plan yaparım", "Hemen harekete geçerim", "Herkesi toplar konuşurum", "Akışına bırakırım"]],
      ["Hangisi sana daha yakın?", ["Oya örmek", "Koşmak", "Sofra kurmak", "Şarkı söylemek"]],
    ];
    await prisma.$transaction(async (tx) => {
      const quiz = await tx.quiz.create({ data: { ...yemek, type: "PERSONALITY" } });
      const ids: string[] = [];
      for (const [i, [title, description]] of R.entries()) {
        ids.push((await tx.quizResult.create({ data: { quizId: quiz.id, title, description, sort: i } })).id);
      }
      for (const [i, [text, answers]] of Q.entries()) {
        await tx.question.create({
          data: { quizId: quiz.id, text, sort: i, answers: { create: answers.map((t, j) => ({ text: t, sort: j, resultId: ids[j] })) } },
        });
      }
    });
  }

  // Bilgi testi: ilk cevap doğru olarak yazıldı, sıra karıştırılarak kaydedilir
  const cog = { title: "Türkiye coğrafyasını ne kadar biliyorsun?", category: "Seyahat", description: "8 soruluk bilgi testi." };
  if (!(await prisma.quiz.findFirst({ where: { title: cog.title } }))) {
    const Q: [string, string[]][] = [
      ["Türkiye'nin en yüksek dağı hangisidir?", ["Ağrı Dağı", "Erciyes Dağı", "Uludağ", "Kaçkar Dağı"]],
      ["Türkiye'nin en büyük gölü hangisidir?", ["Van Gölü", "Tuz Gölü", "Beyşehir Gölü", "Eğirdir Gölü"]],
      ["Tamamı Türkiye topraklarında akan en uzun nehir hangisidir?", ["Kızılırmak", "Fırat", "Sakarya", "Yeşilırmak"]],
      ["Göreme ve peribacaları hangi ildedir?", ["Nevşehir", "Konya", "Kayseri", "Aksaray"]],
      ["Pamukkale travertenleri hangi ildedir?", ["Denizli", "Aydın", "Muğla", "Afyonkarahisar"]],
      ["Türkiye'nin kara sınırı olan kaç komşusu vardır?", ["8", "6", "7", "9"]],
      ["Sümela Manastırı hangi ildedir?", ["Trabzon", "Rize", "Artvin", "Giresun"]],
      ["Türkiye kaç coğrafi bölgeye ayrılır?", ["7", "5", "6", "8"]],
    ];
    const R: [string, string, number][] = [
      ["Haritayı yeniden açalım", "Coğrafya pek senin alanın değil gibi; ama bir sonraki tatil planıyla her şey değişebilir.", 0],
      ["Fena değil!", "Temel bilgiler yerinde. Biraz daha gezersen uzman olursun.", 4],
      ["Coğrafya uzmanı", "Türkiye'yi avucunun içi gibi biliyorsun. Rehberlik yapabilirsin!", 7],
    ];
    await prisma.$transaction(async (tx) => {
      const quiz = await tx.quiz.create({ data: { ...cog, type: "TRIVIA" } });
      for (const [i, [title, description, minScore]] of R.entries()) {
        await tx.quizResult.create({ data: { quizId: quiz.id, title, description, minScore, sort: i } });
      }
      for (const [i, [text, answers]] of Q.entries()) {
        const order = answers.map((t, j) => ({ t, correct: j === 0 })).sort(() => Math.random() - 0.5);
        await tx.question.create({
          data: { quizId: quiz.id, text, sort: i, answers: { create: order.map((a, j) => ({ text: a.t, correct: a.correct, sort: j })) } },
        });
      }
    });
  }
  console.log("✓ örnek testler hazır");
}


// ---------- secmece_admin için ek testler (özgün Türkçe içerik) ----------
type PSpec = { title: string; category: string; description: string; results: [string, string][]; questions: [string, string[]][] };
type TSpec = { title: string; category: string; description: string; results: [string, string, number][]; questions: [string, string[]][] };

async function seedAdminQuizzes() {
  // Testleri sahiplenecek hesap: secmece_admin, yoksa ilk admin, yoksa sahipsiz
  const owner =
    (await prisma.user.findFirst({ where: { username: { equals: "secmece_admin", mode: "insensitive" } }, select: { id: true } })) ??
    (await prisma.user.findFirst({ where: { isAdmin: true }, orderBy: { createdAt: "asc" }, select: { id: true } }));
  const authorId = owner?.id ?? null;

  const personality: PSpec[] = [
    {
      title: "Hangi mevsimsin?",
      category: "Eğlence",
      description: "5 soruda içindeki mevsimi bulalım.",
      results: [
        ["İlkbaharsın 🌸", "Umut dolu, taze ve yenilenmeyi seven birisin. Etrafına hayat getirirsin."],
        ["Yazsın ☀️", "Enerjik, sosyal ve maceracısın. Nerede eğlence varsa oradasın."],
        ["Sonbaharsın 🍂", "Düşünceli, romantik ve sakinsin. Küçük anların değerini bilirsin."],
        ["Kışsın ❄️", "Sakin, güçlü ve kendi dünyası olan birisin. Huzuru içeride bulursun."],
      ],
      questions: [
        ["İdeal bir gün senin için nasıldır?", ["Çiçek açan bir parkta yürüyüş", "Güneşte deniz kenarı", "Yağmurda sıcak bir kafe", "Kar altında battaniyeye sarılmak"]],
        ["Arkadaşların seni nasıl görür?", ["Umut dolu", "Enerjik", "Düşünceli", "Sakin"]],
        ["Hangi renk sana daha yakın?", ["Pastel yeşil", "Parlak sarı", "Turuncu ve kahve", "Buz mavisi"]],
        ["Boş vaktinde ne yaparsın?", ["Bahçeyle uğraşmak", "Dışarıda spor", "Kitap okumak", "Film maratonu"]],
        ["Hangi içecek senin?", ["Taze limonata", "Buzlu çay", "Sıcak çikolata", "Salep"]],
      ],
    },
    {
      title: "Hangi kahve türüsün?",
      category: "Yemek",
      description: "Karakterine en yakın kahveyi bulalım.",
      results: [
        ["Türk kahvesisin ☕", "Köklü, sabırlı ve derinsin. Seninle sohbet uzar, tadın damakta kalır."],
        ["Espressosun", "Kısa, güçlü ve etkilisin. Az konuşur, çok iş yaparsın."],
        ["Latte'sin", "Yumuşak, uyumlu ve sıcaksın. Herkes seninle rahat eder."],
        ["Soğuk kahvesin 🧊", "Serin, pratik ve modernsin. Kendi tarzın var ve takılmazsın."],
      ],
      questions: [
        ["Güne nasıl başlarsın?", ["Yavaş ve keyifli", "Hızlı ve güçlü", "Yumuşak bir geçişle", "Serin ve pratik"]],
        ["Kalabalıkta nasılsın?", ["Derin sohbetler kurarım", "Kısa ve etkili konuşurum", "Herkesle iyi geçinirim", "Kendi havamdayım"]],
        ["Bir karar verirken?", ["Uzun uzun düşünürüm", "Anında karar veririm", "Başkalarına danışırım", "İçimden geldiği gibi"]],
        ["Hafta sonu planın?", ["Ev, sohbet, huzur", "Dolu dolu program", "Arkadaşlarla buluşma", "Plansız takılmak"]],
        ["Seni en iyi anlatan?", ["Gelenekçi", "Hırslı", "Sıcakkanlı", "Rahat"]],
      ],
    },
    {
      title: "İçindeki hayvan hangisi?",
      category: "Eğlence",
      description: "Ruhundaki hayvanı ortaya çıkaralım.",
      results: [
        ["Kedisin 🐱", "Bağımsız, zarif ve biraz nazlısın. Sevgiyi kendi şartlarında verirsin."],
        ["Köpeksin 🐶", "Sadık, neşeli ve candansın. Sevdiklerin için her şeyi yaparsın."],
        ["Baykuşsun 🦉", "Bilge, sakin ve gözlemcisin. Az konuşur ama hep haklı çıkarsın."],
        ["Tilkisin 🦊", "Zeki, kurnaz ve çevik. Her durumdan sıyrılmanın bir yolunu bulursun."],
      ],
      questions: [
        ["Bir partide seni nerede buluruz?", ["Sakin bir köşede", "Tam ortada, herkesle", "İzleyip analiz ederken", "Farklı grupları gezerken"]],
        ["Sorun çıkınca?", ["Kendi başıma çözerim", "Yardım isterim", "Önce düşünürüm", "Kıvrak bir çözüm bulurum"]],
        ["Arkadaşlık anlayışın?", ["Az ama öz", "Herkes dostum", "Güvendiğim birkaç kişi", "Duruma göre değişir"]],
        ["Hangisi sana uyar?", ["Rahatıma düşkünüm", "Enerji doluyum", "Meraklıyım", "Pratiğim"]],
        ["İdeal akşam?", ["Evde tek başıma", "Kalabalık bir sofra", "Yıldızları izlemek", "Yeni bir yer keşfetmek"]],
      ],
    },
    {
      title: "Nasıl bir tatilcisin?",
      category: "Seyahat",
      description: "Tatil tarzını keşfet.",
      results: [
        ["Denizcisin 🏖️", "Dinlenmek ve şarj olmak senin için önemli. Kumsal ve deniz yeter."],
        ["Dağcısın ⛰️", "Doğa ve sessizlik seni çağırıyor. Zirveye çıkmak huzur veriyor."],
        ["Şehirlisin 🏙️", "Müze, kafe, sokak lezzetleri… Kültür ve hareket senin işin."],
        ["Maceracısın 🎒", "Plan mı? Yok. Sırt çantası ve bilinmeyene doğru yol senin tarzın."],
      ],
      questions: [
        ["Tatilde önceliğin?", ["Dinlenmek", "Doğayla baş başa", "Keşfetmek", "Adrenalin"]],
        ["Valizinde mutlaka?", ["Mayo ve güneş kremi", "Bot ve mont", "Şık kıyafetler", "Her ihtimale karşı her şey"]],
        ["Konaklama tercihin?", ["Deniz manzaralı otel", "Dağ evi", "Şehir merkezinde otel", "Çadır ya da hostel"]],
        ["Tatilde günün nasıl geçer?", ["Şezlongda", "Yürüyüş parkurunda", "Sokakları gezerek", "Programsız, akışına"]],
        ["Tatil dönüşü?", ["Dinlenmiş", "Huzur bulmuş", "İlham dolu", "Hikâyelerle dolu"]],
      ],
    },
    {
      title: "Hangi müzik türüsün?",
      category: "Müzik",
      description: "Ruhunun sesini bulalım.",
      results: [
        ["Pop'sun 🎤", "Enerjik, sevilen ve akılda kalıcısın. Nereye gitsen ortama uyum sağlarsın."],
        ["Rock'sun 🎸", "Özgür, tutkulu ve dik duruşlusun. Kurallara değil, kalbine uyarsın."],
        ["Rap'sin 🎧", "Dürüst, keskin ve kendinden eminsin. Sözün güçlü, duruşun net."],
        ["Klasiksin 🎻", "Zarif, derin ve sabırlısın. Güzelliği detaylarda ararsın."],
      ],
      questions: [
        ["Bir şarkıda en çok neye takılırsın?", ["Akılda kalan nakarat", "Enerjik gitar", "Vurucu sözler", "Melodinin derinliği"]],
        ["Konserde nasılsın?", ["Herkesle söylerim", "Coşarım", "Ritme kapılırım", "Dinler, hissederim"]],
        ["Tarzın?", ["Renkli ve moda", "Rahat ve asi", "Sokak tarzı", "Sade ve şık"]],
        ["Hangisi sana yakın?", ["Sosyalim", "Özgürüm", "Dobrayım", "Sakinim"]],
        ["Müziği ne zaman dinlersin?", ["Her an", "Enerji lazımken", "Kafa dağıtırken", "Sakin anlarda"]],
      ],
    },
  ];

  const trivia: TSpec[] = [
    {
      title: "Dünya başkentleri bilgi testi",
      category: "Seyahat",
      description: "7 soruda başkentler. Kaç tanesini biliyorsun?",
      results: [
        ["Pusulayı kaybetmişsin 🧭", "Başkentler biraz karışmış ama gezdikçe oturur.", 0],
        ["İyi yoldasın 🌍", "Çoğunu biliyorsun. Birkaç tane daha ve tamamsın.", 4],
        ["Gezgin ruhu ✈️", "Dünya haritasını avucunun içi gibi biliyorsun!", 7],
      ],
      questions: [
        ["Avustralya'nın başkenti neresidir?", ["Canberra", "Sidney", "Melbourne", "Perth"]],
        ["Kanada'nın başkenti neresidir?", ["Ottawa", "Toronto", "Vancouver", "Montreal"]],
        ["Brezilya'nın başkenti neresidir?", ["Brasília", "Rio de Janeiro", "São Paulo", "Salvador"]],
        ["İsviçre'nin başkenti neresidir?", ["Bern", "Zürih", "Cenevre", "Basel"]],
        ["Fas'ın başkenti neresidir?", ["Rabat", "Kazablanka", "Marakeş", "Fes"]],
        ["Yeni Zelanda'nın başkenti neresidir?", ["Wellington", "Auckland", "Christchurch", "Hamilton"]],
        ["Güney Afrika'nın yürütme başkenti neresidir?", ["Pretoria", "Johannesburg", "Cape Town", "Durban"]],
      ],
    },
    {
      title: "Genel kültür bilgi testi",
      category: "Diğer",
      description: "7 soruluk klasik genel kültür testi.",
      results: [
        ["Başlangıç seviyesi 📚", "Biraz pas tutmuş ama olsun, öğrenmek her yaşta güzel.", 0],
        ["Bilgili 🙂", "Genel kültürün sağlam. Çoğu soruyu bildin.", 4],
        ["Yürüyen ansiklopedi 🧠", "Neredeyse hepsini bildin. Bilgi küpüsün!", 7],
      ],
      questions: [
        ["Güneş sistemindeki en büyük gezegen hangisidir?", ["Jüpiter", "Satürn", "Dünya", "Neptün"]],
        ["Suyun kimyasal formülü nedir?", ["H₂O", "CO₂", "O₂", "NaCl"]],
        ["İnsan vücudunun en büyük organı hangisidir?", ["Deri", "Karaciğer", "Beyin", "Akciğer"]],
        ["Bir ışık yılı neyi ölçer?", ["Uzaklığı", "Zamanı", "Hızı", "Kütleyi"]],
        ["Periyodik tabloda 'Au' hangi elementtir?", ["Altın", "Gümüş", "Bakır", "Alüminyum"]],
        ["Bir üçgenin iç açıları toplamı kaç derecedir?", ["180", "360", "90", "270"]],
        ["Dünya'nın tek doğal uydusu hangisidir?", ["Ay", "Güneş", "Mars", "Venüs"]],
      ],
    },
    {
      title: "Teknoloji bilgi testi",
      category: "Teknoloji",
      description: "Teknolojiye ne kadar hâkimsin? 7 soru.",
      results: [
        ["Yeni başlayan 🔌", "Teknoloji biraz uzak gelmiş ama merak öğrenmenin ilk adımı.", 0],
        ["Teknoloji dostu 💡", "İşini biliyorsun, çoğu soruyu geçtin.", 4],
        ["Teknoloji gurusu 🤖", "Neredeyse hepsi doğru. Sen bu işin ustasısın!", 7],
      ],
      questions: [
        ["HTML neyin kısaltmasıdır?", ["HyperText Markup Language", "High Tech Modern Language", "Home Tool Markup Language", "Hyperlink Machine Language"]],
        ["Bilgisayarın 'beyni' sayılan birim hangisidir?", ["İşlemci (CPU)", "Ekran kartı", "Fare", "Monitör"]],
        ["Hangisi bir programlama dilidir?", ["Python", "HTTP", "HTML", "CSS"]],
        ["World Wide Web'in mucidi kimdir?", ["Tim Berners-Lee", "Bill Gates", "Steve Jobs", "Mark Zuckerberg"]],
        ["Genel kabule göre 1 kilobayt kaç bayttır?", ["1024", "1000", "512", "2048"]],
        ["Android işletim sistemi hangi şirkete aittir?", ["Google", "Apple", "Microsoft", "Samsung"]],
        ["Hangisi bir web tarayıcısıdır?", ["Firefox", "Linux", "Photoshop", "Excel"]],
      ],
    },
    {
      title: "Spor bilgi testi",
      category: "Spor",
      description: "Spor kültürünü ölç. 7 soru.",
      results: [
        ["Tribün seyircisi 🎟️", "Kurallar biraz karışmış ama keyfi yerinde.", 0],
        ["Formda 🏃", "Sporun çoğunu biliyorsun. İyi iş!", 4],
        ["Şampiyon 🏆", "Tam bir spor ansiklopedisisin!", 7],
      ],
      questions: [
        ["Bir futbol takımı sahaya kaç oyuncuyla çıkar?", ["11", "10", "12", "9"]],
        ["Basketbolda bir takım sahada kaç oyuncu bulundurur?", ["5", "6", "7", "4"]],
        ["Dünya Kupası kaç yılda bir düzenlenir?", ["4", "2", "3", "5"]],
        ["Voleybolda bir takım sahada kaç oyuncuyla oynar?", ["6", "5", "7", "4"]],
        ["Olimpiyat halkalarının sayısı kaçtır?", ["5", "4", "6", "7"]],
        ["Bir maraton koşusu yaklaşık kaç kilometredir?", ["42", "21", "30", "50"]],
        ["Satrançta oyun hangi taşın matıyla sona erer?", ["Şah", "Vezir", "Kale", "Piyon"]],
      ],
    },
    {
      title: "Sinema ve dizi bilgi testi",
      category: "Film & Dizi",
      description: "Perde arkasını ne kadar biliyorsun? 7 soru.",
      results: [
        ["Ara sıra izleyen 🍿", "Sinema terimleri biraz karışmış ama sorun değil.", 0],
        ["Film sever 🎬", "Çoğunu bildin, iyi bir izleyicisin.", 4],
        ["Sinefil 🎥", "Neredeyse hepsi doğru. Sen tam bir sinema tutkunusun!", 7],
      ],
      questions: [
        ["Sinemanın en prestijli ödüllerinden biri hangisidir?", ["Oscar", "Nobel", "Pulitzer", "Grammy"]],
        ["Bir filmi yöneten kişiye ne denir?", ["Yönetmen", "Senarist", "Yapımcı", "Figüran"]],
        ["Filmin diyalog ve olaylarını yazan kişi kimdir?", ["Senarist", "Yönetmen", "Oyuncu", "Kurgucu"]],
        ["Bir dizinin bölümlerinden oluşan gruba ne denir?", ["Sezon", "Fragman", "Jenerik", "Sahne"]],
        ["Filmin kısa tanıtım videosuna ne denir?", ["Fragman", "Jenerik", "Replik", "Final"]],
        ["Konuşmanın olmadığı eski filmlere ne denir?", ["Sessiz film", "Belgesel", "Kısa film", "Animasyon"]],
        ["Çizimlerle oluşturulan film türüne ne denir?", ["Animasyon", "Dram", "Komedi", "Gerilim"]],
      ],
    },
  ];

  let n = 0;
  for (const s of personality) {
    if (await prisma.quiz.findFirst({ where: { title: s.title } })) continue;
    await prisma.$transaction(async (tx) => {
      const quiz = await tx.quiz.create({ data: { type: "PERSONALITY", title: s.title, category: s.category, description: s.description, authorId } });
      const ids: string[] = [];
      for (const [i, [title, description]] of s.results.entries()) {
        ids.push((await tx.quizResult.create({ data: { quizId: quiz.id, title, description, sort: i } })).id);
      }
      for (const [i, [text, answers]] of s.questions.entries()) {
        await tx.question.create({
          data: { quizId: quiz.id, text, sort: i, answers: { create: answers.map((t, j) => ({ text: t, sort: j, resultId: ids[j] })) } },
        });
      }
    });
    n++;
  }
  for (const s of trivia) {
    if (await prisma.quiz.findFirst({ where: { title: s.title } })) continue;
    await prisma.$transaction(async (tx) => {
      const quiz = await tx.quiz.create({ data: { type: "TRIVIA", title: s.title, category: s.category, description: s.description, authorId } });
      for (const [i, [title, description, minScore]] of s.results.entries()) {
        await tx.quizResult.create({ data: { quizId: quiz.id, title, description, minScore, sort: i } });
      }
      for (const [i, [text, answers]] of s.questions.entries()) {
        // ilk cevap doğru; kaydederken sıra karıştırılır
        const order = answers.map((t, j) => ({ t, correct: j === 0 })).sort(() => Math.random() - 0.5);
        await tx.question.create({
          data: { quizId: quiz.id, text, sort: i, answers: { create: order.map((a, j) => ({ text: a.t, correct: a.correct, sort: j })) } },
        });
      }
    });
    n++;
  }
  console.log(n ? `✓ ${n} ek test eklendi${authorId ? "" : " (sahipsiz; npm run devret ile devralabilirsin)"}` : "✓ ek testler zaten var");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
