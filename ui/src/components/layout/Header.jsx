import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import Brand from "./Brand.jsx";
import useLanguage from "../../hooks/useLanguage.jsx";
import useProfileSummary from "../../hooks/useProfileSummary.js";
import useAuth from "../../hooks/useAuth.js";

const base =
  "inline-flex h-9.5 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-50";

export const headerBtn = {
  primary: `${base} bg-gradient-to-r from-[#151b54] via-[#1d2770] to-[#2e4097] text-white shadow-md shadow-[#151b54]/20 hover:from-[#1b246e] hover:to-[#3c50b3] hover:shadow-lg hover:shadow-[#151b54]/30`,
  secondary: `${base} border border-slate-300 bg-white text-slate-800 shadow-xs hover:border-slate-400 hover:bg-slate-50`,
  success: `${base} bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 focus-visible:outline-emerald-600`,
  danger: `${base} bg-red-600 text-white shadow-md shadow-red-600/20 hover:bg-red-700 focus-visible:outline-red-600`,
  darkGhost: `${base} border border-white/20 text-white hover:bg-white/10`,
  darkPrimary: `${base} bg-amber-400 text-slate-950 hover:bg-amber-300`,
};

const PUBLIC_LINKS = [
  { to: "/tools", label: "Legal tools" },
  { to: "/news", label: "News" },
  { to: "/advertisements", label: "Advertisements" },
  { to: "/student-support", label: "Student support" },
  { to: "/blog", label: "Blog" },
  { to: "/evaluation", label: "Search evaluation" },
];

const navLinkClass = ({ isActive }) =>
  `relative rounded-lg px-3.5 py-1.5 text-[13.5px] font-medium transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
    isActive
      ? "bg-gradient-to-r from-[#151b54] to-[#2e4097] font-semibold text-white shadow-sm shadow-[#151b54]/25"
      : "text-slate-700 hover:bg-blue-50/90 hover:text-[#151b54]"
  }`;

const mobileLinkClass = ({ isActive }) =>
  `block rounded-xl px-3.5 py-3 text-base font-medium transition-colors ${
    isActive
      ? "bg-gradient-to-r from-[#151b54] to-[#2e4097] font-semibold text-white shadow-sm"
      : "text-slate-700 hover:bg-blue-50/80 hover:text-[#151b54]"
  }`;

function useHeaderScrolled() {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 16);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return scrolled;
}

function HeaderAccentBar() {
  return (
    <div
      aria-hidden="true"
      className="h-[3px] w-full bg-gradient-to-r from-[#151b54] via-[#3c50b3] to-black"
    />
  );
}

/** Solid black language switcher pill shared across all headers. */
export function LanguageSwitch({ mobile = false, className = "" }) {
  const { language, setLanguage } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => setLanguage(language === "en" ? "si" : "en")}
      aria-label={language === "en" ? "Switch to Sinhala" : "Switch to English"}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-black font-semibold text-white shadow-md shadow-black/15 ring-1 ring-black transition-colors duration-200 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${mobile ? "h-11 w-full px-4 text-base" : "h-9.5 px-3.5 text-sm"
        } ${className}`}
    >
      <svg
        className="h-4 w-4 shrink-0 text-zinc-300"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <span>{language === "en" ? "සිංහල" : "English"}</span>
    </button>
  );
}

function SignInButton({ mobile = false, className = "" }) {
  const { t } = useLanguage();
  return (
    <Link
      to="/login"
      className={`${headerBtn.primary} ${mobile ? "h-11 w-full text-base" : ""} ${className}`}
    >
      {t("Sign in")}
    </Link>
  );
}

/** Steady red sign-out button matching header action button sizing. */
export function SignOutButton({ onClick, className = "" }) {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${headerBtn.danger} ${className}`}
    >
      {t("Sign out", "ඉවත් වන්න")}
    </button>
  );
}

const headerShellClass = (scrolled, baseShadow = "shadow-none") =>
  `sticky top-0 z-40 border-b border-[#2e4097]/30 backdrop-blur-md transition-[box-shadow,background-color,border-color] duration-300 ${
    scrolled
      ? "border-[#2e4097]/45 bg-white/75 shadow-[0_12px_32px_-12px_rgba(21,27,84,0.22)] supports-[backdrop-filter]:bg-white/65"
      : `bg-white/60 supports-[backdrop-filter]:bg-white/50 ${baseShadow}`
  }`;

const navDockClass =
  "hidden rounded-xl border border-[#2e4097]/35 bg-white/70 p-1 shadow-[0_2px_12px_-4px_rgba(21,27,84,0.12)] lg:block";

function InteractiveNav({ label, children, className = "", wrapperClassName = "" }) {
  return (
    <nav aria-label={label} className={wrapperClassName}>
      <div className={`flex flex-wrap items-center gap-1 ${className}`}>
        {children}
      </div>
    </nav>
  );
}

function ProfileLink({ account, profilePicture, mobile = false }) {
  const { t } = useLanguage();
  const auth = useAuth();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => setPhotoFailed(false), [profilePicture]);
  async function logout() { await auth.signOut(); location.assign("/home"); }
  return (
    <div className={`relative ${mobile ? "w-full" : ""}`}>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-haspopup="menu" aria-label={t("Open profile menu", "පැතිකඩ මෙනුව විවෘත කරන්න")} title={t("Profile", "පැතිකඩ")} className={`${mobile ? "h-11 w-full justify-start gap-2.5 rounded-xl px-2 text-sm font-semibold text-slate-700 hover:bg-blue-50/70" : "h-9.5 w-9.5 justify-center rounded-full hover:opacity-90"} inline-flex items-center transition-opacity duration-200`}>
      {profilePicture && !photoFailed ? (
        <img
          src={profilePicture}
          alt=""
          className={`${mobile ? "h-8 w-8" : "h-9.5 w-9.5"} rounded-full object-cover`}
          onError={() => setPhotoFailed(true)}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`${mobile ? "h-8 w-8 text-xs" : "h-9.5 w-9.5 text-sm"} grid place-items-center rounded-full bg-blue-100 font-bold text-[#151b54]`}
        >
          {account?.display_name?.trim()?.[0]?.toUpperCase() || "●"}
        </span>
      )}
      {mobile && <span>{t("Profile", "පැතිකඩ")}</span>}
      </button>
      {open && <div role="menu" className={`absolute right-0 z-50 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 text-sm shadow-xl ${mobile ? "left-0 right-auto" : ""}`}>
        <Link to={account?.role === "admin" ? "/admin" : "/account/profile"} role="menuitem" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-slate-700 hover:bg-blue-50">{account?.role === "admin" ? t("Admin dashboard", "පරිපාලක පුවරුව") : t("Profile settings", "පැතිකඩ සැකසුම්")}</Link>
        <button type="button" role="menuitem" onClick={logout} className="block w-full rounded-lg px-3 py-2 text-left text-red-700 hover:bg-red-50">{t("Sign out", "ඉවත් වන්න")}</button>
      </div>}
    </div>
  );
}

function PublicHeader({ children }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const { account, profilePicture, loading } = useProfileSummary();
  const { pathname } = useLocation();
  const scrolled = useHeaderScrolled();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={headerShellClass(scrolled)}>
      <HeaderAccentBar />
      <div
        className={`relative mx-auto grid max-w-none grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 pl-[max(1.25rem,calc((100vw-1536px)/2))] pr-5 transition-[min-height,padding] duration-300 motion-reduce:transition-none lg:grid-cols-[1fr_auto_1fr] ${scrolled ? "min-h-14 py-2" : "min-h-[4.4rem] py-2.5"
          }`}
      >
        <Brand subtitle={t("Sri Lankan Legal Guide", "ශ්‍රී ලංකා නීති මාර්ගෝපදේශය")} />

        <div className="contents md:contents">
          {children ? (
            <InteractiveNav label="Main" className="justify-end gap-1">
              {children}
            </InteractiveNav>
          ) : (
            <>
              <InteractiveNav
                label="Main"
                wrapperClassName={navDockClass}
                className="justify-end gap-1"
              >
                {PUBLIC_LINKS.map((l) => (
                  <NavLink key={l.to} to={l.to} data-nav-item className={navLinkClass}>
                    {t(l.label)}
                  </NavLink>
                ))}
                <NavLink to="/contact" data-nav-item className={navLinkClass}>
                  {t("Contact us")}
                </NavLink>
                {account?.role === "admin" && (
                  <NavLink to="/admin" data-nav-item className={navLinkClass}>
                    {t("Admin dashboard", "පරිපාලක පුවරුව")}
                  </NavLink>
                )}
              </InteractiveNav>
              <div className="hidden items-center justify-self-end gap-2 lg:flex">
                <LanguageSwitch />
                {loading ? (
                  <span aria-hidden="true" className="h-9.5 w-9.5 animate-pulse rounded-full bg-slate-200" />
                ) : account ? (
                  <ProfileLink account={account} profilePicture={profilePicture} />
                ) : (
                  <SignInButton />
                )}
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          className="-mr-1 rounded-xl border border-slate-200/80 bg-white/70 p-2 text-slate-700 shadow-2xs transition-colors duration-200 hover:bg-white active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 md:hidden"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="header-mobile-menu absolute inset-x-0 top-full border-b border-slate-200/80 bg-white/80 px-5 pb-5 pt-3 shadow-xl backdrop-blur-md supports-[backdrop-filter]:bg-white/70 md:hidden"
        >
          {children ?? (
            <div className="flex flex-col gap-1">
              {PUBLIC_LINKS.map((l, index) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  style={{ animationDelay: `${index * 35}ms` }}
                  className={`${mobileLinkClass} header-mobile-item`}
                >
                  {t(l.label)}
                </NavLink>
              ))}
              <NavLink
                to="/contact"
                style={{ animationDelay: `${PUBLIC_LINKS.length * 35}ms` }}
                className={`${mobileLinkClass} header-mobile-item`}
              >
                {t("Contact us")}
              </NavLink>
              {account?.role === "admin" && (
                <NavLink
                  to="/admin"
                  style={{ animationDelay: `${(PUBLIC_LINKS.length + 1) * 35}ms` }}
                  className={`${mobileLinkClass} header-mobile-item`}
                >
                  {t("Admin dashboard", "පරිපාලක පුවරුව")}
                </NavLink>
              )}
              <div className="mt-3 flex flex-col gap-2.5 border-t border-slate-200/80 pt-3">
                {account ? (
                  <ProfileLink account={account} profilePicture={profilePicture} mobile />
                ) : (
                  <SignInButton mobile />
                )}
                <LanguageSwitch mobile />
              </div>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}

function DashboardHeader({ subtitle = "Administrator dashboard", children }) {
  const { t } = useLanguage();
  const { account, profilePicture } = useProfileSummary();
  const scrolled = useHeaderScrolled();
  return (
    <header className={headerShellClass(scrolled)}>
      <HeaderAccentBar />
      <div
        className={`mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-5 transition-[min-height,padding] duration-300 motion-reduce:transition-none ${scrolled ? "min-h-14 gap-y-2 py-2" : "min-h-[4.4rem] gap-y-3 py-2.5"
          }`}
      >
        <Brand to="/admin" subtitle={t(subtitle)} />
            <div className="flex flex-wrap items-center gap-3">
              <InteractiveNav
                label="Administrator navigation"
                wrapperClassName={navDockClass}
                className="gap-1"
              >
                <NavLink to="/admin" end data-nav-item className={navLinkClass}>
                  {t("Dashboard", "පුවරුව")}
                </NavLink>
                <NavLink to="/admin/site-content" data-nav-item className={navLinkClass}>
                  {t("Site management", "අඩවි කළමනාකරණය")}
                </NavLink>
                {children}
              </InteractiveNav>
              <div className="flex items-center gap-2">
                <LanguageSwitch />
                {account && <ProfileLink account={account} profilePicture={profilePicture} />}
              </div>
          </div>
      </div>
    </header>
  );
}

function WorkspaceHeader({ onBrandClick, actions, onSignOut, children }) {
  const { t } = useLanguage();
  const scrolled = useHeaderScrolled();
  return (
    <header className={`${headerShellClass(scrolled)} text-slate-800`}>
      <HeaderAccentBar />
      <div
        className={`mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-x-6 px-5 transition-[min-height,padding] duration-300 motion-reduce:transition-none ${
          scrolled ? "min-h-14 gap-y-2 py-2" : "min-h-[4.4rem] gap-y-3 py-2.5"
        }`}
      >
        <Brand
          to="/admin/documents"
          subtitle={t("Review workspace", "සමාලෝචන අවකාශය")}
          onClick={onBrandClick}
        />
        <nav aria-label="Workspace" className="flex flex-wrap items-center gap-2">
          <Link to="/admin" className={headerBtn.primary}>
            {t("Dashboard", "පුවරුව")}
          </Link>
          {children}
          {actions}
          <LanguageSwitch />
        </nav>
      </div>
    </header>
  );
}

export default function Header({ variant = "public", subtitle, onBrandClick, actions, onSignOut, children }) {
  switch (variant) {
    case "workspace":
      return <WorkspaceHeader onBrandClick={onBrandClick} actions={actions} onSignOut={onSignOut}>{children}</WorkspaceHeader>;
    case "dashboard":
      return <DashboardHeader subtitle={subtitle}>{children}</DashboardHeader>;
    default:
      return <PublicHeader>{children}</PublicHeader>;
  }
}
