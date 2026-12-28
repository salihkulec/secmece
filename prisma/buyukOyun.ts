// "Büyük Oyun Turnuvası"nı oluşturur (uwufufu'daki turnuvanın Seçmece sürümü).
// Resim EKLENMEZ: oyun kapakları ilgili şirketlere ait. İsimler renkli kutu olarak gelir;
// kapak görsellerini sonra turnuva düzenleme ekranından kendin ekleyebilirsin.
//
// Sahiplenme: secmece_admin -> yoksa ilk admin -> yoksa sahipsiz.
//
// Çalıştırma (yerel Docker DB):
//   npm run buyuk-oyun
// Çalıştırma (CANLI Neon DB -> sitede görünmesi için bunu kullan):
//   PowerShell:  $env:DATABASE_URL="<NEON_URL>"; npm run buyuk-oyun
//
// Script tekrar çalıştırılabilir: turnuva varsa yeniden kurmaz, sadece
// listede olup turnuvada henüz olmayan YENİ isimleri ekler. Yani alttaki
// EKLE listesine yeni oyun yapıştırıp tekrar çalıştırman yeterli.

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const BASLIK = "Büyük Oyun Turnuvası";
const KATEGORI = "Oyun";
const ACIKLAMA = "73 oyun, teke tek. Sence en iyisi hangisi?";

// --- uwufufu "Büyük Oyun Turnuvası" tam listesi (73 giriş, sıralama sırasına göre) ---
// Kısaltma/slug olarak girilmiş isimler okunabilir hale getirildi.
// NOT: Yanında (?) olanlar kaynakta belirsiz kod olarak duruyordu; uydurulmadı,
//      olduğu gibi bırakıldı — kapağını görünce düzenleme ekranından ismini düzeltebilirsin.
// NOT: Stardew Valley ve Cuphead kaynakta ikişer kez vardı; kopya olduğu için teke indirildi.
const OYUNLAR: string[] = [
  "GTA IV",                               // GTA4
  "Red Dead Redemption 2",                // RDR2
  "The Last of Us",
  "Minecraft",
  "Elden Ring",
  "The Witcher 3: Wild Hunt",             // W3
  "Half-Life 2",
  "Counter-Strike: Global Offensive",     // csgo
  "God of War Ragnarök",
  "League of Legends",
  "Uncharted 4",
  "Cyberpunk 2077",                       // CYBERPUNK
  "MBB2 (?)",                             // belirsiz kod
  "Resident Evil 4 Remake",
  "Call of Duty: Modern Warfare 2",       // Modern_Warfare_2
  "Sekiro: Shadows Die Twice",            // SEKİRO
  "8 (?)",                               // belirsiz kod
  "Bloodborne",
  "Undertale",
  "Batman: Arkham City",
  "Valorant",
  "Mafia 1 Remake",
  "Ghost of Tsushima",
  "DY2 (?)",                             // belirsiz kod
  "Battlefield 3",                        // BF3
  "Days Gone",                            // Days Gun
  "Marvel's Spider-Man",                  // Spider-man
  "Far Cry 3",                            // FARCRY3
  "Fallout 4",
  "Mortal Kombat 11",                     // MK11
  "Doom Eternal",
  "Hollow Knight",                        // HALLOW KNİGHT
  "Stardew Valley",
  "Assassin's Creed Valhalla",            // AC VALHALLA
  "Hitman 3",                             // HITMAN3_
  "Tomb Raider",
  "Max Payne",                            // Maxpayne
  "Beyond: Two Souls",
  "Just Cause 3",                         // JC3
  "Age of Empires IV",                    // Age_of_Empires_4
  "Dota 2",                               // Dota2
  "Dishonored 2",                         // DISHONORED2
  "Hearts of Iron IV",                    // HEARTS OF IRON
  "Sifu",                                 // Sıfu
  "Metal Gear Rising: Revengeance",       // METAL GEAR RISING
  "vampire (?)",                         // belirsiz kod
  "EXODUS (?)",                          // belirsiz kod (muhtemelen Metro Exodus)
  "Spec Ops: The Line",
  "High on Life",                         // Hıgh On Lıfe
  "Metal Gear Solid V",                   // Metal Gear Solid 5
  "Dead Space (2023)",
  "Hades",
  "Dead Cells",
  "Star Wars Jedi: Fallen Order",
  "BioShock Infinite",
  "Cuphead",
  "Disco Elysium",
  "Control",
  "Ghostrunner",                          // Ghost Runnner
  "SE5 (?)",                             // belirsiz kod
  "Lego Star Wars: The Skywalker Saga",   // Star Wars LEGO SKYWALKER
  "Atomic Heart",
  "bioinf-v2 (?)",                       // belirsiz kod
  "Hellblade: Senua's Sacrifice",
  "SSru3b0CYWviMXfW6bYgaWlX (?)",        // belirsiz kod (slug)
  "Prison Architect",
  "Brotato",
  "Metroid Dread",
  "Nioh 2",
  "GFR (?)",                             // belirsiz kod
  "Yuppie Psycho",
];

// Resimsiz kutular için canlı renk paleti (index'e göre dağıtılır)
const PALET = [
  "#ef4444", "#f97316", "#f59e0b", "#eab308", "#84cc16", "#22c55e",
  "#10b981", "#14b8a6", "#06b6d4", "#0ea5e9", "#3b82f6", "#6366f1",
  "#8b5cf6", "#a855f7", "#d946ef", "#ec4899", "#f43f5e", "#64748b",
];
const renk = (i: number) => PALET[i % PALET.length];

async function main() {
  // Tekrarları at, sırayı koru
  const isimler = [...new Set(OYUNLAR.map((s) => s.trim()).filter(Boolean))];

  const admin =
    (await prisma.user.findFirst({ where: { username: { equals: "secmece_admin", mode: "insensitive" } }, select: { id: true, username: true } })) ??
    (await prisma.user.findFirst({ where: { isAdmin: true }, orderBy: { createdAt: "asc" }, select: { id: true, username: true } }));

  if (admin) console.log(`Sahip: ${admin.username}`);
  else console.log("Sahip: (sahipsiz — admin hesabı bulunamadı)");

  let turnuva = await prisma.tournament.findFirst({
    where: { title: BASLIK },
    include: { items: { select: { name: true } } },
  });

  if (!turnuva) {
    const created = await prisma.tournament.create({
      data: {
        title: BASLIK,
        category: KATEGORI,
        description: ACIKLAMA,
        authorId: admin?.id ?? null,
        items: { create: isimler.map((name, i) => ({ name, color: renk(i), sort: i })) },
      },
      include: { items: { select: { name: true } } },
    });
    console.log(`✓ "${BASLIK}" oluşturuldu — ${created.items.length} oyun (resimsiz).`);
  } else {
    const mevcut = new Set(turnuva.items.map((it) => it.name.toLowerCase()));
    const yeni = isimler.filter((n) => !mevcut.has(n.toLowerCase()));
    if (yeni.length === 0) {
      console.log(`"${BASLIK}" zaten var — eklenecek yeni oyun yok (${turnuva.items.length} oyun).`);
    } else {
      const basSort = turnuva.items.length;
      await prisma.item.createMany({
        data: yeni.map((name, i) => ({ tournamentId: turnuva!.id, name, color: renk(basSort + i), sort: basSort + i })),
      });
      console.log(`✓ "${BASLIK}" güncellendi — ${yeni.length} yeni oyun eklendi (toplam ${turnuva.items.length + yeni.length}).`);
    }
  }

  console.log(`Not: Kapak görselleri eklenmedi. Turnuva düzenleme ekranından her oyuna kendi görselini ekleyebilirsin.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
