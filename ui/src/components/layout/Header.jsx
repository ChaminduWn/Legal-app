import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import Brand from "./Brand.jsx";
import useLanguage from "../../hooks/useLanguage.jsx";
import useProfileSummary from "../../hooks/useProfileSummary.js";

const base =
  "inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-50";

export const headerBtn = {
  primary: `${base} bg-blue-700 text-white hover:bg-blue-800`,
  secondary: `${base} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`,
  darkGhost: `${base} border border-white/20 text-white hover:bg-white/10`,
  darkPrimary: `${base} bg-amber-400 text-slate-950 hover:bg-amber-300`,
};

const PUBLIC_LINKS = [
  { to: "/news", label: "News" },
  { to: "/advertisements", label: "Advertisements" },
  { to: "/student-support", label: "Student support" },
  { to: "/blog", label: "Blog" },
  { to: "/evaluation", label: "Search evaluation" },
];

const navLinkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
    isActive ? "bg-blue-50 text-blue-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
  }`;

const mobileLinkClass = ({ isActive }) =>
  `block rounded-md px-3 py-3 text-base font-medium ${isActive ? "bg-blue-50 text-blue-800" : "text-slate-700 hover:bg-slate-50"}`;

function ProfileLink({ account, profilePicture, mobile = false }) {
  const { t } = useLanguage();
  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => setPhotoFailed(false), [profilePicture]);
  return <Link to="/account" aria-label={t("Open profile", "පැතිකඩ විවෘත කරන්න")} title={t("Profile", "පැතිකඩ")} className={`${mobile ? "mt-2 h-11 w-full justify-start" : "ml-2"} inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-blue-50`}>
    {profilePicture && !photoFailed ? <img src={profilePicture} alt="" className="h-8 w-8 rounded-full object-cover" onError={() => setPhotoFailed(true)}/> : <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-blue-100 text-blue-800">{account?.display_name?.trim()?.[0]?.toUpperCase() || "●"}</span>}
    {mobile && <span>{t("Profile", "පැතිකඩ")}</span>}
  </Link>;
}

function PublicHeader({ children }) {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const { account, profilePicture } = useProfileSummary();
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-2">
        <Brand subtitle={t("Sri Lankan Legal Guide", "ශ්‍රී ලංකා නීති මාර්ගෝපදේශය")} />

        <nav aria-label="Main" className="hidden flex-wrap items-center justify-end gap-1 md:flex">
          {children ?? (
            <>
              {PUBLIC_LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} className={navLinkClass}>{t(l.label)}</NavLink>
              ))}
              <NavLink to="/contact" className={navLinkClass}>{t("Contact us")}</NavLink>
              {account?.role === "admin" && <NavLink to="/admin" className={navLinkClass}>{t("Admin dashboard", "පරිපාලක පුවරුව")}</NavLink>}
              {account ? <ProfileLink account={account} profilePicture={profilePicture}/> : <><Link to="/register" className={`${headerBtn.primary} ml-3`}>{t("Create account")}</Link><NavLink to="/login" className={navLinkClass}>{t("Sign in")}</NavLink></>}
              <button type="button" onClick={() => setLanguage(language === "en" ? "si" : "en")} className="ml-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50" aria-label={language === "en" ? "Switch to Sinhala" : "Switch to English"}>{language === "en" ? "සිංහල" : "English"}</button>
            </>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          className="-mr-2 rounded-md p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 md:hidden"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Main" className="absolute inset-x-0 top-full border-b border-slate-200 bg-white px-5 pb-5 pt-2 shadow-lg md:hidden">
          {children ?? (
            <div className="flex flex-col gap-1">
              {PUBLIC_LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} className={mobileLinkClass}>{t(l.label)}</NavLink>
              ))}
              <NavLink to="/contact" className={mobileLinkClass}>{t("Contact us")}</NavLink>
              {account?.role === "admin" && <NavLink to="/admin" className={mobileLinkClass}>{t("Admin dashboard", "පරිපාලක පුවරුව")}</NavLink>}
              {account ? <ProfileLink account={account} profilePicture={profilePicture} mobile/> : <Link to="/register" className={`${headerBtn.primary} mt-3 h-11 text-base`}>{t("Create account")}</Link>}
              <button type="button" onClick={() => setLanguage(language === "en" ? "si" : "en")} className="mt-3 h-11 rounded-md border border-slate-300 px-4 text-left font-semibold text-blue-800">{language === "en" ? "සිංහල" : "English"}</button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}

function DashboardHeader({ subtitle = "Administrator dashboard", children }) {
  const { language, setLanguage, t } = useLanguage();
  const { account, profilePicture } = useProfileSummary();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-3">
        <Brand to="/admin" subtitle={t(subtitle)} />
        <div className="flex flex-wrap items-center gap-2"><Link to="/admin" className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">{t("Dashboard", "පුවරුව")}</Link><Link to="/admin/site-content" className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">{t("Site management", "අඩවි කළමනාකරණය")}</Link>{children}<button type="button" onClick={() => setLanguage(language === "en" ? "si" : "en")} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-blue-800">{language === "en" ? "සිංහල" : "English"}</button>{account && <ProfileLink account={account} profilePicture={profilePicture}/>}</div>
      </div>
    </header>
  );
}

function WorkspaceHeader({ onBrandClick, children }) {
  const { language, setLanguage, t } = useLanguage();
  const { account, profilePicture } = useProfileSummary();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white text-slate-800 shadow-sm">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-3">
        <Brand to="/admin/documents" subtitle={t("Review workspace", "සමාලෝචන අවකාශය")} onClick={onBrandClick} />
        <nav aria-label="Workspace" className="flex flex-wrap items-center gap-2 text-sm"><Link to="/admin" className="rounded-md px-3 py-2 font-medium text-slate-700 hover:bg-slate-100">{t("Dashboard", "පුවරුව")}</Link>{children}<button type="button" onClick={() => setLanguage(language === "en" ? "si" : "en")} className="rounded-md border border-slate-300 px-3 py-2 font-semibold text-blue-800">{language === "en" ? "සිංහල" : "English"}</button>{account && <ProfileLink account={account} profilePicture={profilePicture}/>}</nav>
      </div>
    </header>
  );
}

export default function Header({ variant = "public", subtitle, onBrandClick, children }) {
  switch (variant) {
    case "workspace": return <WorkspaceHeader onBrandClick={onBrandClick}>{children}</WorkspaceHeader>;
    case "dashboard": return <DashboardHeader subtitle={subtitle}>{children}</DashboardHeader>;
    default: return <PublicHeader>{children}</PublicHeader>;
  }
}
