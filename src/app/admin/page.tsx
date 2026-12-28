import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { ago } from "@/lib/time";
import { DeleteButton } from "@/components/DeleteButton";
import { ReportActions, UserActions } from "@/components/AdminActions";
import { TARGET_NAME, type ReportTarget } from "@/lib/reports";
import { istanbulDay, levelInfo } from "@/lib/level";
import { siteStats } from "@/lib/stats";
import { ImageReview, type PendingImage } from "@/components/ImageReview";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin paneli" };

const SECTIONS = [
  ["turnuvalar", "Turnuvalar"],
  ["testler", "Testler"],
  ["tierlist", "Tier listler"],
  ["yuksek-alcak", "Yüksek mi Alçak mı"],
  ["sikayetler", "Şikayetler"],
  ["kullanicilar", "Kullanıcılar"],
  ["resimler", "Resim onayı"],
  ["istatistik", "Ziyaretçiler"],
] as const;
type Sec = (typeof SECTIONS)[number][0];

type Row = { id: string; title: string; meta: string; open?: string; edit?: string; del?: string; actions?: React.ReactNode; flag?: string };

const TAKE = 50;
const by = (a: { username: string } | null) => a?.username ?? "Seçmece seçkisi";

async function rows(sec: Sec, q: string, meId: string): Promise<Row[]> {
  if (sec === "resimler" || sec === "istatistik") return []; // kendi bölümleri var
  if (sec === "sikayetler") return reportRows();
  if (sec === "kullanicilar") return userRows(q, meId);
  const where = q ? { title: { contains: q, mode: "insensitive" as const } } : {};
  if (sec === "turnuvalar") {
    const list = await prisma.tournament.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: TAKE,
      select: { id: true, title: true, createdAt: true, playCount: true, author: { select: { username: true } }, _count: { select: { items: true } } },
    });
    return list.map((t) => ({
      id: t.id,
      title: t.title,
      meta: `${by(t.author)} · ${t._count.items} seçenek · ${t.playCount} oynanma · ${ago(t.createdAt)}`,
      open: `/t/${t.id}`,
      edit: `/t/${t.id}/duzenle`,
      del: `/api/tournaments/${t.id}`,
    }));
  }
  if (sec === "testler") {
    const list = await prisma.quiz.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: TAKE,
      select: { id: true, title: true, type: true, createdAt: true, playCount: true, author: { select: { username: true } }, _count: { select: { questions: true } } },
    });
    return list.map((x) => ({
      id: x.id,
      title: x.title,
      meta: `${by(x.author)} · ${x.type === "TRIVIA" ? "Bilgi" : "Kişilik"} testi · ${x._count.questions} soru · ${x.playCount} oynanma · ${ago(x.createdAt)}`,
      open: `/test/${x.id}`,
      edit: `/test/${x.id}/duzenle`,
      del: `/api/quizzes/${x.id}`,
    }));
  }
  if (sec === "tierlist") {
    const list = await prisma.tierTemplate.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: TAKE,
      select: { id: true, title: true, createdAt: true, rankingCount: true, author: { select: { username: true } }, _count: { select: { items: true } } },
    });
    return list.map((t) => ({
      id: t.id,
      title: t.title,
      meta: `${by(t.author)} · ${t._count.items} resim · ${t.rankingCount} kayıtlı liste · ${ago(t.createdAt)}`,
      open: `/tierlist/${t.id}`,
      edit: `/tierlist/${t.id}/duzenle`,
      del: `/api/tierlists/${t.id}`,
    }));
  }
  const list = await prisma.hLGame.findMany({
    where: q ? { label: { contains: q, mode: "insensitive" } } : {},
    orderBy: [{ sort: "asc" }, { createdAt: "asc" }],
  });
  return list.map((g) => ({
    id: g.id,
    title: `${g.emoji ? `${g.emoji} ` : ""}${g.label}`,
    meta: `${Array.isArray(g.items) ? g.items.length : 0} seçenek · sıra ${g.sort} · ?tur=${g.slug} · güncellendi ${ago(g.updatedAt)}`,
    open: `/yuksek-alcak?tur=${g.slug}`,
    edit: `/admin/yuksek-alcak/${g.id}`,
    del: `/api/hl/${g.id}`,
  }));
}

/** Açık şikayetler: aynı hedefe gelenler tek satırda */
async function reportRows(): Promise<Row[]> {
  const open = await prisma.report.findMany({
    where: { status: "open" },
    orderBy: { createdAt: "desc" },
    take: 300,
    include: { reporter: { select: { username: true } } },
  });
  const groups = new Map<string, typeof open>();
  for (const r of open) {
    const k = `${r.targetType}:${r.targetId}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const ids = (t: string) => [...new Set(open.filter((r) => r.targetType === t).map((r) => r.targetId))];
  const [tours, quizzes, tiers, comments, users] = await Promise.all([
    prisma.tournament.findMany({ where: { id: { in: ids("tournament") } }, select: { id: true, title: true } }),
    prisma.quiz.findMany({ where: { id: { in: ids("quiz") } }, select: { id: true, title: true } }),
    prisma.tierTemplate.findMany({ where: { id: { in: ids("tierlist") } }, select: { id: true, title: true } }),
    prisma.comment.findMany({ where: { id: { in: ids("comment") } }, select: { id: true, body: true, tournamentId: true, user: { select: { username: true } } } }),
    prisma.user.findMany({ where: { id: { in: ids("user") } }, select: { id: true, username: true, handle: true } }),
  ]);
  const info = (t: string, id: string): { title: string; open?: string } | null => {
    if (t === "tournament") { const x = tours.find((y) => y.id === id); return x ? { title: x.title, open: `/t/${id}` } : null; }
    if (t === "quiz") { const x = quizzes.find((y) => y.id === id); return x ? { title: x.title, open: `/test/${id}` } : null; }
    if (t === "tierlist") { const x = tiers.find((y) => y.id === id); return x ? { title: x.title, open: `/tierlist/${id}` } : null; }
    if (t === "comment") { const x = comments.find((y) => y.id === id); return x ? { title: `${x.user.username}: "${x.body.slice(0, 90)}"`, open: `/t/${x.tournamentId}#yorumlar` } : null; }
    const x = users.find((y) => y.id === id);
    return x ? { title: x.username, open: x.handle ? `/u/${x.handle}` : undefined } : null;
  };
  return [...groups.values()].map((g) => {
    const r = g[0];
    const t = r.targetType as ReportTarget;
    const target = info(t, r.targetId);
    const reasons = [...new Set(g.map((x) => x.reason))].join(", ");
    const notes = g.filter((x) => x.note).map((x) => `"${x.note}"`).slice(0, 2).join(" ");
    return {
      id: r.id,
      title: `${TARGET_NAME[t] ?? t} · ${target?.title ?? "(silinmiş)"}`,
      open: target?.open,
      flag: g.length > 1 ? `${g.length} şikayet` : undefined,
      meta: `${reasons}${notes ? ` · ${notes}` : ""} · ${g.map((x) => x.reporter?.username ?? "silinmiş hesap").slice(0, 3).join(", ")} · ${ago(r.createdAt)}`,
      actions: <ReportActions reportId={r.id} targetType={t} targetId={r.targetId} exists={!!target} />,
    };
  });
}

async function userRows(q: string, meId: string): Promise<Row[]> {
  const list = await prisma.user.findMany({
    where: q ? { OR: [{ username: { contains: q, mode: "insensitive" } }, { handle: { contains: q, mode: "insensitive" } }] } : {},
    orderBy: { createdAt: "desc" },
    take: TAKE,
    select: {
      id: true,
      username: true,
      handle: true,
      xp: true,
      isAdmin: true,
      bannedAt: true,
      banReason: true,
      createdAt: true,
      _count: { select: { tournaments: true, quizzes: true, tierLists: true, comments: true } },
    },
  });
  return list.map((u) => ({
    id: u.id,
    title: u.username,
    open: u.handle ? `/u/${u.handle}` : undefined,
    flag: u.bannedAt ? `Askıda${u.banReason ? `: ${u.banReason}` : ""}` : u.isAdmin ? "Admin" : undefined,
    meta: `${u.handle ? `@${u.handle} · ` : ""}Seviye ${levelInfo(u.xp).level} · ${u._count.tournaments} turnuva, ${u._count.quizzes} test, ${u._count.tierLists} tier list, ${u._count.comments} yorum · katıldı ${ago(u.createdAt)}`,
    actions: <UserActions userId={u.id} isAdmin={u.isAdmin} banned={!!u.bannedAt} self={u.id === meId} />,
  }));
}

/** Admin onayı bekleyen resimler, en eskiden yeniye */
async function pendingImages(): Promise<PendingImage[]> {
  const title = { select: { title: true } };
  const list = await prisma.image.findMany({
    where: { status: "pending" },
    orderBy: { createdAt: "asc" },
    take: 60,
    select: {
      id: true,
      uploaderId: true,
      createdAt: true,
      user: { select: { username: true } },
      item: { select: { name: true, tournament: title } },
      tierItem: { select: { name: true, template: title } },
      tournament: title,
      tierCover: title,
      quizCover: title,
      question: { select: { text: true, quiz: title } },
      quizResult: { select: { title: true, quiz: title } },
    },
  });
  const ids = [...new Set(list.map((x) => x.uploaderId).filter((x): x is string => !!x))];
  const users = new Map((await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, username: true } })).map((u) => [u.id, u.username]));
  return list.map((x) => {
    const [name, where] = x.item
      ? [x.item.name, x.item.tournament.title]
      : x.tierItem
        ? [x.tierItem.name, x.tierItem.template.title]
        : x.question
          ? [x.question.text, x.question.quiz.title]
          : x.quizResult
            ? [x.quizResult.title, x.quizResult.quiz.title]
            : x.user
              ? ["Profil fotoğrafı", x.user.username]
              : ["Kapak", (x.tournament ?? x.tierCover ?? x.quizCover)?.title ?? "Kullanılmıyor"];
    return { id: x.id, name, where, by: `${users.get(x.uploaderId ?? "") ?? "silinmiş hesap"} · ${ago(x.createdAt)}` };
  });
}

async function StatsPanel() {
  const s = await siteStats();
  const max = Math.max(1, ...s.days.map((d) => d.views));
  const today = s.days[s.days.length - 1];
  const n = (x: number) => x.toLocaleString("tr-TR");
  const label = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <div className="st">
      <div className="adm-stats">
        {[
          [n(s.online), "Son 5 dakikada"],
          [n(today.visitors), "Bugünkü ziyaretçi"],
          [n(today.views), "Bugünkü görüntüleme"],
          [n(s.days.reduce((a, d) => a + d.views, 0)), "14 günde görüntüleme"],
        ].map(([v, t]) => (
          <div key={t}>
            <b>{v}</b>
            <span>{t}</span>
          </div>
        ))}
      </div>
      <h3>Son 14 gün</h3>
      <div className="st-chart">
        {s.days.map((d) => (
          <div key={d.day} title={`${label(d.day)}: ${n(d.views)} görüntüleme, ${n(d.visitors)} ziyaretçi`}>
            <small>{d.views ? n(d.views) : ""}</small>
            <i style={{ height: `${(d.views / max) * 100}%` }} />
            <span>{label(d.day)}</span>
          </div>
        ))}
      </div>
      <h3>En çok açılan sayfalar</h3>
      <div className="adm-table">
        {s.top.length ? (
          s.top.map((t) => (
            <div className="adm-row" key={t.path}>
              <div className="t">
                <Link href={t.path}>{t.name}</Link>
              </div>
              <b>{n(t.views)}</b>
            </div>
          ))
        ) : (
          <div className="adm-empty">Henüz ziyaret kaydı yok. Senin (admin) gezintilerin sayılmaz.</div>
        )}
      </div>
      <p className="muted" style={{ fontSize: 13, margin: 0 }}>
        Çerez kullanılmaz ve IP adresi kaydedilmez. Adminlerin gezintisi ve botlar sayılmaz.
      </p>
    </div>
  );
}

type SP = Promise<{ bolum?: string; q?: string }>;

export default async function AdminPage({ searchParams }: { searchParams: SP }) {
  const user = await getUser();
  if (!user?.isAdmin) notFound();
  const sp = await searchParams;
  const sec: Sec = SECTIONS.some(([k]) => k === sp.bolum) ? (sp.bolum as Sec) : "turnuvalar";
  const q = (sp.q ?? "").trim().slice(0, 80);

  const [counts, list, pending] = await Promise.all([
    Promise.all([
      prisma.tournament.count(),
      prisma.quiz.count(),
      prisma.tierTemplate.count(),
      prisma.hLGame.count(),
      prisma.report.count({ where: { status: "open" } }),
      prisma.user.count(),
      prisma.image.count({ where: { status: "pending" } }),
      prisma.dailyVisitor.count({ where: { day: istanbulDay(new Date()) } }),
    ]),
    rows(sec, q, user.id),
    sec === "resimler" ? pendingImages() : Promise.resolve([]),
  ]);
  const alerts = (k: Sec) => k === "sikayetler" || k === "resimler";
  const listed = sec !== "resimler" && sec !== "istatistik";
  const label = SECTIONS.find(([k]) => k === sec)![1];

  return (
    <section className="wrap adm">
      <div>
        <h1>🛡️ Admin paneli</h1>
        <p className="muted" style={{ margin: "6px 0 0" }}>
          Admin olarak her turnuvayı, testi, tier list&apos;i ve Yüksek mi Alçak mı türünü düzenleyip silebilirsin. Silme geri alınamaz.
        </p>
      </div>

      <div className="adm-stats">
        {SECTIONS.map(([k, name], i) => (
          <Link key={k} href={`/admin?bolum=${k}`} className={alerts(k) && counts[i] > 0 ? "alert" : undefined}>
            <b>{counts[i].toLocaleString("tr-TR")}</b>
            <span>{k === "sikayetler" ? "Açık şikayet" : k === "resimler" ? "Onay bekleyen resim" : k === "istatistik" ? "Bugünkü ziyaretçi" : name}</span>
          </Link>
        ))}
      </div>

      <nav className="adm-tabs" aria-label="Bölüm">
        {SECTIONS.map(([k, name], i) => (
          <Link key={k} href={`/admin?bolum=${k}`} className={k === sec ? "on" : undefined} aria-current={k === sec ? "page" : undefined}>
            {name}
            {alerts(k) && counts[i] > 0 && <span className="adm-badge">{counts[i]}</span>}
          </Link>
        ))}
      </nav>

      <div>
        <h2>
          <span>{label}</span>
          {sec === "yuksek-alcak" && (
            <Link className="btn pri" href="/admin/yuksek-alcak/yeni">
              + Yeni tür
            </Link>
          )}
        </h2>
        {listed && sec !== "sikayetler" && <form className="search" action="/admin" method="get" style={{ margin: "10px 0 14px" }}>
          <input type="hidden" name="bolum" value={sec} />
          <input name="q" type="search" defaultValue={q} placeholder={`${label} içinde ara`} aria-label="Ara" />
          <button type="submit">Ara</button>
        </form>}
        {sec === "sikayetler" && <p className="muted" style={{ margin: "6px 0 14px", fontSize: 14 }}>Aynı şeye gelen şikayetler tek satırda toplanır. &quot;Sil&quot; içeriği siler ve şikayeti kapatır.</p>}
        {sec === "istatistik" && <StatsPanel />}
        {sec === "resimler" && (
          <>
            <p className="muted" style={{ margin: "6px 0 14px", fontSize: 14 }}>
              Üyelerin yüklediği resimler burada onaylanana kadar yalnızca yükleyene ve adminlere görünür. Uygun olmayanlara tıklayıp seçimden çıkar, kalanları onayla. En fazla 60 resim gösterilir.
            </p>
            {pending.length ? <ImageReview images={pending} /> : <div className="adm-table"><div className="adm-empty">Onay bekleyen resim yok.</div></div>}
          </>
        )}
        {listed && <div className="adm-table">
          {list.length ? (
            list.map((r) => (
              <div className="adm-row" key={r.id}>
                <div className="t">
                  {r.open ? <Link href={r.open}>{r.title}</Link> : <b>{r.title}</b>}
                  {r.flag && <span className="adm-flag">{r.flag}</span>}
                  <span>{r.meta}</span>
                </div>
                <div className="a">
                  {r.actions ?? (
                    <>
                      {r.edit && (
                        <Link className="btn" href={r.edit}>
                          Düzenle
                        </Link>
                      )}
                      {r.del && <DeleteButton id={r.id} url={r.del} />}
                    </>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="adm-empty">{q ? "Aramana uyan bir şey yok." : "Burada henüz bir şey yok."}</div>
          )}
        </div>}
        {list.length === TAKE && sec !== "yuksek-alcak" && sec !== "sikayetler" && (
          <p className="muted" style={{ fontSize: 13 }}>
            En yeni {TAKE} kayıt gösteriliyor; daha eskileri için ara.
          </p>
        )}
      </div>
    </section>
  );
}
