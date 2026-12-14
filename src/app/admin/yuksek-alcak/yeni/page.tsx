import Link from "next/link";
import { notFound } from "next/navigation";
import { getUser } from "@/lib/auth";
import { HLForm } from "@/components/HLForm";

export const metadata = { title: "Yeni tür · Admin" };

export default async function NewHLPage() {
  const user = await getUser();
  if (!user?.isAdmin) notFound();
  return (
    <section className="wrap adm">
      <div className="crumb">
        <Link href="/admin?bolum=yuksek-alcak">Admin paneli</Link>
        <span>›</span>
        <span>Yeni Yüksek mi Alçak mı türü</span>
      </div>
      <h1>Yeni tür</h1>
      <HLForm />
    </section>
  );
}
