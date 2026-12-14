// Sahibi olmayan ("Seçmece seçkisi") turnuvaları, testleri ve tier listleri bir kullanıcıya devreder.
// Kullanım: npm run devret -- <kullanıcı adı>
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const username = process.argv[2]?.trim();
  if (!username) {
    console.error("Kullanıcı adı gerekli. Örnek: npm run devret -- salih");
    process.exit(1);
  }
  const user = await prisma.user.findFirst({ where: { username: { equals: username, mode: "insensitive" } } });
  if (!user) {
    console.error(`"${username}" adında kullanıcı yok. Önce sitede bu adla kayıt ol.`);
    process.exit(1);
  }

  const [tours, quizzes, tiers] = await Promise.all([
    prisma.tournament.findMany({ where: { authorId: null }, select: { title: true } }),
    prisma.quiz.findMany({ where: { authorId: null }, select: { title: true } }),
    prisma.tierTemplate.findMany({ where: { authorId: null }, select: { title: true } }),
  ]);
  if (!tours.length && !quizzes.length && !tiers.length) {
    console.log("Sahibi olmayan turnuva, test ya da tier list yok, devredilecek bir şey kalmamış.");
    return;
  }

  const [t, q, l] = await prisma.$transaction([
    prisma.tournament.updateMany({ where: { authorId: null }, data: { authorId: user.id } }),
    prisma.quiz.updateMany({ where: { authorId: null }, data: { authorId: user.id } }),
    prisma.tierTemplate.updateMany({ where: { authorId: null }, data: { authorId: user.id } }),
  ]);
  console.log(`✓ ${t.count} turnuva, ${q.count} test ve ${l.count} tier list ${user.username} hesabına devredildi:`);
  for (const x of tours) console.log(`  - Turnuva: ${x.title}`);
  for (const x of quizzes) console.log(`  - Test: ${x.title}`);
  for (const x of tiers) console.log(`  - Tier list: ${x.title}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
