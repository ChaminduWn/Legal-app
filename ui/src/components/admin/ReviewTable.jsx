import { useEffect, useState } from "react";
import useLanguage from "../../hooks/useLanguage.jsx";

function UserAvatar({ user, size = "md" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [user?.profile_picture]);

  const dims = size === "lg" ? "h-12 w-12 text-base" : "h-10 w-10 text-sm";
  const ring =
    user.role === "admin"
      ? "bg-gradient-to-br from-[#151b54] to-[#3c50b3] text-white"
      : user.status === "suspended"
        ? "bg-gradient-to-br from-amber-500 to-orange-600 text-white"
        : "bg-gradient-to-br from-blue-600 to-indigo-700 text-white";

  if (user?.profile_picture && !failed) {
    return (
      <img
        src={user.profile_picture}
        alt=""
        className={`${dims} shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm`}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      className={`${dims} ${ring} grid shrink-0 place-items-center rounded-full font-bold shadow-sm`}
      aria-hidden="true"
    >
      {(user?.display_name || user?.username || "?")?.[0]?.toUpperCase()}
    </span>
  );
}

function StatusBadge({ status, t }) {
  const active = status === "active";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        active
          ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
          : "bg-amber-50 text-amber-800 ring-amber-600/25"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-amber-500"}`}
        aria-hidden="true"
      />
      {active ? t("Active", "සක්‍රිය") : t("Suspended", "අත්හිටුවා ඇත")}
    </span>
  );
}

function RoleBadge({ role, t }) {
  const isAdmin = role === "admin";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ring-1 ring-inset ${
        isAdmin
          ? "bg-indigo-50 text-[#151b54] ring-indigo-600/20"
          : "bg-slate-100 text-slate-700 ring-slate-300/70"
      }`}
    >
      {isAdmin ? t("Admin", "පරිපාලක") : t("User", "පරිශීලක")}
    </span>
  );
}

export default function ReviewTable({
  users,
  viewMode = "cards",
  onRoleChange,
  onStatusChange,
  onViewProfile,
  onDelete,
}) {
  const { t } = useLanguage();

  if (users.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center shadow-xs">
        <p className="text-base font-medium text-slate-700">{t("No matching accounts found.", "ගැළපෙන ගිණුම් හමු නොවීය.")}</p>
        <p className="mt-1 text-sm text-slate-500">{t("Try clearing your search or switching filters.", "සෙවුම හෝ පෙරහන් වෙනස් කර බලන්න.")}</p>
      </div>
    );
  }

  if (viewMode === "table") {
    return (
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/90 text-xs uppercase tracking-wider text-slate-600">
            <tr>
              {["Person", "Created", "Last sign-in", "Role", "Status", "Actions"].map((h) => (
                <th key={h} scope="col" className="px-4 py-3.5 font-semibold">
                  {t(h, {
                    Person: "පුද්ගලයා",
                    Created: "සාදන ලද දිනය",
                    "Last sign-in": "අවසන් පුරනය",
                    Role: "භූමිකාව",
                    Status: "තත්ත්වය",
                    Actions: "ක්‍රියා",
                  }[h])}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80">
            {users.map((user) => (
              <tr className="transition-colors hover:bg-blue-50/40" key={user.id}>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <UserAvatar user={user} />
                    <div className="min-w-0">
                      <strong className="block truncate text-slate-950">{user.display_name}</strong>
                      <span className="block truncate text-xs text-slate-500">
                        @{user.username} · {user.email}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-slate-700">{new Date(user.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3.5 text-slate-700">
                  {user.last_login ? new Date(user.last_login).toLocaleDateString() : t("Never", "කිසිදා නැත")}
                </td>
                <td className="px-4 py-3.5">
                  <select
                    aria-label={`Role for ${user.username}`}
                    value={user.role}
                    onChange={(e) => onRoleChange(user, e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-800 transition-colors focus:border-blue-600 focus:outline-none"
                  >
                    <option value="user">{t("User", "පරිශීලක")}</option>
                    <option value="admin">{t("Admin", "පරිපාලක")}</option>
                  </select>
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge status={user.status} t={t} />
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-[#151b54] transition-colors hover:bg-blue-100"
                      onClick={() => onViewProfile(user)}
                    >
                      {t("View profile", "පැතිකඩ බලන්න")}
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                      onClick={() => onStatusChange(user)}
                    >
                      {user.status === "active" ? t("Suspend", "අත්හිටුවන්න") : t("Restore", "නැවත සක්‍රිය කරන්න")}
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white"
                      onClick={() => onDelete(user)}
                    >
                      {t("Delete", "මකන්න")}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {users.map((user) => {
        const isAdmin = user.role === "admin";
        const isSuspended = user.status !== "active";
        const accentBar = isSuspended
          ? "from-amber-500 via-orange-500 to-red-500"
          : isAdmin
            ? "from-[#151b54] via-[#2e4097] to-indigo-600"
            : "from-blue-600 via-cyan-600 to-teal-500";
        const cardSurface = isSuspended
          ? "border-amber-200/90 bg-gradient-to-br from-white via-white to-amber-50/55"
          : isAdmin
            ? "border-indigo-200/90 bg-gradient-to-br from-white via-white to-indigo-50/60"
            : "border-slate-200/90 bg-gradient-to-br from-white via-white to-blue-50/45";

        return (
          <article
            key={user.id}
            className={`group relative flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-950/10 ${cardSurface}`}
          >
            <div className={`h-1.5 w-full bg-gradient-to-r ${accentBar}`} aria-hidden="true" />

            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  <UserAvatar user={user} size="lg" />
                  <div className="min-w-0">
                    <h3 className="truncate font-serif text-lg font-bold text-slate-950">
                      {user.display_name}
                    </h3>
                    <p className="truncate text-xs font-medium text-blue-800">@{user.username}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500" title={user.email}>
                      {user.email}
                    </p>
                  </div>
                </div>
                <StatusBadge status={user.status} t={t} />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <RoleBadge role={user.role} t={t} />
                {user.district && (
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                    {user.district}
                  </span>
                )}
                {user.public_author && (
                  <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-inset ring-teal-600/20">
                    {t("Public author", "ප්‍රසිද්ධ ලේඛක")}
                  </span>
                )}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-white/80 p-3 text-xs">
                <div>
                  <dt className="text-slate-500">{t("Created", "සාදන ලද දිනය")}</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {new Date(user.created_at).toLocaleDateString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{t("Last sign-in", "අවසන් පුරනය")}</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {user.last_login ? new Date(user.last_login).toLocaleDateString() : t("Never", "කිසිදා නැත")}
                  </dd>
                </div>
              </dl>

              <div className="mt-auto pt-4">
                <div className="grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-3.5">
                  <button
                    type="button"
                    onClick={() => onViewProfile(user)}
                    aria-label={`${t("View profile", "පැතිකඩ බලන්න")} — ${user.display_name}`}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#151b54] px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#223082]"
                  >
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    <span>{t("View", "බලන්න")}</span>
                  </button>

                  <select
                    aria-label={`Role for ${user.username}`}
                    value={user.role}
                    onChange={(e) => onRoleChange(user, e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 transition-colors focus:border-blue-600 focus:outline-none"
                  >
                    <option value="user">{t("User", "පරිශීලක")}</option>
                    <option value="admin">{t("Admin", "පරිපාලක")}</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => onStatusChange(user)}
                    className={`inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      user.status === "active"
                        ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                        : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    {user.status === "active" ? t("Suspend", "අත්හිටුවන්න") : t("Restore", "නැවත සක්‍රිය කරන්න")}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(user)}
                    aria-label={`${t("Delete", "මකන්න")} ${user.display_name}`}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 transition-colors hover:border-red-600 hover:bg-red-600 hover:text-white"
                  >
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                    </svg>
                    <span>{t("Delete", "මකන්න")}</span>
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
