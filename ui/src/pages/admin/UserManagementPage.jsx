import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import ReviewTable from "../../components/admin/ReviewTable.jsx";
import {
  getAdminOverview,
  getAdminUsers,
  getAdminUserProfile,
  updateAdminUser,
  deleteAdminUser,
} from "../../api/admin.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { headerBtn } from "../../components/layout/Header.jsx";
import { showToast } from "../../components/ToastHost.jsx";

function ModalShell({ title, onClose, wide = false, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl ${
          wide ? "max-w-2xl" : "max-w-md"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function ProfileAvatarLarge({ profile }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [profile?.profile_picture]);

  if (profile?.profile_picture && !failed) {
    return (
      <img
        src={profile.profile_picture}
        alt=""
        className="h-16 w-16 shrink-0 rounded-full object-cover ring-4 ring-white/25 shadow-lg"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-white/15 font-serif text-2xl font-bold text-white ring-2 ring-white/30"
      aria-hidden="true"
    >
      {(profile?.display_name || profile?.username || "?")?.[0]?.toUpperCase()}
    </span>
  );
}

function UserProfileModal({ userSummary, profile, loading, error, onClose, onToggleStatus, onRequestDelete, t, language }) {
  const data = profile || userSummary;
  const locale = language === "si" ? "si-LK" : "en-US";
  const formatDate = (value, fallback = "—") => (value ? new Date(value).toLocaleDateString(locale) : fallback);
  const langLabel =
    data?.preferred_language === "si" ? "සිංහල" : data?.preferred_language === "ta" ? "தமிழ்" : "English";

  return (
    <ModalShell title={t("User profile", "පරිශීලක පැතිකඩ")} wide onClose={onClose}>
      <div className="bg-gradient-to-r from-[#151b54] via-[#1d2770] to-[#2e4097] px-6 py-6 text-white">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <ProfileAvatarLarge profile={data} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-serif text-2xl font-bold">{data.display_name}</h2>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-blue-100 ring-1 ring-white/20">
                  {data.role === "admin" ? t("Admin", "පරිපාලක") : t("User", "පරිශීලක")}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    data.status === "active"
                      ? "bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/30"
                      : "bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/40"
                  }`}
                >
                  {data.status === "active" ? t("Active", "සක්‍රිය") : t("Suspended", "අත්හිටුවා ඇත")}
                </span>
              </div>
              <p className="mt-1 text-sm text-blue-100">@{data.username} · {data.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close", "වසන්න")}
            className="rounded-lg p-1.5 text-blue-100 transition-colors hover:bg-white/15 hover:text-white"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="space-y-5 p-6">
        {loading && (
          <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
            <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
          </div>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            {error}
          </p>
        )}

        <dl className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-500">{t("Member since", "සාමාජික වූ දිනය")}</dt>
            <dd className="mt-1 font-semibold text-slate-900">{formatDate(data.created_at)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">{t("Last sign-in", "අවසන් පුරනය")}</dt>
            <dd className="mt-1 font-semibold text-slate-900">
              {data.last_login ? formatDate(data.last_login) : t("Never", "කිසිදා නැත")}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">{t("Preferred language", "කැමති භාෂාව")}</dt>
            <dd className="mt-1 font-semibold text-slate-900">{langLabel}</dd>
          </div>
        </dl>

        {!loading && profile && (
          <>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">{t("Bio", "හැඳින්වීම")}</h3>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {profile.bio?.trim() || t("No bio added yet.", "තවම හැඳින්වීමක් එක් කර නැත.")}
              </p>
            </div>

            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
                <dt className="text-xs font-medium text-slate-500">{t("District", "දිස්ත්‍රික්කය")}</dt>
                <dd className="mt-1 font-semibold text-slate-900">{profile.district || "—"}</dd>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
                <dt className="text-xs font-medium text-slate-500">{t("Phone number", "දුරකථන අංකය")}</dt>
                <dd className="mt-1 font-semibold text-slate-900">{profile.phone || "—"}</dd>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
                <dt className="text-xs font-medium text-slate-500">{t("Birthday", "උපන් දිනය")}</dt>
                <dd className="mt-1 font-semibold text-slate-900">{formatDate(profile.birthday)}</dd>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
                <dt className="text-xs font-medium text-slate-500">{t("Public author profile", "පොදු ලේඛක පැතිකඩ")}</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {profile.public_author ? (
                    <a
                      href={`/authors/${encodeURIComponent(profile.username)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-700 underline hover:text-blue-900"
                    >
                      {t("Enabled — Open public page ↗", "සක්‍රියයි — පොදු පිටුව බලන්න ↗")}
                    </a>
                  ) : (
                    t("Private", "පුද්ගලිකයි")
                  )}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 sm:col-span-2">
                <dt className="text-xs font-medium text-slate-500">{t("Areas of interest", "කැමති නීති මාතෘකා")}</dt>
                <dd className="mt-1 font-medium text-slate-800">{profile.interests || "—"}</dd>
              </div>
              {(profile.linkedin_url || profile.website_url) && (
                <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 sm:col-span-2">
                  {profile.linkedin_url && (
                    <a
                      href={profile.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50"
                    >
                      LinkedIn ↗
                    </a>
                  )}
                  {profile.website_url && (
                    <a
                      href={profile.website_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      {t("Personal website", "පුද්ගලික වෙබ් අඩවිය")} ↗
                    </a>
                  )}
                </div>
              )}
            </dl>
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onToggleStatus(data)}
              className={`h-9.5 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                data.status === "active"
                  ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                  : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              {data.status === "active" ? t("Suspend account", "ගිණුම අත්හිටුවන්න") : t("Restore account", "ගිණුම නැවත සක්‍රිය කරන්න")}
            </button>
            <button
              type="button"
              onClick={() => onRequestDelete(data)}
              className="h-9.5 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white"
            >
              {t("Delete account", "ගිණුම මකන්න")}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t("Close", "වසන්න")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function ConfirmDialog({
  title,
  message,
  detail,
  confirmLabel,
  danger = false,
  busy = false,
  onCancel,
  onConfirm,
  t,
}) {
  return (
    <ModalShell title={title} onClose={() => !busy && onCancel()}>
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
              danger ? "bg-red-100 text-red-600" : "bg-indigo-100 text-[#151b54]"
            }`}
            aria-hidden="true"
          >
            {danger ? (
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
            ) : (
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-xl font-bold text-slate-950">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
            {detail && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                {detail}
              </div>
            )}
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="h-9.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            {t("Cancel", "අවලංගු කරන්න")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`h-9.5 rounded-xl px-4 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-50 ${
              danger ? "bg-red-600 hover:bg-red-700" : "bg-[#151b54] hover:bg-[#223082]"
            }`}
          >
            {busy ? t("Please wait…", "කරුණාකර රැඳී සිටින්න…") : confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export default function UserManagementPage() {
  const { t, language } = useLanguage();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [viewMode, setViewMode] = useState("cards");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [promoteTarget, setPromoteTarget] = useState(null);

  const [profileTarget, setProfileTarget] = useState(null);
  const [profileDetail, setProfileDetail] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");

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

  useEffect(() => {
    load();
  }, []);

  async function performUpdate(id, changes) {
    setActionBusy(true);
    try {
      await updateAdminUser(id, changes);
      await load();
      if (profileDetail?.id === id) {
        setProfileDetail((current) => (current ? { ...current, ...changes } : current));
      }
      if (profileTarget?.id === id) {
        setProfileTarget((current) => (current ? { ...current, ...changes } : current));
      }
      showToast(
        changes.status
          ? t(changes.status === "suspended" ? "Account suspended." : "Account restored.")
          : t("Account role updated.")
      );
      return true;
    } catch (e) {
      setError(e.message || t("Could not update account."));
      showToast(e.message || t("Could not update account."), "error");
      return false;
    } finally {
      setActionBusy(false);
    }
  }

  function handleRoleChange(user, nextRole) {
    if (nextRole === user.role) return;
    if (nextRole === "admin") {
      setPromoteTarget(user);
      return;
    }
    performUpdate(user.id, { role: nextRole });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setActionBusy(true);
    try {
      await deleteAdminUser(deleteTarget.id);
      if (profileTarget?.id === deleteTarget.id) {
        setProfileTarget(null);
        setProfileDetail(null);
      }
      setDeleteTarget(null);
      await load();
      showToast(t("Account deleted."));
    } catch (e) {
      setError(e.message || t("Could not delete account."));
      showToast(e.message || t("Could not delete account."), "error");
    } finally {
      setActionBusy(false);
    }
  }

  async function openProfile(user) {
    setProfileTarget(user);
    setProfileDetail(null);
    setProfileError("");
    setProfileLoading(true);
    try {
      const detail = await getAdminUserProfile(user.id);
      setProfileDetail(detail);
    } catch (e) {
      setProfileError(e.message || t("Could not load user profile."));
    } finally {
      setProfileLoading(false);
    }
  }

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return users.filter((user) => {
      if (statusFilter !== "all" && user.status !== statusFilter) return false;
      if (roleFilter !== "all" && user.role !== roleFilter) return false;
      if (!needle) return true;
      return [user.display_name, user.username, user.email, user.district].some((value) =>
        value?.toLocaleLowerCase().includes(needle)
      );
    });
  }, [users, query, statusFilter, roleFilter]);

  const statCards = overview
    ? [
        {
          key: "all",
          label: t("Total accounts", "මුළු ගිණුම්"),
          value: overview.users,
          hint: t("Show all accounts", "සියලුම ගිණුම් පෙන්වන්න"),
          tone:
            "border-[#151b54] bg-gradient-to-br from-[#151b54] via-[#1d2770] to-[#2e4097] shadow-md shadow-[#151b54]/20 hover:from-[#1b246e] hover:to-[#3c50b3]",
          labelTone: "text-blue-100",
          hintTone: "text-blue-200",
          icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          ),
        },
        {
          key: "active",
          label: t("Active accounts", "සක්‍රිය ගිණුම්"),
          value: overview.users_active,
          hint: t("Filter active accounts", "සක්‍රිය ගිණුම් පෙරන්න"),
          tone:
            "border-emerald-700 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 shadow-md shadow-emerald-600/20 hover:from-emerald-700 hover:to-cyan-800",
          labelTone: "text-emerald-50",
          hintTone: "text-emerald-100",
          icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          ),
        },
        {
          key: "suspended",
          label: t("Suspended accounts", "අත්හිටුවූ ගිණුම්"),
          value: overview.users_suspended,
          hint: t("Filter suspended accounts", "අත්හිටුවූ ගිණුම් පෙරන්න"),
          tone:
            "border-orange-600 bg-gradient-to-br from-amber-500 via-orange-600 to-red-600 shadow-md shadow-orange-600/20 hover:from-amber-600 hover:to-red-700",
          labelTone: "text-amber-50",
          hintTone: "text-amber-100",
          icon: (
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            </svg>
          ),
        },
      ]
    : [];

  return (
    <AdminShell
      actions={
        <button className={headerBtn.success} onClick={load} disabled={loading}>
          {loading ? t("Loading…", "පූරණය වෙමින්…") : t("Refresh", "යාවත්කාලීන කරන්න")}
        </button>
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">
            {t("User management", "පරිශීලක කළමනාකරණය")}
          </h1>
          <p className="mt-2 max-w-xl text-slate-600">
            {t("Search accounts, inspect profiles, review status, and manage access.", "ගිණුම් සොයන්න, පැතිකඩ පරීක්ෂා කරන්න, තත්ත්වය බලන්න සහ ප්‍රවේශය කළමනාකරණය කරන්න.")}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error}
        </p>
      )}

      {overview && (
        <dl className="mt-7 grid gap-4 sm:grid-cols-3">
          {statCards.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={`rounded-2xl border p-5 text-left text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${item.tone} ${
                statusFilter === item.key ? "ring-2 ring-slate-900/20 ring-offset-2" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <dt className={`text-sm font-medium ${item.labelTone}`}>{item.label}</dt>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 text-white ring-1 ring-white/20" aria-hidden="true">
                  {item.icon}
                </span>
              </div>
              <dd className="mt-2 font-serif text-4xl font-bold tabular-nums text-white">{item.value}</dd>
              <p className={`mt-2 text-xs font-semibold ${item.hintTone}`}>{item.hint} →</p>
            </button>
          ))}
        </dl>
      )}

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-slate-800" htmlFor="user-search">
              {t("Search accounts", "ගිණුම් සොයන්න")}
            </label>
            <div className="relative mt-2">
              <svg
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="user-search"
                type="search"
                className="block w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                placeholder={t("Name, username, email, or district", "නම, පරිශීලක නාමය, විද්‍යුත් තැපෑල හෝ දිස්ත්‍රික්කය")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
              {[
                ["all", t("All", "සියල්ල")],
                ["active", t("Active", "සක්‍රිය")],
                ["suspended", t("Suspended", "අත්හිටුවූ")],
              ].map(([value, text]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStatusFilter(value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    statusFilter === value
                      ? "bg-[#151b54] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {text}
                </button>
              ))}
            </div>

            <select
              aria-label={t("Filter by role", "භූමිකාව අනුව පෙරන්න")}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">{t("All roles", "සියලු භූමිකා")}</option>
              <option value="admin">{t("Admins only", "පරිපාලකයන් පමණි")}</option>
              <option value="user">{t("Users only", "පරිශීලකයන් පමණි")}</option>
            </select>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1" role="group" aria-label={t("View mode", "දර්ශන ආකාරය")}>
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "cards"
                    ? "bg-white text-[#151b54] shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {t("Cards", "කාඩ්පත්")}
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "table"
                    ? "bg-white text-[#151b54] shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {t("Table", "වගුව")}
              </button>
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs font-medium text-slate-500">
          {t("Showing", "පෙන්වන්නේ")} <strong className="text-slate-800">{filteredUsers.length}</strong> {t("of", "න්")}{" "}
          <strong className="text-slate-800">{users.length}</strong> {t("accounts", "ගිණුම්")}
        </p>
      </section>

      <div className="mt-5">
        <ReviewTable
          users={filteredUsers}
          viewMode={viewMode}
          onRoleChange={handleRoleChange}
          onStatusChange={(user) =>
            performUpdate(user.id, { status: user.status === "active" ? "suspended" : "active" })
          }
          onViewProfile={openProfile}
          onDelete={(user) => setDeleteTarget(user)}
        />
      </div>

      {profileTarget && (
        <UserProfileModal
          userSummary={profileTarget}
          profile={profileDetail}
          loading={profileLoading}
          error={profileError}
          onClose={() => {
            setProfileTarget(null);
            setProfileDetail(null);
          }}
          onToggleStatus={(target) =>
            performUpdate(target.id, { status: target.status === "active" ? "suspended" : "active" })
          }
          onRequestDelete={(target) => setDeleteTarget(target)}
          t={t}
          language={language}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          danger
          busy={actionBusy}
          title={t("Delete user account", "පරිශීලක ගිණුම මකන්න")}
          message={t(
            `Are you sure you want to permanently delete ${deleteTarget.display_name}'s account? This cannot be undone.`,
            `${deleteTarget.display_name} ගේ ගිණුම ස්ථිරවම මැකීමට ඔබට විශ්වාසද? මෙය ආපසු හැරවිය නොහැක.`
          )}
          detail={
            <div>
              <strong className="block text-slate-900">{deleteTarget.display_name}</strong>
              <span className="text-slate-500">
                @{deleteTarget.username} · {deleteTarget.email}
              </span>
            </div>
          }
          confirmLabel={t("Delete account", "ගිණුම මකන්න")}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
          t={t}
        />
      )}

      {promoteTarget && (
        <ConfirmDialog
          busy={actionBusy}
          title={t("Grant administrator access", "පරිපාලක ප්‍රවේශය ලබා දෙන්න")}
          message={t(
            `Promote ${promoteTarget.display_name} (@${promoteTarget.username}) to administrator? They will gain access to user management, document review, and site settings.`,
            `${promoteTarget.display_name} (@${promoteTarget.username}) පරිපාලකවරයෙකු ලෙස උසස් කරන්නද? ඔවුන්ට පරිශීලක කළමනාකරණය, ලේඛන සමාලෝචනය සහ අඩවි සැකසුම් වෙත ප්‍රවේශය ලැබේ.`
          )}
          confirmLabel={t("Grant admin access", "පරිපාලක ප්‍රවේශය දෙන්න")}
          onCancel={() => setPromoteTarget(null)}
          onConfirm={async () => {
            const target = promoteTarget;
            const ok = await performUpdate(target.id, { role: "admin" });
            if (ok) setPromoteTarget(null);
          }}
          t={t}
        />
      )}
    </AdminShell>
  );
}
