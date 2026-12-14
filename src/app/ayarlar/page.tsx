import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { ensureHandle } from "@/lib/profile";
import { HANDLE_COOLDOWN_DAYS } from "@/lib/socials";
import { SettingsForm } from "@/components/SettingsForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ayarlar" };

export default async function SettingsPage() {
  const user = await getUser();
  if (!user) redirect("/giris?next=/ayarlar");
  const handle = await ensureHandle(user);
  const nextHandleChange = user.handleChangedAt ? new Date(user.handleChangedAt.getTime() + HANDLE_COOLDOWN_DAYS * 864e5) : null;
  return (
    <section className="wrap">
      <SettingsForm
        initial={{
          username: user.username,
          handle,
          bio: user.bio,
          socials: (user.socials as Record<string, string> | null) ?? {},
          isPublic: user.isPublic,
          spoilerBlur: user.spoilerBlur,
          avatarId: user.avatarId,
          nextHandleChange: nextHandleChange && nextHandleChange.getTime() > Date.now() ? nextHandleChange.toISOString() : null,
        }}
      />
    </section>
  );
}
