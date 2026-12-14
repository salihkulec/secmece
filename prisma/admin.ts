// Bir kullanıcıyı admin yapar ya da adminliğini kaldırır.
// Kullanım: npm run admin -- <kullanıcı adı>            (admin yap)
//           npm run admin -- <kullanıcı adı> --kaldir   (adminliği kaldır)
//           npm run admin                              (adminleri listele)
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const remove = args.includes("--kaldir");
  const username = args.find((a) => !a.startsWith("--"))?.trim();

  if (!username) {
    const admins = await prisma.user.findMany({ where: { isAdmin: true }, select: { username: true } });
    console.log(admins.length ? `Adminler: ${admins.map((a) => a.username).join(", ")}` : "Henüz admin yok.");
    console.log("Admin yapmak için: npm run admin -- <kullanıcı adı>");
    return;
  }

  const user = await prisma.user.findFirst({ where: { username: { equals: username, mode: "insensitive" } } });
  if (!user) {
    const all = await prisma.user.findMany({ select: { username: true }, take: 20, orderBy: { createdAt: "asc" } });
    console.error(`"${username}" adında kullanıcı yok. Kayıtlı kullanıcılar: ${all.map((u) => u.username).join(", ")}`);
    process.exit(1);
  }
  await prisma.user.update({ where: { id: user.id }, data: { isAdmin: !remove } });
  console.log(remove ? `✓ ${user.username} artık admin değil.` : `✓ ${user.username} artık admin. Sitede sayfayı yenile, profil menüsünde "Admin paneli" çıkar.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
