import { NavLink } from "react-router-dom";
import useLanguage from "../../hooks/useLanguage.jsx";

const links = [
  ["/admin", "Dashboard"], ["/admin/documents", "Document review"],
  ["/admin/users", "User management"], ["/admin/site-content", "Site management"],
  ["/admin/site-content#contact", "Contact messages"],
];

export default function AdminSidebar({ vertical = false }) {
  const { t } = useLanguage();
  return <nav aria-label="Administrator navigation" className={vertical ? "flex flex-col gap-1" : "flex flex-wrap gap-2"}>
    {links.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => `${vertical ? "rounded-lg px-3 py-2.5" : "rounded-lg border px-3 py-2"} text-sm font-medium ${isActive && to !== "/admin/site-content#contact" ? "border-blue-200 bg-blue-50 text-blue-900" : "border-transparent text-slate-600 hover:bg-slate-100"}`}>{t(label)}</NavLink>)}
  </nav>;
}
