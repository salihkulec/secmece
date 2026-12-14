// Sahibi olmayan ("Seçmece seçkisi") turnuvaları siler.
// Kullanım:
//   npm run temizle            → önce neyin silineceğini listeler, hiçbir şey silmez
//   npm run temizle -- --sil   → listelenen turnuvaları kalıcı olarak siler
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const confirm = process.argv.includes("--sil");
  const list = await prisma.tournament.findMany({
    where: { authorId: null },
    select: { id: true, title: true, playCount: true, coverId: true, items: { select: { imageId: true } } },
    orderBy: { createdAt: "asc" },
  });
  if (!list.length) {
    console.log("Sahibi olmayan turnuva yok, silinecek bir şey kalmamış.");
    return;
  }
  console.log(`Sahibi olmayan ${list.length} turnuva:`);
  for (const t of list) console.log(`  - ${t.title} (${t.playCount} oynama)`);

  if (!confirm) {
    console.log("\nHiçbir şey silinmedi. Silmek için: npm run temizle -- --sil");
    return;
  }
  const images = list.flatMap((t) => [t.coverId, ...t.items.map((i) => i.imageId)]).filter((x): x is string => !!x);
  await prisma.$transaction([
    prisma.tournament.deleteMany({ where: { id: { in: list.map((t) => t.id) } } }),
    prisma.image.deleteMany({ where: { id: { in: images } } }),
  ]);
  console.log(`\n✓ ${list.length} turnuva silindi (seçenekleri, oynamaları, yorumları ve beğenileriyle birlikte).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
