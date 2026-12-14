import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { ensureHandle } from "@/lib/profile";

export const dynamic = "force-dynamic";

// Eski adres: profil artık /u/<adres> sayfasında
export default async function ProfileRedirect() {
  const user = await getUser();
  if (!user) redirect("/giris?next=/profil");
  redirect(`/u/${await ensureHandle(user)}`);
}
