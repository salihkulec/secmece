import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/bracket";
import { CreateForm } from "@/components/CreateForm";
import { GameTypeSwitch } from "@/components/GameTypeSwitch";

export const dynamic = "force-dynamic";
export const metadata = { title: "Oyun oluştur" };

export default async function CreatePage() {
  if (!(await getUser())) redirect("/giris?next=/olustur");
  return (
    <section className="wrap">
      <GameTypeSwitch active="turnuva" />
      <CreateForm categories={CATEGORIES} />
    </section>
  );
}
