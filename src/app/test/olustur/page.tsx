import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/bracket";
import { QuizBuilder } from "@/components/QuizBuilder";
import { GameTypeSwitch } from "@/components/GameTypeSwitch";

export const dynamic = "force-dynamic";
export const metadata = { title: "Oyun oluştur" };

export default async function CreateQuizPage() {
  if (!(await getUser())) redirect("/giris?next=/test/olustur");
  return (
    <section className="wrap">
      <GameTypeSwitch active="test" />
      <QuizBuilder categories={CATEGORIES} />
    </section>
  );
}
