import { useEffect, useState } from "react";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import BackupControls from "../../components/admin/BackupPanel.jsx";
import { primary } from "../../shared/classes.js";
import { headerBtn } from "../../components/layout/Header.jsx";
import { getAdminAiAnswers, getAdminOverview, setAdminAiAnswers } from "../../api/admin.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { showToast } from "../../components/ToastHost.jsx";

const TICKS = 50;
const surface = "rounded-xl border border-slate-200 bg-white";

function StackBar({ rows, label }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <>
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${label}: ${rows.map((r) => `${r.name} ${r.value}`).join(", ")}`}>
        {rows.map((r) => <span key={r.name} className={r.tone} style={{ width: `${total ? (100 * r.value) / total : 0}%` }} />)}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-1.5">
            <i className={`inline-block h-2 w-2 rounded-full ${r.tone}`} />{r.name}: <b className="font-semibold text-slate-900">{r.value}</b>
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
      <dd className="font-serif text-2xl font-semibold tabular-nums text-slate-950">{value}</dd>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="mt-8 space-y-4" aria-hidden="true">
      <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      <div className="grid gap-4 lg:grid-cols-2"><div className="h-64 animate-pulse rounded-xl bg-slate-200/70" /><div className="h-64 animate-pulse rounded-xl bg-slate-200/70" /></div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");
  const [aiEnabled, setAiEnabled] = useState(null);
  const [aiSaving, setAiSaving] = useState(false);
  const [aiError, setAiError] = useState("");

  async function load() {
    try { setOverview(await getAdminOverview()); setError(""); }
    catch (e) { setError(e.message || t("Your administrator session has ended. Please sign in again.")); }
  }
  async function loadAiSetting() {
    try { const setting = await getAdminAiAnswers(); setAiEnabled(setting.enabled); setAiError(""); }
    catch (e) { setAiError(e.message || t("Could not load AI answer setting.")); }
  }
  async function toggleAiAnswers() {
    setAiSaving(true); setAiError("");
    try { const setting = await setAdminAiAnswers(!aiEnabled); setAiEnabled(setting.enabled); showToast(setting.enabled ? t("AI answers enabled.") : t("AI answers disabled.")); }
    catch (e) { setAiError(e.message || t("Could not update AI answer setting.")); showToast(e.message || t("Could not update AI answer setting."), "error"); }
    finally { setAiSaving(false); }
  }
  useEffect(() => { load(); loadAiSetting(); }, []);

  const o = overview;
  const pct = o?.sections ? Math.round((o.sections_verified / o.sections) * 100) : 0;
  const filled = Math.round((pct / 100) * TICKS);
  const otherDocs = o ? Math.max(0, o.documents - o.documents_verified - o.documents_in_review) : 0;

  return (
    <AdminShell actions={<div className="flex flex-wrap gap-2"><a className={headerBtn.secondary} href="/evaluation">{t("Search evaluation", "ඇගයීම් සෙවීම")}</a><a className={headerBtn.primary} href="/admin/documents">{t("Review documents", "ලේඛන සමාලෝචනය")}</a></div>}>
      <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">{t("Dashboard", "පුවරුව")}</h1>
      <p className="mt-2 max-w-xl text-slate-600">{t("Document review progress and account totals.", "ලේඛන සමාලෝචන ප්‍රගතිය සහ ගිණුම් එකතුව.")}</p>

      {error && <p role="alert" className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">{error}</p>}
      <section className={`${surface} mt-6 flex flex-wrap items-center justify-between gap-5 p-6`} aria-labelledby="ai-answer-setting-title">
        <div className="max-w-2xl">
          <h2 id="ai-answer-setting-title" className="font-serif text-xl font-semibold text-slate-950">{t("AI generated explanations", "AI මගින් ජනනය කරන පැහැදිලි කිරීම්")}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{t("Users must opt in to AI for each question. Turn this off to block AI for everyone; verified legal sections will still be shown.", "සෑම ප්‍රශ්නයකටම පරිශීලකයන් AI තෝරාගත යුතුය. සියලු දෙනාට AI අවහිර කිරීමට මෙය අක්‍රිය කරන්න; සත්‍යාපිත නීති කොටස් තවමත් පෙන්වයි.")}</p>
          {aiError && <p role="alert" className="mt-2 text-sm text-red-700">{aiError}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm font-semibold ${aiEnabled ? "text-blue-800" : "text-slate-600"}`}>{aiEnabled === null ? t("Loading…", "පූරණය වෙමින්…") : aiEnabled ? t("Enabled", "සක්‍රියයි") : t("Disabled", "අක්‍රියයි")}</span>
          <button type="button" role="switch" aria-checked={!!aiEnabled} aria-label={t("Enable AI generated explanations", "AI පැහැදිලි කිරීම් සක්‍රිය කරන්න")} disabled={aiEnabled === null || aiSaving} onClick={toggleAiAnswers} className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50 ${aiEnabled ? "bg-blue-800" : "bg-slate-300"}`}>
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${aiEnabled ? "translate-x-6" : "translate-x-1"}`}/>
          </button>
        </div>
      </section>
      {!o && !error && <Skeleton />}

      {o && (
        <>
          {/* Hero: the review ledger — the one bold element on the page */}
          <section className="relative mt-8 overflow-hidden rounded-2xl bg-blue-800 p-7 text-white sm:p-10" aria-labelledby="progress-title">
            <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-24 select-none font-serif text-[18rem] font-bold leading-none text-white/[0.05]">නී</span>
            <div className="relative flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 id="progress-title" className="text-sm font-medium text-blue-200">{t("Review progress", "සමාලෝචන ප්‍රගතිය")}</h2>
                <p className="mt-2 font-serif text-7xl font-bold leading-none tracking-tight sm:text-8xl">{pct}<span className="text-4xl text-amber-400">%</span></p>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-blue-100">
                {o.sections_verified} {t("of", "න්")} {o.sections} {t("passages verified", "ඡේද සත්‍යාපිත")}
              </p>
            </div>

            <div className="relative mt-8 flex h-8 items-stretch gap-[3px]" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label={t("Passages verified")}>
              {Array.from({ length: TICKS }, (_, i) => (
                <span key={i} className={`flex-1 rounded-[2px] ${i < filled ? "bg-amber-400" : "bg-white/15"}`} />
              ))}
            </div>

            <dl className="relative mt-8 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-6">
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

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className={`${surface} p-6`} aria-labelledby="library-title">
              <h2 id="library-title" className="font-serif text-xl font-semibold text-slate-950">{t("Library overview", "ලේඛන එකතුවේ සාරාංශය")}</h2>
              <div className="mt-4">
                <StackBar label={t("Document status", "ලේඛන තත්ත්වය")} rows={[
                  { name: t("Published", "ප්‍රකාශිත"), value: o.documents_verified, tone: "bg-blue-800" },
                  { name: t("In review", "සමාලෝචනයේ"), value: o.documents_in_review, tone: "bg-blue-500" },
                  { name: t("Other", "වෙනත්"), value: otherDocs, tone: "bg-slate-300" },
                ]} />
              </div>
              <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                <Row label={t("Legal documents", "නීති ලේඛන")} note={t("In your library", "ඔබේ එකතුවේ")} value={o.documents} />
                <Row label={t("Original page files", "මුල් පිටු ගොනු")} note={t("PDF and scan pages", "PDF සහ ස්කෑන් පිටු")} value={o.source_files} />
                <Row label={t("Proposed law links", "යෝජිත නීති සබැඳි")} note={t("Awaiting independent review", "ස්වාධීන සමාලෝචනය අපේක්ෂාවෙන්")} value={o.relationships} />
              </dl>
            </section>

            <section className={`${surface} p-6`} aria-labelledby="accounts-title">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="accounts-title" className="font-serif text-xl font-semibold text-slate-950">{t("Total user accounts", "මුළු පරිශීලක ගිණුම්")}</h2>
                <a href="/admin/users" className="text-sm font-medium text-blue-700 hover:underline">{t("User management", "පරිශීලක කළමනාකරණය")}</a>
              </div>
              <div className="mt-4">
                <StackBar label={t("Total user accounts", "මුළු පරිශීලක ගිණුම්")} rows={[
                  { name: t("Active accounts", "සක්‍රිය ගිණුම්"), value: o.users_active, tone: "bg-blue-800" },
                  { name: t("Suspended accounts", "අත්හිටුවූ ගිණුම්"), value: o.users_suspended, tone: "bg-amber-400" },
                ]} />
              </div>
              <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                <Row label={t("Total user accounts", "මුළු පරිශීලක ගිණුම්")} note={t("Registered users", "ලියාපදිංචි පරිශීලකයන්")} value={o.users} />
                <Row label={t("Active accounts", "සක්‍රිය ගිණුම්")} note={t("Accounts in good standing", "සක්‍රිය තත්ත්වයේ ගිණුම්")} value={o.users_active} />
                <Row label={t("Suspended accounts", "අත්හිටුවූ ගිණුම්")} note={t("Accounts currently suspended", "දැනට අත්හිටුවා ඇති ගිණුම්")} value={o.users_suspended} />
              </dl>
            </section>
          </div>

          <div className="mt-6"><BackupControls /></div>
        </>
      )}
    </AdminShell>
  );
}
