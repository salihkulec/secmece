import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

// Onay bekleyen ya da reddedilen resmin yerine gösterilen nötr çizim
const placeholder = (rejected: boolean) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
<rect width="400" height="400" fill="#1e2542"/><path d="M0 0h200v400H0z" fill="#ff4d5e" opacity=".22"/><path d="M200 0h200v400H200z" fill="#2b50ff" opacity=".28"/>
<circle cx="200" cy="200" r="58" fill="#ffd23f" stroke="#10131f" stroke-width="8"/>
${rejected ? '<path d="M178 178l44 44M222 178l-44 44" stroke="#10131f" stroke-width="12" stroke-linecap="round"/>' : '<path d="M200 168v34l22 14" fill="none" stroke="#10131f" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'}
</svg>`;

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const img = await prisma.image.findUnique({ where: { id } });
  if (!img) return new Response("Bulunamadı", { status: 404 });

  const hidden = img.status === "pending" || img.status === "rejected";
  if (hidden) {
    const user = await getUser();
    const allowed = !!user && (user.isAdmin || (img.status === "pending" && user.id === img.uploaderId));
    if (!allowed) {
      return new Response(placeholder(img.status === "rejected"), {
        headers: { "Content-Type": "image/svg+xml", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
      });
    }
  }
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.mime,
      "Cache-Control": hidden ? "private, no-store" : "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
