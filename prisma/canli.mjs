// İnternetteki (Neon) veritabanını yeni koda hazırlar: tabloları günceller, hazır testleri büyütür.
// Kullanım: npm run canli  → sorunca Neon bağlantısını yapıştır. Bağlantı hiçbir yere kaydedilmez.
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const answer = await rl.question("\nNeon bağlantısını yapıştır ve Enter'a bas:\n> ");
rl.close();

const url = answer.match(/postgres(?:ql)?:\/\/[^\s'"]+/)?.[0];
if (!url || !url.includes("@") || url.includes("***") || /@(localhost|127\.0\.0\.1)/.test(url)) {
  console.error("\nBu bir Neon bağlantısına benzemiyor. postgresql:// ile başlamalı, içinde yıldız (***) olmamalı. Hiçbir şey değişmedi.");
  process.exit(1);
}
// Tablo değişikliği için havuzsuz (doğrudan) adres gerekir
const env = { ...process.env, DATABASE_URL: url.replace("-pooler.", ".") };

for (const [title, cmd] of [
  ["1/2 Tablolar güncelleniyor", "npx prisma db push --skip-generate"],
  ["2/2 Testler büyütülüyor", "npx tsx prisma/testler.ts"],
]) {
  console.log(`\n--- ${title} ---`);
  if (spawnSync(cmd, { stdio: "inherit", shell: true, env }).status !== 0) {
    console.error("\nHATA: burada durdu. Bu ekranın görüntüsünü gönder (bağlantı satırı görünmesin).");
    process.exit(1);
  }
}
console.log("\nTAMAM: internetteki veritabanı hazır.");
