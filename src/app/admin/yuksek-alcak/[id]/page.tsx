import Link from "next/link";
import { notFound } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getHLGame } from "@/lib/hlQueries";
import { HLForm } from "@/components/HLForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Türü düzenle · Admin" };

export default async function EditHLPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user?.isAdmin) notFound();
  const g = await getHLGame(id);
  if (!g) notFound();
  const { updatedAt: _u, ...initial } = g;
  return (
    <section className="wrap adm">
      <div className="crumb">
        <Link href="/admin?bolum=yuksek-alcak">Admin paneli</Link>
        <span>›</span>
        <span>{g.label}</span>
      </div>
      <h1>
        {g.emoji} {g.label}
      </h1>
      <p className="muted" style={{ margin: 0 }}>
        <Link href={`/yuksek-alcak?tur=${g.slug}`}>Oyunda aç</Link>
      </p>
      <HLForm initial={initial} />
    </section>
  );
}
