"use client";
import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Award, BookOpen, CreditCard, Flag, LayoutGrid, LogOut, MessageSquare, RefreshCw, Search, ShieldCheck, Star, Users,
} from "lucide-react";

const ADMIN_EMAIL = "iamsahidofficial99@gmail.com";

const api = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json" },
    body: options.body && JSON.stringify(options.body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || "Request failed"), { status: res.status });
  return data;
};

// Mongo ids carry their creation time, so rows without a date field still sort and show one.
const when = (row, key) => {
  const v = row[key] ?? row.createdAt ?? row.created_at;
  return v ? new Date(v) : new Date(parseInt(String(row._id).slice(0, 8), 16) * 1000);
};
const day = (d) => d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const money = (n) => `$${(Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fullName = (u) => [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username || "—";
const courseStatus = (c) => {
  const s = String(c.status || (c.approved ? "approved" : "pending")).toLowerCase();
  return s[0].toUpperCase() + s.slice(1);
};
const isPaid = (o) => ["success", "paid", "succeeded", "completed"].includes(String(o.status).toLowerCase());

const TONES = {
  good: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warn: "bg-amber-50 text-amber-700 ring-amber-200",
  bad: "bg-red-50 text-red-700 ring-red-200",
  plain: "bg-slate-100 text-slate-600 ring-slate-200",
};
const toneOf = (s) => {
  const v = String(s).toLowerCase();
  if (["success", "paid", "succeeded", "completed", "approved", "active", "resolved"].includes(v)) return "good";
  if (["pending", "open", "processing"].includes(v)) return "warn";
  if (["failed", "rejected", "blocked", "canceled", "cancelled"].includes(v)) return "bad";
  return "plain";
};
const Badge = ({ children }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[toneOf(children)]}`}>
    {children}
  </span>
);

/* ---------------------------------- Login --------------------------------- */

function Login({ onDone }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  const send = async (e) => {
    e?.preventDefault();
    setError("");
    if (email.trim().toLowerCase() !== ADMIN_EMAIL) return setError("This email is not allowed to access the admin panel.");
    setBusy(true);
    try {
      await api("/api/admin/auth", { method: "POST", body: { action: "send", email } });
      setStep("code");
      setNote(`We sent a 6-digit code to ${email.trim()}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6 digits from the email.");
    setBusy(true);
    try {
      await api("/api/admin/auth", { method: "POST", body: { action: "verify", email, code } });
      onDone();
    } catch (err) {
      setError(err.message);
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const field = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 outline-none transition focus:border-[#135276] focus:ring-4 focus:ring-[#135276]/10";

  return (
    <main className="relative z-10 grid min-h-screen place-items-center bg-slate-50 px-5">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#135276] text-white"><ShieldCheck size={18} /></span>
          <span className="text-lg font-semibold tracking-tight text-slate-900">Learnica Admin</span>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.12)]">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {step === "email" ? "Sign in to the admin panel" : "Enter your code"}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {step === "email" ? "Only the owner's email can request a sign-in code." : note}
          </p>

          {step === "email" ? (
            <form onSubmit={send} className="mt-6" noValidate>
              <label htmlFor="admin-email" className="text-sm font-medium text-slate-700">Email</label>
              <input id="admin-email" type="email" autoComplete="email" autoFocus required value={email}
                onChange={(e) => setEmail(e.target.value)} className={field} />
              {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
              <button disabled={busy} className="mt-5 w-full rounded-lg bg-[#135276] py-2.5 text-[15px] font-medium text-white transition hover:bg-[#0f4462] active:scale-[0.99] disabled:opacity-60">
                {busy ? "Sending…" : "Send code"}
              </button>
            </form>
          ) : (
            <form onSubmit={verify} className="mt-6" noValidate>
              <label htmlFor="admin-code" className="text-sm font-medium text-slate-700">Verification code</label>
              <input id="admin-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className={`${field} text-center font-mono text-2xl tracking-[0.5em]`} />
              {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
              <button disabled={busy} className="mt-5 w-full rounded-lg bg-[#135276] py-2.5 text-[15px] font-medium text-white transition hover:bg-[#0f4462] active:scale-[0.99] disabled:opacity-60">
                {busy ? "Checking…" : "Verify and sign in"}
              </button>
              <div className="mt-4 flex justify-between text-sm">
                <button type="button" onClick={() => { setStep("email"); setError(""); setCode(""); }} className="text-slate-500 hover:text-slate-900">Change email</button>
                <button type="button" disabled={busy} onClick={send} className="font-medium text-[#135276] hover:underline">Resend code</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

/* --------------------------------- Table ---------------------------------- */

function Table({ rows, columns, empty = "Nothing here yet." }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium uppercase tracking-wide text-slate-500">
          <tr>{columns.map((c) => <th key={c.label} className="px-4 py-3 font-medium">{c.label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} className="px-4 py-14 text-center text-slate-400">{empty}</td></tr>
          )}
          {rows.map((r) => (
            <tr key={r._id} className="transition-colors hover:bg-slate-50/70">
              {columns.map((c) => <td key={c.label} className="px-4 py-3 align-middle text-slate-700">{c.render(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Select = ({ value, onChange, options, label }) => (
  <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-[#135276]">
    {options.map((o) => <option key={o}>{o}</option>)}
  </select>
);

const Person = ({ name, email, photo }) => (
  <div className="flex items-center gap-3">
    {photo ? <img src={photo} alt="" className="h-8 w-8 rounded-full object-cover" />
      : <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-500">{(name || email || "?")[0].toUpperCase()}</span>}
    <div className="min-w-0">
      <p className="truncate font-medium text-slate-900">{name}</p>
      <p className="truncate text-xs text-slate-500">{email}</p>
    </div>
  </div>
);

/* ------------------------------- Dashboard -------------------------------- */

const NAV = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "users", label: "Users", icon: Users },
  { id: "transactions", label: "Transactions", icon: CreditCard },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "feedback", label: "Feedback", icon: MessageSquare },
  { id: "reports", label: "Reports", icon: Flag },
  { id: "certificates", label: "Certificates", icon: Award },
];

function Dashboard({ onLogout }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("overview");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setData(await api("/api/admin/data"));
      setError("");
    } catch (err) {
      if (err.status === 401) return onLogout();
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (type, id, value) => {
    try {
      await api("/api/admin/data", { method: "PATCH", body: { type, id, value } });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const logout = async () => {
    await api("/api/admin/auth", { method: "DELETE" }).catch(() => {});
    onLogout();
  };

  const d = data || { users: [], orders: [], courses: [], reviews: [], issues: [], concepts: [] };
  const userByEmail = useMemo(() => Object.fromEntries(d.users.map((u) => [u.email, u])), [d.users]);
  const courseById = useMemo(() => Object.fromEntries(d.courses.map((c) => [String(c._id), c])), [d.courses]);
  const paid = d.orders.filter(isPaid);
  const revenue = paid.reduce((s, o) => s + (Number(o.finalAmount) || 0), 0);
  const certificates = d.orders.filter((o) => Number(o.progress) >= 100);
  const openIssues = d.issues.filter((i) => !i.resolved);
  const pendingCourses = d.courses.filter((c) => courseStatus(c) === "Pending");
  const avgRating = d.reviews.length ? d.reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / d.reviews.length : 0;

  const revenueSeries = useMemo(() => {
    const days = [...Array(30)].map((_, i) => {
      const t = new Date();
      t.setHours(0, 0, 0, 0);
      t.setDate(t.getDate() - (29 - i));
      return { key: t.toDateString(), label: t.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }), revenue: 0 };
    });
    const index = Object.fromEntries(days.map((x) => [x.key, x]));
    paid.forEach((o) => { const x = index[when(o, "createdAt").toDateString()]; if (x) x.revenue += Number(o.finalAmount) || 0; });
    return days;
  }, [d.orders]); // eslint-disable-line react-hooks/exhaustive-deps

  const match = (row) => !query || JSON.stringify(row).toLowerCase().includes(query.toLowerCase());
  const counts = { users: d.users.length, transactions: d.orders.length, courses: pendingCourses.length, feedback: d.reviews.length, reports: openIssues.length, certificates: certificates.length };

  const kpis = [
    { label: "Revenue", value: money(revenue), sub: `${paid.length} paid orders` },
    { label: "Users", value: d.users.length, sub: `${d.users.filter((u) => u.role === "teacher").length} teachers` },
    { label: "Courses", value: d.courses.length, sub: `${pendingCourses.length} waiting for review` },
    { label: "Open reports", value: openIssues.length, sub: `${d.issues.length} total` },
    { label: "Average rating", value: avgRating ? avgRating.toFixed(1) : "—", sub: `${d.reviews.length} reviews` },
    { label: "Certificates", value: certificates.length, sub: "courses completed" },
  ];

  const ordersTable = (rows) => (
    <Table rows={rows} empty="No transactions yet." columns={[
      { label: "Student", render: (o) => <Person name={fullName(userByEmail[o.email] || {})} email={o.email} photo={userByEmail[o.email]?.photo} /> },
      { label: "Course", render: (o) => <span className="line-clamp-1 max-w-[260px]">{o.title || courseById[o.courseId]?.name || "—"}</span> },
      { label: "Amount", render: (o) => <span className="font-medium tabular-nums text-slate-900">{money(o.finalAmount)}</span> },
      { label: "Type", render: (o) => <span className="capitalize">{o.type || "—"}</span> },
      { label: "Status", render: (o) => <Badge>{o.status || "unknown"}</Badge> },
      { label: "Date", render: (o) => <span className="tabular-nums text-slate-500">{day(when(o, "createdAt"))}</span> },
    ]} />
  );

  const sections = {
    overview: (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">{k.label}</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">{k.value}</p>
              <p className="mt-1 text-xs text-slate-400">{k.sub}</p>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Revenue, last 30 days</h2>
            <p className="text-sm tabular-nums text-slate-500">{money(revenueSeries.reduce((s, x) => s + x.revenue, 0))}</p>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries} margin={{ left: -12, right: 8, top: 4 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#135276" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#135276" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} tickLine={false} axisLine={false} interval={4} />
                <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(v) => money(v)} contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" stroke="#135276" strokeWidth={2} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Latest transactions</h2>
          {ordersTable(d.orders.slice(0, 6))}
        </div>
      </div>
    ),

    users: (
      <Table rows={d.users.filter(match)} empty="No users found." columns={[
        { label: "User", render: (u) => <Person name={fullName(u)} email={u.email} photo={u.photo} /> },
        { label: "Role", render: (u) => <span className="capitalize">{u.mainRole || u.role || "—"}</span> },
        { label: "Courses bought", render: (u) => <span className="tabular-nums">{d.orders.filter((o) => o.email === u.email && isPaid(o)).length}</span> },
        { label: "Joined", render: (u) => <span className="tabular-nums text-slate-500">{day(when(u, "createdAt"))}</span> },
        { label: "Status", render: (u) => <Badge>{u.status || "active"}</Badge> },
        { label: "", render: (u) => u.email === ADMIN_EMAIL ? null : (
          <button onClick={() => act("user-status", u._id, u.status === "blocked" ? "active" : "blocked")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition active:scale-95 ${u.status === "blocked" ? "text-slate-700 ring-slate-300 hover:bg-slate-50" : "text-red-600 ring-red-200 hover:bg-red-50"}`}>
            {u.status === "blocked" ? "Unblock" : "Block"}
          </button>
        ) },
      ]} />
    ),

    transactions: ordersTable(d.orders.filter(match)),

    courses: (
      <Table rows={d.courses.filter(match)} empty="No courses found." columns={[
        { label: "Course", render: (c) => <div><p className="line-clamp-1 max-w-[280px] font-medium text-slate-900">{c.name || c.title}</p><p className="text-xs text-slate-500">{c.category || "—"}</p></div> },
        { label: "Teacher", render: (c) => <Person name={c.author?.name || "—"} email={c.author?.email} photo={c.author?.profile} /> },
        { label: "Price", render: (c) => <span className="tabular-nums">{Number(c.pricing) ? money(c.pricing) : "Free"}</span> },
        { label: "Students", render: (c) => <span className="tabular-nums">{d.orders.filter((o) => String(o.courseId) === String(c._id) && isPaid(o)).length}</span> },
        { label: "Status", render: (c) => <Badge>{courseStatus(c)}</Badge> },
        { label: "Change", render: (c) => <Select label={`Status of ${c.name || c.title}`} value={courseStatus(c)} options={["Pending", "Approved", "Rejected"]} onChange={(v) => act("course-status", c._id, v)} /> },
      ]} />
    ),

    feedback: (
      <Table rows={d.reviews.filter(match)} empty="No reviews yet." columns={[
        { label: "Reviewer", render: (r) => <Person name={fullName(userByEmail[r.reviewerEmail] || {})} email={r.reviewerEmail} photo={userByEmail[r.reviewerEmail]?.photo} /> },
        { label: "Course", render: (r) => <span className="line-clamp-1 max-w-[200px]">{courseById[r.courseId]?.name || "—"}</span> },
        { label: "Rating", render: (r) => <span className="inline-flex items-center gap-1 tabular-nums"><Star size={14} className="fill-amber-400 text-amber-400" />{r.rating ?? "—"}</span> },
        { label: "Review", render: (r) => <p className="line-clamp-2 max-w-[340px] text-slate-600">{r.review_text || "—"}</p> },
        { label: "Date", render: (r) => <span className="tabular-nums text-slate-500">{day(when(r, "created_at"))}</span> },
        { label: "", render: (r) => <button onClick={() => confirm("Delete this review?") && act("review-delete", r._id)} className="rounded-md px-2.5 py-1 text-xs font-medium text-red-600 ring-1 ring-inset ring-red-200 transition hover:bg-red-50 active:scale-95">Delete</button> },
      ]} />
    ),

    reports: (
      <div className="space-y-8">
        <Table rows={d.issues.filter(match)} empty="No reports from students." columns={[
          { label: "Student", render: (i) => <Person name={i.studentName} email={i.studentEmail} /> },
          { label: "Topic", render: (i) => <span className="capitalize">{i.selectedOption}</span> },
          { label: "Message", render: (i) => <p className="line-clamp-2 max-w-[360px] text-slate-600">{i.issueText}</p> },
          { label: "Date", render: (i) => <span className="tabular-nums text-slate-500">{day(when(i, "createdAt"))}</span> },
          { label: "Status", render: (i) => <Badge>{i.resolved ? "Resolved" : "Open"}</Badge> },
          { label: "", render: (i) => <button onClick={() => act("issue-resolve", i._id, !i.resolved)} className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50 active:scale-95">{i.resolved ? "Reopen" : "Mark resolved"}</button> },
        ]} />
        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Custom course requests</h2>
          <Table rows={d.concepts.filter(match)} empty="No custom course requests." columns={[
            { label: "Topic", render: (c) => <span className="line-clamp-1 max-w-[320px] font-medium text-slate-900">{c.topic || c.title || c.name || "—"}</span> },
            { label: "Requested by", render: (c) => c.email || c.userEmail || c.studentEmail || "—" },
            { label: "Date", render: (c) => <span className="tabular-nums text-slate-500">{day(when(c, "createdAt"))}</span> },
            { label: "Status", render: (c) => <Badge>{c.status || "Pending"}</Badge> },
          ]} />
        </div>
      </div>
    ),

    certificates: (
      <Table rows={certificates.filter(match)} empty="No student has finished a course yet." columns={[
        { label: "Student", render: (o) => <Person name={fullName(userByEmail[o.email] || {})} email={o.email} photo={userByEmail[o.email]?.photo} /> },
        { label: "Course", render: (o) => <span className="line-clamp-1 max-w-[320px]">{o.title || courseById[o.courseId]?.name}</span> },
        { label: "Teacher", render: (o) => courseById[o.courseId]?.author?.name || "—" },
        { label: "Enrolled", render: (o) => <span className="tabular-nums text-slate-500">{day(when(o, "createdAt"))}</span> },
        { label: "Status", render: () => <Badge>Completed</Badge> },
      ]} />
    ),
  };

  const current = NAV.find((n) => n.id === tab);

  return (
    <div className="relative z-10 flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#135276] text-white"><ShieldCheck size={16} /></span>
          <span className="font-semibold tracking-tight">Learnica Admin</span>
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => { setTab(id); setQuery(""); }} aria-current={tab === id ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${tab === id ? "bg-[#135276]/[0.07] text-[#135276]" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
              <Icon size={17} strokeWidth={1.9} />
              <span className="flex-1 text-left">{label}</span>
              {counts[id] > 0 && <span className="text-xs tabular-nums text-slate-400">{counts[id]}</span>}
            </button>
          ))}
        </nav>
        <div className="border-t border-slate-200 p-3">
          <p className="truncate px-3 pb-2 text-xs text-slate-500">{ADMIN_EMAIL}</p>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
            <LogOut size={17} strokeWidth={1.9} /> Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/85 backdrop-blur">
          <div className="flex items-center gap-3 px-5 py-3.5 md:px-8">
            <select aria-label="Section" value={tab} onChange={(e) => { setTab(e.target.value); setQuery(""); }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium md:hidden">
              {NAV.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
            </select>
            <h1 className="hidden text-lg font-semibold tracking-tight md:block">{current.label}</h1>
            <div className="ml-auto flex items-center gap-2">
              {tab !== "overview" && (
                <label className="relative">
                  <span className="sr-only">Search {current.label}</span>
                  <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search"
                    className="w-40 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none transition focus:border-[#135276] focus:ring-4 focus:ring-[#135276]/10 sm:w-64" />
                </label>
              )}
              <button onClick={load} aria-label="Refresh" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 active:scale-95">
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              </button>
              <button onClick={logout} aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 md:hidden">
                <LogOut size={15} />
              </button>
            </div>
          </div>
        </header>

        <div className="px-5 py-6 md:px-8">
          {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">{error}</p>}
          {data ? sections[tab] : <div className="h-64 animate-pulse rounded-xl bg-slate-200/60" />}
        </div>
      </main>
    </div>
  );
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(null);
  useEffect(() => {
    api("/api/admin/auth").then((r) => setAuthed(r.authenticated)).catch(() => setAuthed(false));
  }, []);

  if (authed === null) return <div className="relative z-10 min-h-screen bg-slate-50" />;
  return authed ? <Dashboard onLogout={() => setAuthed(false)} /> : <Login onDone={() => setAuthed(true)} />;
}
