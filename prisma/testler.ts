// Hazır 12 teste yeni sorular ve sonuçlar ekler: 16-17 soru, 10 sonuç.
// Eski sorular, sonuçlar, resimler, beğeniler ve oynanma sayıları korunur. Tekrar çalıştırmak zarar vermez.
// Kullanım: npm run testler
import { PrismaClient } from "@prisma/client";
import { BILGI, BILGI_ESKI, BILGI_YENI, KISILIK, KISILIK_DAGILIM } from "./testIcerik";

const prisma = new PrismaClient();

// Son sorular yeni olanlardan: eşitlikte en son seçilen kazandığı için yeni sonuçların da şansı artar
// Eski ve yeni soruların son sırası (negatif = eski sorunun numarası, pozitif = yeni sorunun numarası)
const KISILIK_SIRA = [-1, 1, -2, 2, 3, -3, 4, 5, -4, 6, 7, -5, 8, 9, 10, 11, 12];

const shuffle = <T>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

async function load(title: string, type: "PERSONALITY" | "TRIVIA") {
  return prisma.quiz.findFirst({
    where: { title, type },
    include: { results: { orderBy: { sort: "asc" } }, questions: { orderBy: { sort: "asc" }, select: { id: true } } },
  });
}
type Loaded = NonNullable<Awaited<ReturnType<typeof load>>>;

/** Test bizim bildiğimiz ilk hâlindeyse true; elle değiştirilmişse dokunulmaz */
function ready(q: Loaded | null, title: string, results: number, questions: number): q is Loaded {
  if (!q) console.log(`- ${title}: sitede yok, atlandı`);
  else if (q.results.length === 10 && q.questions.length >= 15) console.log(`= ${title}: zaten güncel`);
  else if (q.results.length !== results || q.questions.length !== questions)
    console.log(`! ${title}: elle değiştirilmiş (${q.questions.length} soru, ${q.results.length} sonuç), dokunulmadı`);
  else return true;
  return false;
}

/** "5 soruda …" gibi açıklamalardaki eski soru sayısını günceller */
const describe = (d: string, from: number, to: number) => d.replace(new RegExp(`\\b${from}(?= soru)`), String(to));

async function main() {
  let n = 0;
  for (const s of KISILIK) {
    const q = await load(s.title, "PERSONALITY");
    if (!ready(q, s.title, 4, 5)) continue;
    await prisma.$transaction(
      async (tx) => {
        const ids = q.results.map((r) => r.id);
        for (const [i, [title, description]] of s.results.entries()) {
          ids.push((await tx.quizResult.create({ data: { quizId: q.id, title, description, sort: 4 + i } })).id);
        }
        for (const [sort, k] of KISILIK_SIRA.entries()) {
          if (k < 0) {
            await tx.question.update({ where: { id: q.questions[-k - 1].id }, data: { sort } });
            continue;
          }
          const [text, answers] = s.questions[k - 1];
          const list = shuffle(answers.map((t, j) => ({ text: t, resultId: ids[KISILIK_DAGILIM[k - 1][j]] })));
          await tx.question.create({ data: { quizId: q.id, text, sort, answers: { create: list.map((a, j) => ({ ...a, sort: j })) } } });
        }
        await tx.quiz.update({ where: { id: q.id }, data: { description: describe(q.description, 5, 17) } });
      },
      { timeout: 60_000 },
    );
    console.log(`✓ ${s.title}: 17 soru, 10 sonuç`);
    n++;
  }
  for (const s of BILGI) {
    const old = 16 - s.questions.length;
    const q = await load(s.title, "TRIVIA");
    if (!ready(q, s.title, 3, old)) continue;
    await prisma.$transaction(
      async (tx) => {
        const levels = [
          ...q.results.map((r, i) => ({ min: BILGI_ESKI[i], id: r.id as string | null, title: r.title, description: r.description })),
          ...s.results.map(([title, description], i) => ({ min: BILGI_YENI[i], id: null, title, description })),
        ].sort((a, b) => a.min - b.min);
        for (const [sort, l] of levels.entries()) {
          if (l.id) await tx.quizResult.update({ where: { id: l.id }, data: { minScore: l.min, sort } });
          else await tx.quizResult.create({ data: { quizId: q.id, title: l.title, description: l.description, minScore: l.min, sort } });
        }
        for (const [i, [text, answers]] of s.questions.entries()) {
          const list = shuffle(answers.map((t, j) => ({ text: t, correct: j === 0 })));
          await tx.question.create({ data: { quizId: q.id, text, sort: old + i, answers: { create: list.map((a, j) => ({ ...a, sort: j })) } } });
        }
        await tx.quiz.update({ where: { id: q.id }, data: { description: describe(q.description, old, 16) } });
      },
      { timeout: 60_000 },
    );
    console.log(`✓ ${s.title}: 16 soru, 10 sonuç`);
    n++;
  }
  console.log(n ? `\nBitti: ${n} test genişletildi.` : "\nGenişletilecek test kalmamış.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
