import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import ReviewTable from "../../components/admin/ReviewTable.jsx";
import { getAdminOverview, getAdminUsers, updateAdminUser, deleteAdminUser } from "../../api/admin.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { field, panel } from "../../shared/classes.js";
import { showToast } from "../../components/ToastHost.jsx";

const card = "rounded-xl border border-slate-200 bg-white p-5";

export default function UserManagementPage() {
  const { t } = useLanguage();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [overviewData, userData] = await Promise.all([getAdminOverview(), getAdminUsers()]);
      setOverview(overviewData);
      setUsers(userData);
      setError("");
    } catch (e) {
      setError(e.message || t("Could not load user accounts."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function update(id, changes) {
    if (changes.role === "admin" && !window.confirm(t("Grant this account administrator access?"))) return;
    try {
      await updateAdminUser(id, changes);
      await load();
      showToast(changes.status ? t(changes.status === "suspended" ? "Account suspended." : "Account restored.") : t("Account role updated."));
    } catch (e) {
      setError(e.message || t("Could not update account."));
      showToast(e.message || t("Could not update account."), "error");
    }
  }

  async function remove(user) {
    if (!window.confirm(t(`Delete ${user.display_name}'s account? This cannot be undone.`))) return;
    try {
      await deleteAdminUser(user.id);
      await load();
      showToast(t("Account deleted."));
    } catch (e) {
      setError(e.message || t("Could not delete account."));
      showToast(e.message || t("Could not delete account."), "error");
    }
  }

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return users;
    return users.filter(user => [user.display_name, user.username, user.email]
      .some(value => value?.toLocaleLowerCase().includes(needle)));
  }, [users, query]);

  return (
    <AdminShell actions={<button className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-blue-800 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50" onClick={load} disabled={loading}>{loading ? t("Loading…", "පූරණය වෙමින්…") : t("Refresh", "යාවත්කාලීන කරන්න")}</button>}>
      <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">{t("User management", "පරිශීලක කළමනාකරණය")}</h1>
      <p className="mt-2 max-w-xl text-slate-600">{t("Search accounts, review status, and manage access.", "ගිණුම් සොයන්න, තත්ත්වය බලන්න සහ ප්‍රවේශය කළමනාකරණය කරන්න.")}</p>

      {error && <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">{error}</p>}

      {overview && (
        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          {[[t("Total accounts", "මුළු ගිණුම්"), overview.users], [t("Active accounts", "සක්‍රිය ගිණුම්"), overview.users_active], [t("Suspended accounts", "අත්හිටුවූ ගිණුම්"), overview.users_suspended]].map(([label, value]) => (
            <div className={card} key={label}>
              <dt className="text-sm text-slate-500">{label}</dt>
              <dd className="mt-2 font-serif text-4xl font-bold tabular-nums text-slate-950">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className={`${panel} mt-6`}>
        <label className="block text-sm font-semibold text-slate-800" htmlFor="user-search">{t("Search accounts", "ගිණුම් සොයන්න")}</label>
        <input id="user-search" type="search" className={`${field} mt-2`} placeholder={t("Name, username, or email", "නම, පරිශීලක නාමය හෝ විද්‍යුත් තැපෑල")} value={query} onChange={e => setQuery(e.target.value)} />
        <p className="mt-2 text-sm text-slate-500">{t("Showing", "පෙන්වන්නේ")} {filteredUsers.length} {t("of", "න්")} {users.length} {t("accounts", "ගිණුම්")}</p>
      </section>

      <div className="mt-5"><ReviewTable users={filteredUsers} onRoleChange={(id, role) => update(id, { role })} onStatusChange={user => update(user.id, { status: user.status === "active" ? "suspended" : "active" })} onDelete={remove} /></div>
    </AdminShell>
  );
}
