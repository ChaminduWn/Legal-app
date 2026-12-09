import useLanguage from "../../hooks/useLanguage.jsx";

export default function ReviewTable({ users, onRoleChange, onStatusChange, onDelete }) {
  const { t } = useLanguage();
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full min-w-[850px] text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {["Person", "Created", "Last sign-in", "Role", "Status", "Actions"].map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-semibold">{t(h, ({Person:"පුද්ගලයා",Created:"සාදන ලද දිනය", "Last sign-in":"අවසන් පුරනය",Role:"භූමිකාව",Status:"තත්ත්වය",Actions:"ක්‍රියා"})[h])}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {users.map((user) => (
            <tr className="hover:bg-slate-50/70" key={user.id}>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-bold text-blue-800" aria-hidden="true">
                    {user.display_name?.[0]?.toUpperCase()}
                  </span>
                  <div>
                    <strong className="block text-slate-900">{user.display_name}</strong>
                    <span className="text-slate-500">@{user.username} · {user.email}</span>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-slate-700">{new Date(user.created_at).toLocaleDateString()}</td>
              <td className="px-4 py-3 text-slate-700">{user.last_login ? new Date(user.last_login).toLocaleDateString() : t("Never", "කිසිදා නැත")}</td>
              <td className="px-4 py-3">
                <select aria-label={`Role for ${user.username}`} value={user.role} onChange={(e) => onRoleChange(user.id, e.target.value)} className="rounded-md border border-slate-300 bg-white px-2 py-1.5">
                  <option value="user">{t("User", "පරිශීලක")}</option>
                  <option value="admin">{t("Admin", "පරිපාලක")}</option>
                </select>
              </td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.status === "active" ? "bg-blue-50 text-blue-800" : "bg-amber-50 text-amber-800"}`}>
                  {user.status === "active" ? t("Active", "සක්‍රිය") : t("Suspended", "අත්හිටුවා ඇත")}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <button className="rounded-md border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50" onClick={() => onStatusChange(user)}>
                    {user.status === "active" ? t("Suspend", "අත්හිටුවන්න") : t("Restore", "නැවත සක්‍රිය කරන්න")}
                  </button>
                  <button className="rounded-md border border-red-200 px-3 py-1.5 font-medium text-red-700 hover:bg-red-50" onClick={() => onDelete(user)}>{t("Delete", "මකන්න")}</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {users.length === 0 && <p className="py-10 text-center text-slate-500">{t("No accounts yet.", "තවම ගිණුම් නැත.")}</p>}
    </div>
  );
}
