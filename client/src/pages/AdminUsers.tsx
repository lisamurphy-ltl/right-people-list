import { useMemo, useState } from "react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

const BG = "oklch(0.13 0.012 260)";
const CARD = "oklch(0.18 0.012 260)";
const LINE = "1px solid oklch(0.26 0.012 260)";
const TEXT = "oklch(0.95 0.005 260)";
const MUTED = "oklch(0.70 0.008 260)";
const GOLD = "oklch(0.78 0.18 85)";
const FONT = "Archivo, sans-serif";

const PLAN_NAMES: Record<string, string> = { free: "Complimentary", pro: "Pro", pro_plus: "Pro+", agency: "Agency" };
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const formatDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const formatDateTime = (d: Date) =>
  d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

function Message({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 px-4 text-center" style={{ background: BG, color: TEXT }}>
      {children}
    </main>
  );
}

export default function AdminUsers() {
  const { user, loading } = useAuth();
  const [search, setSearch] = useState("");
  const isAdmin = user?.role === "admin";
  const { data, isLoading, error } = trpc.admin.users.useQuery(undefined, { enabled: isAdmin, retry: false });

  const rows = useMemo(
    () =>
      (data ?? []).map(u => {
        // Before activity tracking began, their last login is the best we have.
        const lastActive = u.lastActiveAt && u.lastActiveAt > u.lastSignedIn ? u.lastActiveAt : u.lastSignedIn;
        return { ...u, lastActive };
      }),
    [data]
  );
  const term = search.trim().toLowerCase();
  const shown = term ? rows.filter(u => `${u.name ?? ""} ${u.email}`.toLowerCase().includes(term)) : rows;
  const since = Date.now() - WEEK_MS;

  if (loading) return <Message><p role="status">Loading...</p></Message>;
  if (!user) {
    return (
      <Message>
        <h1 className="text-2xl font-bold">Log in to see this page</h1>
        <a href={getLoginUrl()} className="px-6 py-3 rounded font-bold" style={{ background: GOLD, color: BG }}>Log In</a>
      </Message>
    );
  }
  if (!isAdmin || error?.data?.code === "FORBIDDEN") {
    return (
      <Message>
        <h1 className="text-2xl font-bold">This page is private</h1>
        <a href="/dashboard" style={{ color: GOLD }}>Go to your dashboard</a>
      </Message>
    );
  }

  const stats = [
    { label: "Total users", value: rows.length },
    { label: "New in 7 days", value: rows.filter(u => u.createdAt.getTime() >= since).length },
    { label: "Active in 7 days", value: rows.filter(u => u.lastActive.getTime() >= since).length },
    { label: "On a paid plan", value: rows.filter(u => u.plan && u.plan !== "free" && u.status === "active").length },
  ];

  return (
    <div className="min-h-screen" style={{ background: BG, color: TEXT }}>
      <header className="flex items-center justify-between px-6 py-4" style={{ borderBottom: LINE }}>
        <a href="/" style={{ fontFamily: FONT, fontWeight: 800 }}>
          The <span className="text-chrome-gold">Right-People List</span>
        </a>
        <a href="/dashboard" className="text-sm font-semibold" style={{ color: GOLD }}>Dashboard</a>
      </header>
      <main className="container py-8">
        <h1 className="text-3xl mb-6" style={{ fontFamily: FONT, fontWeight: 800 }}>Users</h1>
        {isLoading && <p role="status">Loading users...</p>}
        {error && <p role="alert" style={{ color: "oklch(0.72 0.17 25)" }}>The user list couldn't load. Please refresh the page.</p>}
        {data && (
          <>
            <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {stats.map(s => (
                <div key={s.label} className="p-4 rounded-lg" style={{ background: CARD, border: LINE }}>
                  <dt className="text-sm" style={{ color: MUTED }}>{s.label}</dt>
                  <dd className="text-2xl" style={{ fontFamily: FONT, fontWeight: 800 }}>{s.value}</dd>
                </div>
              ))}
            </dl>
            <input
              type="search"
              aria-label="Search by name or email"
              placeholder="Search by name or email"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full md:w-80 mb-4 px-4 py-2 rounded"
              style={{ background: "oklch(0.22 0.014 260)", border: LINE, color: TEXT }}
            />
            <div className="overflow-x-auto rounded-lg" style={{ background: CARD, border: LINE }}>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr style={{ color: MUTED, borderBottom: LINE }}>
                    {["Name", "Email", "Signed up", "Last active", "Plan"].map(h => (
                      <th key={h} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">{h}</th>
                    ))}
                    <th scope="col" className="px-4 py-3 font-semibold whitespace-nowrap text-right">Leads used</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map(u => (
                    <tr key={u.id} style={{ borderBottom: LINE }}>
                      <td className="px-4 py-3">{u.name || "Not given"}</td>
                      <td className="px-4 py-3">{u.email}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(u.lastActive)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{PLAN_NAMES[u.plan ?? "free"]}</td>
                      <td className="px-4 py-3 text-right">{u.leadsUsed ?? 0}</td>
                    </tr>
                  ))}
                  {shown.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-6 text-center" style={{ color: MUTED }}>{term ? "No one matches that search." : "No users yet."}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
