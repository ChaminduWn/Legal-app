import { NavLink, Link } from "react-router-dom";
import useLanguage from "../../hooks/useLanguage.jsx";
import useProfileSummary from "../../hooks/useProfileSummary.js";
import useAuth from "../../hooks/useAuth.js";
import { LanguageSwitch } from "../layout/Header.jsx";

const links = [
  ["/account", "Dashboard", "පුවරුව", "M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z", true],
  ["/account/profile", "Profile settings", "පැතිකඩ සැකසුම්", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0", false],
  ["/notifications", "Notifications", "දැනුම්දීම්", "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4", false],
  ["/account/bookmarks", "Bookmarks", "පිටු සලකුණු", "M6 3h12v18l-6-4-6 4z", false],
  ["/account/topics", "Topic subscriptions", "මාතෘකා දායකත්ව", "M4 6h16M4 12h16M4 18h10", false],
  ["/account/templates", "Legal templates", "නීති ආකෘති", "M4 4h16v16H4zM8 8h8M8 12h8M8 16h5", false],
  ["/blog/mine", "My blog posts", "මගේ බ්ලොග් ලිපි", "M4 5h16v14H4zM8 9h8M8 13h6", false],
];

const icon = d => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;

export function UserSidebar({ mobile = false }) {
  const { t } = useLanguage();
  return <nav aria-label="User navigation" className={mobile ? "flex gap-2 overflow-x-auto px-5 pb-1 lg:hidden" : "hidden lg:flex lg:flex-col lg:gap-1"}>
    {links.map(([to, en, si, d, end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => mobile
      ? `whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${isActive ? "bg-blue-700 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`
      : `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? "bg-blue-500/20 text-white shadow-[inset_3px_0_0_#60a5fa]" : "text-blue-100/80 hover:bg-white/10 hover:text-white"}`}>{!mobile && icon(d)}<span>{t(en, si)}</span></NavLink>)}
  </nav>;
}

function Avatar({ account, profilePicture }) { return profilePicture ? <img src={profilePicture} alt="" className="h-9 w-9 rounded-full object-cover"/> : <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-500 font-bold text-white">{account?.display_name?.trim()?.[0]?.toUpperCase() || "·"}</span>; }

export function UserShell({ children }) {
  const auth = useAuth(); const { t } = useLanguage(); const { account, profilePicture } = useProfileSummary();
  async function logout() { await auth.signOut(); location.assign("/home"); }
  return <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
    <aside className="sticky top-0 hidden h-screen flex-col bg-gradient-to-b from-blue-900 via-blue-950 to-slate-950 px-4 py-6 text-blue-50 shadow-[4px_0_24px_rgba(15,23,80,0.25)] lg:flex">
      <Link to="/account" className="mb-9 flex items-center gap-3 px-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-xl font-bold text-blue-900">N</span><span><strong className="block font-serif text-xl text-white">Neethi</strong><small className="text-blue-200/70">{t("Member area", "සාමාජික ප්‍රදේශය")}</small></span></Link>
      <UserSidebar />
      <div className="mt-auto space-y-2 border-t border-white/10 pt-4"><Link to="/home" className="block rounded-lg px-3 py-2 text-sm text-blue-100/80 hover:bg-white/10">← {t("Back to public site", "මහජන අඩවියට")}</Link><Link to="/account/profile" className="flex items-center gap-3 rounded-lg bg-white/5 p-2 hover:bg-white/10"><Avatar account={account} profilePicture={profilePicture}/><span className="min-w-0"><strong className="block truncate text-sm text-white">{account?.display_name || "…"}</strong><small className="block truncate text-blue-200/70">{account?.email}</small></span></Link><button onClick={logout} className="w-full rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700">{t("Sign out", "ඉවත් වන්න")}</button></div>
    </aside>
    <div className="min-w-0"><header className="sticky top-0 z-30 border-b border-[#2e4097]/30 bg-white/80 px-5 py-3 backdrop-blur-md lg:px-10"><div className="flex items-center gap-3"><div className="lg:hidden"><Link to="/account" className="font-serif text-xl font-bold text-blue-950">Neethi</Link></div><div className="ml-auto flex items-center gap-2"><LanguageSwitch/><Link to="/account/profile" aria-label={t("Profile settings", "පැතිකඩ සැකසුම්")}><Avatar account={account} profilePicture={profilePicture}/></Link></div></div><div className="mt-3 lg:hidden"><UserSidebar mobile/></div></header><main className="mx-auto max-w-7xl px-5 py-8 lg:px-10 lg:py-12">{children}</main></div>
  </div>;
}
