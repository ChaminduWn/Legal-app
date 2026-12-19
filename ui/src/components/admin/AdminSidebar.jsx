import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import useProfileSummary from "../../hooks/useProfileSummary.js";
import Brand from "../layout/Brand.jsx";
import { LanguageSwitch, SignOutButton } from "../layout/Header.jsx";

const icon = (d) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

const NAV = [
  { to: "/admin", end: true, en: "Dashboard", si: "පුවරුව", d: "M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z" },
  { to: "/admin/documents", en: "Document review", si: "ලේඛන සමාලෝචනය", d: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" },
  { to: "/admin/users", en: "User management", si: "පරිශීලක කළමනාකරණය", d: "M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M20 20v-2a4 4 0 0 0-3-3.9" },
  { to: "/admin/site-content", en: "Site management", si: "අඩවි කළමනාකරණය", d: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.500 18.300 12 21c-2.500-2.700-3.800-5.700-3.800-9S9.500 5.700 12 3" },
  { to: "/admin/blog", en: "Blog management", si: "බ්ලොග් කළමනාකරණය", d: "M4 5h16v14H4zM8 9h8M8 13h6" },
  { to: "/admin/news", en: "News management", si: "පුවත් කළමනාකරණය", d: "M4 5h16v14H4zM8 9h8M8 13h6" },
  { to: "/admin/student-support", en: "Student support", si: "ශිෂ්‍ය සහාය", d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0" },
  { to: "/admin/legal-tools", en: "Legal tools", si: "නීති මෙවලම්", d: "M4 5h16v14H4zM8 9h8M8 13h6" },
  { to: "/admin/contact-messages", en: "Contact messages", si: "සම්බන්ධතා පණිවිඩ", d: "M4 5h16v14H4zM4 7l8 6 8-6M8 18h8" },
];

// Desktop rail (dark blue sidebar): blue-only accents.
const rail = ({ isActive }) =>
  `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive
    ? "bg-blue-500/20 text-white shadow-[inset_3px_0_0_#60a5fa]"
    : "text-blue-100/80 hover:bg-white/10 hover:text-white hover:shadow-[inset_3px_0_0_rgba(96,165,250,0.6)]"
  }`;

// Mobile pills: blue only.
const pill = ({ isActive }) =>
  `whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${isActive
    ? "bg-blue-700 text-white"
    : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-blue-50 hover:text-blue-800 hover:ring-blue-300"
  }`;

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
  if (profilePicture && !failed) return <img src={profilePicture} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-blue-400/40" onError={() => setFailed(true)} />;
  return <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-500 text-sm font-bold text-white" aria-hidden="true">{account?.display_name?.trim()?.[0]?.toUpperCase() || "·"}</span>;
}

export function AdminShell({ children, actions }) {
  const auth = useAuth();
  const { t } = useLanguage();
  const { account, profilePicture } = useProfileSummary();
  async function logout() { await auth.signOut(); location.assign("/home"); }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-gradient-to-b from-blue-900 via-blue-950 to-slate-950 px-4 py-6 text-blue-50 shadow-[4px_0_24px_rgba(15,23,80,0.25)] lg:flex">
        <Brand dark to="/admin" subtitle={t("Administration", "පරිපාලනය")} />

        <AdminSidebar vertical />

        <div className="mt-auto space-y-1 border-t border-white/10 pt-4">
          <Link to="/home" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-blue-100/80 transition-colors hover:bg-white/10 hover:text-white">
            {icon("M15 18l-6-6 6-6")}<span>{t("Back to public site", "මහජන අඩවියට")}</span>
          </Link>
          <Link to="/account/profile" className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5 ring-1 ring-white/10 transition-colors hover:bg-white/10">
            <AccountAvatar account={account} profilePicture={profilePicture} />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold text-white">{account?.display_name || "…"}</span>
              <span className="block truncate text-xs text-blue-200/70">{account?.email}</span>
            </span>
          </Link>
          <SignOutButton onClick={logout} className="mt-2 w-full" />
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-[#2e4097]/30 bg-white/65 px-5 py-2 backdrop-blur-md supports-[backdrop-filter]:bg-white/55 lg:px-10">
          <div className="lg:hidden"><Brand to="/admin" subtitle={t("Administration", "පරිපාලනය")} /></div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {actions}
            <LanguageSwitch />
            {account && <Link to="/account/profile" className="lg:hidden"><AccountAvatar account={account} profilePicture={profilePicture} /></Link>}
          </div>
          <AdminSidebar />
        </header>

        <main className="mx-auto max-w-6xl px-5 py-8 lg:px-10 lg:py-12">{children}</main>
      </div>
    </div>
  );
}
