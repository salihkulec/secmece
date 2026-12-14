import { redirect } from "next/navigation";

// Eski adres: sıralama artık turnuva sayfasında
export default async function OldRank({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/t/${(await params).id}`);
}
