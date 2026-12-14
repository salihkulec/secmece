import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { ago } from "@/lib/time";
import { NotifyIcon } from "@/components/NotifyBell";
import { ClearNotifications } from "@/components/ClearNotifications";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bildirimler" };

export default async function NotificationsPage() {
  const user = await getUser();
  if (!user) redirect("/giris?next=/bildirimler");
  const list = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, type: true, text: true, link: true, read: true, createdAt: true, actor: { select: { username: true, avatarId: true } } },
  });
  // sayfayı açınca hepsi okunmuş sayılır
  if (list.some((n) => !n.read)) await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });

  return (
    <section className="wrap srch" style={{ maxWidth: 760 }}>
      <h1>Bildirimler</h1>
      {list.length ? (
        <>
          <ul className="nb-list nb-page">
            {list.map((n) => (
              <li key={n.id} className={n.read ? undefined : "new"}>
                <Link href={n.link}>
                  <NotifyIcon n={{ ...n, createdAt: n.createdAt.toISOString() }} />
                  <span>
                    {n.text}
                    <small>{ago(n.createdAt)}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <ClearNotifications />
        </>
      ) : (
        <p className="muted">Henüz bildirim yok. Turnuvana yorum ya da beğeni geldiğinde, şablonunla tier list yapıldığında, oyunların belli oynanma sayılarına ulaştığında ve seviye atladığında burada görürsün.</p>
      )}
    </section>
  );
}
