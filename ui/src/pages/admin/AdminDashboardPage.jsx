import { useEffect, useState } from "react";
import SiteLayout from "../../components/layout/SiteLayout.jsx";
import BackupControls from "../../components/admin/BackupPanel.jsx";
import ReviewTable from "../../components/admin/ReviewTable.jsx";
import { button, primary } from "../../shared/classes.js";
import useAuth from "../../hooks/useAuth.js";
import { getAdminOverview, getAdminUsers, updateAdminUser, deleteAdminUser } from "../../api/admin.js";

const card = "rounded-lg border border-slate-200 bg-white p-6";

export default function AdminDashboardPage() {
  const auth = useAuth();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      const [overviewData, userData] = await Promise.all([getAdminOverview(), getAdminUsers()]);
      setOverview(overviewData);
      setUsers(userData);
      setError("");
    } catch (e) {
      setError(e.message || "Your administrator session has ended. Please sign in again.");
    }
  }
  useEffect(() => { load(); }, []);

  async function update(id, change) {
    if (change.role === "admin" && !window.confirm("Grant this account administrator access to the user and document dashboards?")) return;
    try { await updateAdminUser(id, change); setError(""); load(); }
    catch (e) { setError(e.message || "Could not update account."); }
  }

  async function remove(user) {
    if (!window.confirm(`Delete ${user.display_name}'s account? This cannot be undone.`)) return;
    try { await deleteAdminUser(user.id); load(); }
    catch (e) { setError(e.message || "Could not delete account."); }
  }

  async function logout() { await auth.signOut(); location.assign("/home"); }

  const pct = overview?.sections ? Math.round((overview.sections_verified / overview.sections) * 100) : 0;

  return (
    <SiteLayout
      headerVariant="dashboard"
      footerVariant="dashboard"
      headerActions={<>
        <a className={button} href="/admin/documents">Open document review</a>
        <button className={`${button} border-transparent text-slate-600`} onClick={logout}>Sign out</button>
      </>}
    >
      <main className="mx-auto max-w-7xl px-5 py-10">
        <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">Dashboard</h1>
        <p className="mt-2 text-slate-600">Document review progress and account access in one place.</p>

        {error && <p role="alert" className="mt-5 rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-950">{error}</p>}

        {overview && (
          <>
            <section className={`${card} mt-8`}>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-slate-950">Review progress</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {overview.sections_verified} of {overview.sections} passages verified · {overview.documents_in_review} documents in review · {overview.documents_verified} published
                  </p>
                </div>
                <a className={primary} href="/admin/documents">Review documents</a>
              </div>
              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Passages verified">
                <div className="h-full rounded-full bg-blue-700" style={{ width: `${pct}%` }} />
              </div>
            </section>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Legal documents", overview.documents, "In your library"],
                ["Original page files", overview.source_files, "PDF and scan pages"],
                ["Active users", overview.users_active, `${overview.users_suspended} suspended · ${overview.administrators} admins`],
                ["Proposed law links", overview.relationships, "Awaiting independent review"],
              ].map(([title, value, note]) => (
                <div className={card} key={title}>
                  <dt className="text-sm text-slate-500">{title}</dt>
                  <dd className="mt-2 font-serif text-4xl font-bold text-slate-950">{value}</dd>
                  <dd className="mt-1 text-sm text-slate-500">{note}</dd>
                </div>
              ))}
            </dl>

            <BackupControls />

            <section className={`${card} mt-6`}>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-slate-950">User accounts</h2>
                  <p className="mt-1 text-sm text-slate-600">{overview.users} accounts. Admin access is for trusted reviewers only.</p>
                </div>
                <button className={button} onClick={load}>Refresh</button>
              </div>
              <ReviewTable
                users={users}
                onRoleChange={(id, role) => update(id, { role })}
                onStatusChange={(user) => update(user.id, { status: user.status === "active" ? "suspended" : "active" })}
                onDelete={remove}
              />
            </section>
          </>
        )}
      </main>
    </SiteLayout>
  );
}
