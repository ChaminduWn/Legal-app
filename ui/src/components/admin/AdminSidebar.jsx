import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import useProfileSummary from "../../hooks/useProfileSummary.js";

const icon = (d) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

const NAV = [
  { to: "/admin", end: true, en: "Dashboard", si: "පුවරුව", d: "M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z" },
  { to: "/admin/documents", en: "Document review", si: "ලේඛන සමාලෝචනය", d: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" },
  { to: "/admin/users", en: "User management", si: "පරිශීලක කළමනාකරණය", d: "M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M20 20v-2a4 4 0 0 0-3-3.9" },
  { to: "/admin/site-content", en: "Site management", si: "අඩවි කළමනාකරණය", d: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.500 18.300 12 21c-2.500-2.700-3.800-5.700-3.800-9S9.500 5.700 12 3" },
];

const rail = ({ isActive }) =>
  `group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive ? "bg-white/12 text-white shadow-[inset_3px_0_0_#fbbf24]" : "text-blue-200 hover:bg-white/8 hover:text-white"
  }`;

const pill = ({ isActive }) =>
  `whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${isActive ? "bg-blue-800 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;

// Navigation list: vertical rail on desktop, scrolling pills on mobile.
export default function AdminSidebar({ vertical = false }) {
  const { t } = useLanguage();
  return (
    <nav aria-label="Administrator navigation" className={vertical ? "mt-9 flex flex-col gap-1" : "-mx-5 flex w-[calc(100%+2.5rem)] gap-2 overflow-x-auto px-5 pb-1 lg:hidden"}>
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} className={vertical ? rail : pill}>
          {vertical && icon(n.d)}<span>{t(n.en, n.si)}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function AccountAvatar({ account, profilePicture }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [profilePicture]);
  if (profilePicture && !failed) return <img src={profilePicture} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" onError={() => setFailed(true)}/>;
  return <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-400 text-sm font-bold text-slate-950" aria-hidden="true">{account?.display_name?.trim()?.[0]?.toUpperCase() || "·"}</span>;
}

export function AdminShell({ children, actions }) {
  const auth = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { account, profilePicture } = useProfileSummary();
  async function logout() { await auth.signOut(); location.assign("/home"); }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-[#151b54] px-4 py-6 text-white lg:flex">
        <Link to="/admin" className="flex items-center gap-3 px-2">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-white font-serif text-lg font-bold text-blue-800" aria-hidden="true">නී</span>
          <span className="leading-tight">
            <span className="block font-serif text-base font-semibold">{t("Legal Guide", "නීති මාර්ගෝපදේශය")}</span>
            <span className="block text-xs text-blue-300">{t("Administration", "පරිපාලනය")}</span>
          </span>
        </Link>

        <AdminSidebar vertical />

        <div className="mt-auto space-y-1 border-t border-white/10 pt-4">
          <Link to="/home" className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-blue-200 hover:bg-white/8 hover:text-white">
            {icon("M15 18l-6-6 6-6")}<span>{t("Back to public site", "මහජන අඩවියට")}</span>
          </Link>
          <Link to="/account" className="flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-white/8">
            <AccountAvatar account={account} profilePicture={profilePicture}/>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold">{account?.display_name || "…"}</span>
              <span className="block truncate text-xs text-blue-300">{account?.email}</span>
            </span>
          </Link>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-5 py-2 backdrop-blur lg:px-10">
          <Link to="/admin" className="flex items-center gap-2 lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-blue-800 font-serif font-bold text-white" aria-hidden="true">නී</span>
            <span className="font-serif font-semibold text-slate-950">{t("Administration", "පරිපාලනය")}</span>
          </Link>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {actions}
            <button type="button" onClick={() => setLanguage(language === "en" ? "si" : "en")} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-blue-800 hover:bg-blue-50">{language === "en" ? "සිංහල" : "English"}</button>
            <button type="button" onClick={logout} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100">{t("Sign out", "ඉවත් වන්න")}</button>
          </div>
          <AdminSidebar />
        </header>

        <main className="mx-auto max-w-6xl px-5 py-8 lg:px-10 lg:py-12">{children}</main>
      </div>
    </div>
  );
}
