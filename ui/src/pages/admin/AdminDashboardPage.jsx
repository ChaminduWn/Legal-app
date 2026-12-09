import { useEffect, useState } from "react";
import SiteLayout from "../../components/layout/SiteLayout.jsx";
import BackupControls from "../../components/admin/BackupPanel.jsx";
import { button, primary } from "../../shared/classes.js";
import useAuth from "../../hooks/useAuth.js";
import { getAdminOverview } from "../../api/admin.js";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import useLanguage from "../../hooks/useLanguage.jsx";

const card = "rounded-lg border border-slate-200 bg-white p-6";

export default function AdminDashboardPage() {
  const auth = useAuth();
  const { t } = useLanguage();
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const overviewData = await getAdminOverview();
      setOverview(overviewData);
      setError("");
    } catch (e) {
      setError(e.message || "Your administrator session has ended. Please sign in again.");
    }
  }
  useEffect(() => { load(); }, []);

  async function logout() { await auth.signOut(); location.assign("/home"); }

  const pct = overview?.sections ? Math.round((overview.sections_verified / overview.sections) * 100) : 0;

  return (
    <SiteLayout
      headerVariant="dashboard"
      footerVariant="dashboard"
      headerActions={<>
        <a className={button} href="/admin/documents">{t("Open document review", "ලේඛන සමාලෝචනය විවෘත කරන්න")}</a>
        <button className={`${button} border-transparent text-slate-600`} onClick={logout}>{t("Sign out", "ඉවත් වන්න")}</button>
      </>}
    >
      <main className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside><h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{t("Admin panel", "පරිපාලක පුවරුව")}</h2><AdminSidebar vertical/></aside>
        <section>
        <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">{t("Dashboard", "පුවරුව")}</h1>
        <p className="mt-2 text-slate-600">{t("Document review progress and account totals.", "ලේඛන සමාලෝචන ප්‍රගතිය සහ ගිණුම් එකතුව.")}</p>

        {error && <p role="alert" className="mt-5 rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-950">{error}</p>}

        {overview && (
          <>
            <section className={`${card} mt-8`}>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-slate-950">{t("Review progress", "සමාලෝචන ප්‍රගතිය")}</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {overview.sections_verified} of {overview.sections} passages verified · {overview.documents_in_review} documents in review · {overview.documents_verified} published
                  </p>
                </div>
                <a className={primary} href="/admin/documents">{t("Review documents", "ලේඛන සමාලෝචනය")}</a>
              </div>
              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Passages verified">
                <div className="h-full rounded-full bg-blue-700" style={{ width: `${pct}%` }} />
              </div>
            </section>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {[
                [t("Legal documents", "නීති ලේඛන"), overview.documents, t("In your library", "ඔබේ එකතුවේ")],
                [t("Original page files", "මුල් පිටු ගොනු"), overview.source_files, t("PDF and scan pages", "PDF සහ ස්කෑන් පිටු")],
                [t("Total user accounts", "මුළු පරිශීලක ගිණුම්"), overview.users, t("Registered users", "ලියාපදිංචි පරිශීලකයන්")],
                [t("Active accounts", "සක්‍රිය ගිණුම්"), overview.users_active, t("Accounts in good standing", "සක්‍රිය තත්ත්වයේ ගිණුම්")],
                [t("Suspended accounts", "අත්හිටුවූ ගිණුම්"), overview.users_suspended, t("Accounts currently suspended", "දැනට අත්හිටුවා ඇති ගිණුම්")],
                [t("Proposed law links", "යෝජිත නීති සබැඳි"), overview.relationships, t("Awaiting independent review", "ස්වාධීන සමාලෝචනය අපේක්ෂාවෙන්")],
              ].map(([title, value, note]) => (
                <div className={card} key={title}>
                  <dt className="text-sm text-slate-500">{title}</dt>
                  <dd className="mt-2 font-serif text-4xl font-bold text-slate-950">{value}</dd>
                  <dd className="mt-1 text-sm text-slate-500">{note}</dd>
                </div>
              ))}
            </dl>

            <section className={`${card} mt-4`} aria-label={t("Summary charts", "සාරාංශ ප්‍රස්ථාර")}>
              <h2 className="font-serif text-xl font-semibold text-slate-950">{t("Library overview", "ලේඛන එකතුවේ සාරාංශය")}</h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {[{name:t("Document status", "ලේඛන තත්ත්වය"), rows:[[t("Published", "ප්‍රකාශිත"), overview.documents_verified],[t("In review", "සමාලෝචනයේ"), overview.documents_in_review],[t("Other", "වෙනත්"), Math.max(0, overview.documents-overview.documents_verified-overview.documents_in_review)]]}, {name:t("Passage review", "ඡේද සමාලෝචනය"), rows:[[t("Verified", "සත්‍යාපිත"), overview.sections_verified],[t("Remaining", "ඉතිරි"), Math.max(0,overview.sections-overview.sections_verified)]]}].map(chart => {
                  const total = chart.rows.reduce((sum, row) => sum + row[1], 0);
                  return <div key={chart.name}><h3 className="text-sm font-semibold text-slate-700">{chart.name}</h3><div className="mt-3 flex h-4 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${chart.name}: ${chart.rows.map(row=>`${row[0]} ${row[1]}`).join(", ")}`}>{chart.rows.map(([name,value],i)=><span key={name} className={i===0?"bg-blue-800":i===1?"bg-blue-500":"bg-slate-300"} style={{width:`${total?100*value/total:0}%`}}/>)}</div><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">{chart.rows.map(([name,value],i)=><span key={name}><i className={`mr-1 inline-block h-2 w-2 rounded-full ${i===0?"bg-blue-800":i===1?"bg-blue-500":"bg-slate-300"}`}/>{name}: {value}</span>)}</div></div>;
                })}
              </div>
            </section>

            <BackupControls />

          </>
        )}
        </section>
      </main>
    </SiteLayout>
  );
}
