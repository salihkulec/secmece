import { PartyRoom } from "@/components/PartyRoom";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: P) {
  return { title: `Parti ${(await params).code.toUpperCase()}` };
}

export default async function PartyPage({ params }: P) {
  const { code } = await params;
  const user = await getUser();
  return (
    <section className="wrap pt">
      <PartyRoom code={code.toUpperCase()} defaultName={user?.username.slice(0, 20) ?? ""} />
    </section>
  );
}
