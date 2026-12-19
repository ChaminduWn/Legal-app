import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import BackupControls from "../../components/admin/BackupPanel.jsx";
import { headerBtn } from "../../components/layout/Header.jsx";
import { getAdminAiAnswers, getAdminOverview, setAdminAiAnswers } from "../../api/admin.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { showToast } from "../../components/ToastHost.jsx";

const TICKS = 50;
const surface = "rounded-2xl border border-slate-200 bg-white shadow-xs";

function StackBar({ rows, label }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <>
      <div
        className="flex h-3 overflow-hidden rounded-full bg-slate-100"
        role="img"
        aria-label={`${label}: ${rows.map((r) => `${r.name} ${r.value}`).join(", ")}`}
      >
        {rows.map((r) => (
          <span
            key={r.name}
            className={r.tone}
            style={{ width: `${total ? (100 * r.value) / total : 0}%` }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-1.5">
            <i className={`inline-block h-2 w-2 rounded-full ${r.tone}`} />
            {r.name}: <b className="font-semibold text-slate-900">{r.value}</b>
          </li>
        ))}
      </ul>
    </>
  );
}

function Row({ label, note, value }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <dt className="text-sm font-medium text-slate-900">{label}</dt>
        {note && <dd className="text-xs text-slate-500">{note}</dd>}
      </div>
      <dd className="font-serif text-2xl font-bold tabular-nums text-slate-950">{value}</dd>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="mt-7 space-y-5" aria-hidden="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aiEnabled, setAiEnabled] = useState(null);
  const [aiSaving, setAiSaving] = useState(false);
  const [aiError, setAiError] = useState("");

  async function load() {
    setLoading(true);
    try {
      setOverview(await getAdminOverview());
      setError("");
    } catch (e) {
      setError(e.message || t("Your administrator session has ended. Please sign in again."));
    } finally {
      setLoading(false);
    }
  }

  async function loadAiSetting() {
    try {
      const setting = await getAdminAiAnswers();
      setAiEnabled(setting.enabled);
      setAiError("");
    } catch (e) {
      setAiError(e.message || t("Could not load AI answer setting."));
    }
  }

  async function toggleAiAnswers() {
    setAiSaving(true);
    setAiError("");
    try {
      const setting = await setAdminAiAnswers(!aiEnabled);
      setAiEnabled(setting.enabled);
      showToast(setting.enabled ? t("AI answers enabled.") : t("AI answers disabled."));
    } catch (e) {
      setAiError(e.message || t("Could not update AI answer setting."));
      showToast(e.message || t("Could not update AI answer setting."), "error");
    } finally {
      setAiSaving(false);
    }
  }

  useEffect(() => {
    load();
    loadAiSetting();
  }, []);

  const o = overview;
  const pct = o?.sections ? Math.round((o.sections_verified / o.sections) * 100) : 0;
  const filled = Math.round((pct / 100) * TICKS);
  const otherDocs = o ? Math.max(0, o.documents - o.documents_verified - o.documents_in_review) : 0;

  const topKpis = o
    ? [
        {
          to: "/admin/documents",
          label: t("Legal documents", "නීති ලේඛන"),
          value: o.documents,
          hint: `${o.documents_verified} ${t("published", "ප්‍රකාශිත")} · ${o.documents_in_review} ${t("in review", "සමාලෝචනයේ")}`,
          tone: "border-[#151b54] bg-gradient-to-br from-[#151b54] via-[#1d2770] to-[#2e4097] shadow-md shadow-[#151b54]/20",
        },
        {
          to: "/admin/users",
          label: t("User accounts", "පරිශීලක ගිණුම්"),
          value: o.users,
          hint: `${o.users_active} ${t("active", "සක්‍රිය")} · ${o.administrators} ${t("admins", "පරිපාලකයන්")}`,
          tone: "border-emerald-700 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 shadow-md shadow-emerald-600/20",
        },
        {
          to: "/admin/blog",
          label: t("Pending blog posts", "අපේක්ෂිත බ්ලොග්"),
          value: o.blog_pending ?? 0,
          hint: `${o.blog_published ?? 0} ${t("published live", "සජීවීව පළ කළ")}`,
          tone: "border-violet-700 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 shadow-md shadow-violet-600/20",
        },
        {
          to: "/admin/contact-messages",
          label: t("New messages", "නව පණිවිඩ"),
          value: o.contact_new ?? 0,
          hint: `${o.contact_total ?? 0} ${t("total inquiries", "මුළු විමසීම්")}`,
          tone: "border-orange-600 bg-gradient-to-br from-amber-500 via-orange-600 to-red-600 shadow-md shadow-orange-600/20",
        },
      ]
    : [];

  const quickModules = o
    ? [
        {
          to: "/admin/documents",
          title: t("Document review", "ලේඛන සමාලෝචනය"),
          desc: t("Verify passages, check dates & publish sources.", "ඡේද සත්‍යාපනය කර මූලාශ්‍ර පළ කරන්න."),
          badge: `${o.documents_in_review} ${t("in review", "සමාලෝචනයේ")}`,
          accent: "from-[#151b54] to-[#2e4097]",
          badgeTone: "bg-indigo-50 text-[#151b54] ring-indigo-200",
        },
        {
          to: "/admin/users",
          title: t("User management", "පරිශීලක කළමනාකරණය"),
          desc: t("Inspect profiles, roles & account access.", "පැතිකඩ, භූමිකා සහ ප්‍රවේශය කළමනාකරණය."),
          badge: `${o.users} ${t("accounts", "ගිණුම්")}`,
          accent: "from-blue-600 to-cyan-600",
          badgeTone: "bg-blue-50 text-blue-800 ring-blue-200",
        },
        {
          to: "/admin/blog",
          title: t("Blog management", "බ්ලොග් කළමනාකරණය"),
          desc: t("Review submissions & publish community articles.", "ප්‍රජා බ්ලොග් ලිපි සමාලෝචනය කරන්න."),
          badge: o.blog_pending ? `${o.blog_pending} ${t("pending", "අපේක්ෂිත")}` : `${o.blog_published ?? 0} ${t("live", "සජීවී")}`,
          accent: "from-violet-600 to-indigo-600",
          badgeTone: o.blog_pending ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-violet-50 text-violet-800 ring-violet-200",
        },
        {
          to: "/admin/news",
          title: t("News management", "පුවත් කළමනාකරණය"),
          desc: t("Publish & schedule official legal announcements.", "නිල පුවත් පළ කර කාලසටහන්ගත කරන්න."),
          badge: o.news_scheduled ? `${o.news_scheduled} ${t("scheduled", "කාලසටහන්ගත")}` : `${o.news_published ?? 0} ${t("live", "සජීවී")}`,
          accent: "from-emerald-600 to-teal-600",
          badgeTone: "bg-emerald-50 text-emerald-800 ring-emerald-200",
        },
        {
          to: "/admin/legal-tools",
          title: t("Legal tool rules", "නීති මෙවලම් රීති"),
          desc: t("Verify formulas & official sources for calculators.", "ගණක යන්ත්‍ර සූත්‍ර සහ මූලාශ්‍ර සත්‍යාපනය."),
          badge: `${o.tool_rules_verified ?? 0}/${o.tool_rules_total ?? 0} ${t("verified", "සත්‍යාපිත")}`,
          accent: "from-cyan-600 to-blue-700",
          badgeTone: "bg-cyan-50 text-cyan-800 ring-cyan-200",
        },
        {
          to: "/admin/contact-messages",
          title: t("Contact messages", "සම්බන්ධතා පණිවිඩ"),
          desc: t("Reply to public inquiries & track resolution.", "පොදු විමසීම්වලට පිළිතුරු දෙන්න."),
          badge: o.contact_new ? `${o.contact_new} ${t("new", "නව")}` : `${o.contact_total ?? 0} ${t("total", "මුළු")}`,
          accent: "from-amber-500 to-red-600",
          badgeTone: o.contact_new ? "bg-red-50 text-red-700 ring-red-200" : "bg-slate-100 text-slate-700 ring-slate-200",
        },
        {
          to: "/admin/student-support",
          title: t("Student support", "ශිෂ්‍ය සහාය"),
          desc: t("Edit guides, flashcards, quizzes & wellbeing tools.", "මාර්ගෝපදේශ, කාඩ්පත් සහ ප්‍රශ්නාවලි."),
          badge: t("Bilingual", "ද්විභාෂා"),
          accent: "from-purple-600 to-fuchsia-600",
          badgeTone: "bg-purple-50 text-purple-800 ring-purple-200",
        },
        {
          to: "/admin/site-content",
          title: t("Site management", "අඩවි කළමනාකරණය"),
          desc: t("Update homepage headlines & contact information.", "මුල් පිටුව සහ සම්බන්ධතා තොරතුරු."),
          badge: t("EN / සිං", "EN / සිං"),
          accent: "from-slate-700 to-slate-900",
          badgeTone: "bg-slate-100 text-slate-700 ring-slate-200",
        },
      ]
    : [];

  return (
    <AdminShell
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={headerBtn.success}
            onClick={() => {
              load();
              loadAiSetting();
            }}
            disabled={loading}
          >
            {loading ? t("Loading…", "පූරණය වෙමින්…") : t("Refresh", "යාවත්කාලීන කරන්න")}
          </button>
          <a className={headerBtn.secondary} href="/evaluation">
            {t("Search evaluation", "ඇගයීම් සෙවීම")}
          </a>
          <a className={headerBtn.primary} href="/admin/documents">
            {t("Review documents", "ලේඛන සමාලෝචනය")}
          </a>
        </div>
      }
    >
      <div className="mx-auto max-w-6xl">
        <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">
          {t("Dashboard", "පුවරුව")}
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          {t(
            "Live overview of document verification, user accounts, editorial queues, legal tool rules, and citizen inquiries.",
            "ලේඛන සත්‍යාපනය, පරිශීලක ගිණුම්, බ්ලොග්/පුවත් පෝලිම්, නීති මෙවලම් රීති සහ පුරවැසි විමසීම් පිළිබඳ සජීවී දසුන."
          )}
        </p>

        {error && (
          <p role="alert" className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-950">
            {error}
          </p>
        )}

        {!o && !error && <Skeleton />}

        {o && (
          <>
            <dl className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {topKpis.map((card) => (
                <Link
                  key={card.to}
                  to={card.to}
                  className={`rounded-2xl border p-5 text-left text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${card.tone}`}
                >
                  <dt className="text-sm font-medium text-white/85">{card.label}</dt>
                  <dd className="mt-2 font-serif text-4xl font-bold tabular-nums text-white">{card.value}</dd>
                  <p className="mt-2 text-xs font-semibold text-white/80">{card.hint} →</p>
                </Link>
              ))}
            </dl>

            {/* AI control banner */}
            <section
              className={`${surface} mt-6 flex flex-wrap items-center justify-between gap-5 border-l-4 border-l-[#2e4097] p-6`}
              aria-labelledby="ai-answer-setting-title"
            >
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 id="ai-answer-setting-title" className="font-serif text-xl font-bold text-slate-950">
                    {t("AI generated explanations", "AI මගින් ජනනය කරන පැහැදිලි කිරීම්")}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                      aiEnabled
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                        : "bg-slate-100 text-slate-600 ring-slate-300"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${aiEnabled ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {aiEnabled === null ? t("Loading…", "පූරණය වෙමින්…") : aiEnabled ? t("Enabled", "සක්‍රියයි") : t("Disabled", "අක්‍රියයි")}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">
                  {t(
                    "Users must opt in to AI for each question. Turn this off to block AI for everyone; verified legal sections will still be shown.",
                    "සෑම ප්‍රශ්නයකටම පරිශීලකයන් AI තෝරාගත යුතුය. සියලු දෙනාට AI අවහිර කිරීමට මෙය අක්‍රිය කරන්න; සත්‍යාපිත නීති කොටස් තවමත් පෙන්වයි."
                  )}
                </p>
                {aiError && <p role="alert" className="mt-2 text-sm text-red-700">{aiError}</p>}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={!!aiEnabled}
                aria-label={t("Enable AI generated explanations", "AI පැහැදිලි කිරීම් සක්‍රිය කරන්න")}
                disabled={aiEnabled === null || aiSaving}
                onClick={toggleAiAnswers}
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50 ${
                  aiEnabled ? "bg-[#151b54]" : "bg-slate-300"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                    aiEnabled ? "translate-x-7" : "translate-x-1"
                  }`}
                />
              </button>
            </section>

            {/* Hero: review ledger */}
            <section
              className="relative mt-6 overflow-hidden rounded-2xl bg-gradient-to-br from-[#151b54] via-[#1d2770] to-[#2e4097] p-7 text-white shadow-lg shadow-[#151b54]/20 sm:p-9"
              aria-labelledby="progress-title"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-24 select-none font-serif text-[18rem] font-bold leading-none text-white/[0.05]"
              >
                නී
              </span>
              <div className="relative flex flex-wrap items-end justify-between gap-6">
                <div>
                  <h2 id="progress-title" className="text-sm font-medium text-blue-200">
                    {t("Review progress", "සමාලෝචන ප්‍රගතිය")}
                  </h2>
                  <p className="mt-2 font-serif text-7xl font-bold leading-none tracking-tight sm:text-8xl">
                    {pct}
                    <span className="text-4xl text-amber-400">%</span>
                  </p>
                </div>
                <p className="max-w-xs text-sm leading-relaxed text-blue-100">
                  {o.sections_verified} {t("of", "න්")} {o.sections} {t("passages verified", "ඡේද සත්‍යාපිත")}
                </p>
              </div>

              <div
                className="relative mt-7 flex h-7 items-stretch gap-[3px]"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-label={t("Passages verified")}
              >
                {Array.from({ length: TICKS }, (_, i) => (
                  <span
                    key={i}
                    className={`flex-1 rounded-[2px] ${i < filled ? "bg-amber-400" : "bg-white/15"}`}
                  />
                ))}
              </div>

              <dl className="relative mt-7 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-5">
                {[
                  [o.sections_verified, t("Passages verified", "සත්‍යාපිත ඡේද")],
                  [o.documents_in_review, t("In review", "සමාලෝචනයේ")],
                  [o.documents_verified, t("Published", "ප්‍රකාශිත")],
                ].map(([v, l], i) => (
                  <div key={l} className={i ? "pl-4 sm:pl-8" : ""}>
                    <dd className="font-serif text-3xl font-semibold tabular-nums">{v}</dd>
                    <dt className="mt-1 text-xs text-blue-200">{l}</dt>
                  </div>
                ))}
              </dl>
            </section>

            {/* Quick management hub */}
            <section className="mt-8" aria-labelledby="hub-title">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <h2 id="hub-title" className="font-serif text-2xl font-bold text-slate-950">
                    {t("Admin workspaces", "පරිපාලක කළමනාකරණ අංශ")}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {t("Jump straight into any section with live queue counts.", "සජීවී ගණන් කිරීම් සමඟ ඕනෑම අංශයකට කෙලින්ම යන්න.")}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {quickModules.map((mod) => (
                  <Link
                    key={mod.to}
                    to={mod.to}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                  >
                    <div className={`h-1.5 w-full bg-gradient-to-r ${mod.accent}`} aria-hidden="true" />
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-base font-bold text-slate-950 group-hover:text-[#151b54]">
                          {mod.title}
                        </h3>
                      </div>
                      <p className="mt-1.5 flex-1 text-xs leading-5 text-slate-600">{mod.desc}</p>
                      <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${mod.badgeTone}`}>
                          {mod.badge}
                        </span>
                        <span className="text-xs font-bold text-[#151b54] transition-transform group-hover:translate-x-0.5">→</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Detailed breakdowns */}
            <div className="mt-8 grid gap-6 lg:grid-cols-3">
              <section className={`${surface} p-6`} aria-labelledby="library-title">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 id="library-title" className="font-serif text-xl font-bold text-slate-950">
                    {t("Library overview", "ලේඛන එකතුව")}
                  </h2>
                  <Link to="/admin/documents" className="text-xs font-semibold text-blue-700 hover:underline">
                    {t("Open", "විවෘත කරන්න")} →
                  </Link>
                </div>
                <div className="mt-4">
                  <StackBar
                    label={t("Document status", "ලේඛන තත්ත්වය")}
                    rows={[
                      { name: t("Published", "ප්‍රකාශිත"), value: o.documents_verified, tone: "bg-[#151b54]" },
                      { name: t("In review", "සමාලෝචනයේ"), value: o.documents_in_review, tone: "bg-blue-500" },
                      { name: t("Other", "වෙනත්"), value: otherDocs, tone: "bg-slate-300" },
                    ]}
                  />
                </div>
                <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                  <Row label={t("Legal documents", "නීති ලේඛන")} note={t("In your library", "ඔබේ එකතුවේ")} value={o.documents} />
                  <Row label={t("Original page files", "මුල් පිටු ගොනු")} note={t("PDF and scan pages", "PDF සහ ස්කෑන් පිටු")} value={o.source_files} />
                  <Row label={t("Proposed law links", "යෝජිත නීති සබැඳි")} note={t("Awaiting review", "සමාලෝචනය අපේක්ෂාවෙන්")} value={o.relationships} />
                </dl>
              </section>

              <section className={`${surface} p-6`} aria-labelledby="accounts-title">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 id="accounts-title" className="font-serif text-xl font-bold text-slate-950">
                    {t("Accounts", "ගිණුම්")}
                  </h2>
                  <Link to="/admin/users" className="text-xs font-semibold text-blue-700 hover:underline">
                    {t("Manage", "කළමනාකරණය")} →
                  </Link>
                </div>
                <div className="mt-4">
                  <StackBar
                    label={t("Total user accounts", "මුළු පරිශීලක ගිණුම්")}
                    rows={[
                      { name: t("Active", "සක්‍රිය"), value: o.users_active, tone: "bg-emerald-600" },
                      { name: t("Suspended", "අත්හිටුවූ"), value: o.users_suspended, tone: "bg-amber-500" },
                    ]}
                  />
                </div>
                <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                  <Row label={t("Total registered", "ලියාපදිංචි මුළු ගණන")} note={t("All accounts", "සියලුම ගිණුම්")} value={o.users} />
                  <Row label={t("Administrators", "පරිපාලකයන්")} note={t("Active admins", "සක්‍රිය පරිපාලකයන්")} value={o.administrators} />
                  <Row label={t("Suspended", "අත්හිටුවූ")} note={t("Restricted access", "සීමා කළ ගිණුම්")} value={o.users_suspended} />
                </dl>
              </section>

              <section className={`${surface} p-6`} aria-labelledby="editorial-title">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 id="editorial-title" className="font-serif text-xl font-bold text-slate-950">
                    {t("Editorial & tools", "අන්තර්ගත සහ මෙවලම්")}
                  </h2>
                  <Link to="/admin/blog" className="text-xs font-semibold text-blue-700 hover:underline">
                    {t("Review", "සමාලෝචනය")} →
                  </Link>
                </div>
                <div className="mt-4">
                  <StackBar
                    label={t("Editorial and tools", "අන්තර්ගත සහ මෙවලම්")}
                    rows={[
                      { name: t("Blog", "බ්ලොග්"), value: o.blog_total ?? 0, tone: "bg-violet-600" },
                      { name: t("News", "පුවත්"), value: o.news_total ?? 0, tone: "bg-teal-600" },
                      { name: t("Tool rules", "රීති"), value: o.tool_rules_total ?? 0, tone: "bg-blue-700" },
                    ]}
                  />
                </div>
                <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                  <Row label={t("Blog pending review", "අපේක්ෂිත බ්ලොග්")} note={t("Waiting for approval", "අනුමැතිය අපේක්ෂිත")} value={o.blog_pending ?? 0} />
                  <Row label={t("News live", "සජීවී පුවත්")} note={`${o.news_scheduled ?? 0} ${t("scheduled", "කාලසටහන්ගත")}`} value={o.news_published ?? 0} />
                  <Row label={t("Verified tool rules", "සත්‍යාපිත රීති")} note={`${o.tool_rules_pending ?? 0} ${t("pending review", "අපේක්ෂිත")}`} value={o.tool_rules_verified ?? 0} />
                </dl>
              </section>
            </div>

            <div className="mt-6">
              <BackupControls />
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
