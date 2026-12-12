import { useEffect, useRef, useState } from "react";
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
  `relative rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
    isActive ? "text-[#151b54]" : "text-slate-600 hover:text-[#151b54]"
  }`;

const mobileLinkClass = ({ isActive }) =>
  `block rounded-md px-3 py-3 text-base font-medium ${isActive ? "bg-blue-50 text-blue-800" : "text-slate-700 hover:bg-slate-50"}`;

function useHeaderScrolled() {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 16);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return scrolled;
}

function InteractiveNav({ label, children, className = "", wrapperClassName = "" }) {
  const navRef = useRef(null);
  const contentRef = useRef(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });
  const { pathname } = useLocation();

  function moveIndicator(link) {
    const content = contentRef.current;
    if (!link || !content) { setIndicator(current => ({ ...current, visible: false })); return; }
    const linkRect = link.getBoundingClientRect();
    const contentRect = content.getBoundingClientRect();
    setIndicator({ left: linkRect.left - contentRect.left, width: linkRect.width, visible: true });
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => moveIndicator(contentRef.current?.querySelector('a[data-nav-item][aria-current="page"]')));
    const resize = () => moveIndicator(contentRef.current?.querySelector('a[data-nav-item][aria-current="page"]'));
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); };
  }, [pathname]);

  function onPointerOver(event) {
    const link = event.target.closest?.("a[data-nav-item]");
    if (link && contentRef.current?.contains(link)) moveIndicator(link);
  }

  function onPointerMove(event) {
    const bounds = navRef.current?.getBoundingClientRect();
    if (!bounds) return;
    navRef.current.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
    navRef.current.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
  }

  function onPointerLeave() {
    moveIndicator(contentRef.current?.querySelector('a[data-nav-item][aria-current="page"]'));
  }

  return <nav ref={navRef} aria-label={label} onPointerOver={onPointerOver} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} className={`group/header-nav relative ${wrapperClassName}`}>
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-lg opacity-0 transition-opacity duration-200 group-hover/header-nav:opacity-100" style={{ background: "radial-gradient(150px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(21,27,84,.075), transparent 75%)" }} />
    <div ref={contentRef} className={`relative flex flex-wrap items-center gap-1 ${className}`}>
      <span aria-hidden="true" className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[#151b54] transition-[transform,width,opacity] duration-300 ease-out motion-reduce:transition-none ${indicator.visible ? "opacity-100" : "opacity-0"}`} style={{ width: indicator.width, transform: `translateX(${indicator.left}px)` }} />
      {children}
    </div>
  </nav>;
}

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
  const scrolled = useHeaderScrolled();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur transition-[box-shadow,background-color] duration-300 supports-[backdrop-filter]:bg-white/80 ${scrolled ? "shadow-md shadow-slate-900/10" : "shadow-none"}`}>
      <div className={`mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 transition-[min-height,padding] duration-300 motion-reduce:transition-none ${scrolled ? "min-h-14 py-1.5" : "min-h-16 py-2"}`}>
        <Brand subtitle={t("Sri Lankan Legal Guide", "ශ්‍රී ලංකා නීති මාර්ගෝපදේශය")} />

        <InteractiveNav label="Main" wrapperClassName="hidden md:block" className="justify-end gap-1">
          {children ?? (
            <>
              {PUBLIC_LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} data-nav-item className={navLinkClass}>{t(l.label)}</NavLink>
              ))}
              <NavLink to="/contact" data-nav-item className={navLinkClass}>{t("Contact us")}</NavLink>
              {account?.role === "admin" && <NavLink to="/admin" data-nav-item className={navLinkClass}>{t("Admin dashboard", "පරිපාලක පුවරුව")}</NavLink>}
              {account ? <ProfileLink account={account} profilePicture={profilePicture}/> : <><Link to="/register" className={`${headerBtn.primary} ml-3`}>{t("Create account")}</Link><NavLink to="/login" data-nav-item className={navLinkClass}>{t("Sign in")}</NavLink></>}
              <button type="button" onClick={() => setLanguage(language === "en" ? "si" : "en")} className="ml-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-blue-800 transition-colors duration-200 hover:bg-blue-50 active:scale-95" aria-label={language === "en" ? "Switch to Sinhala" : "Switch to English"}>{language === "en" ? "සිංහල" : "English"}</button>
            </>
          )}
        </InteractiveNav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          className="-mr-2 rounded-md p-2 text-slate-700 transition-colors duration-200 hover:bg-slate-100 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 md:hidden"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Main" className="header-mobile-menu absolute inset-x-0 top-full border-b border-slate-200 bg-white px-5 pb-5 pt-2 shadow-lg md:hidden">
          {children ?? (
            <div className="flex flex-col gap-1">
              {PUBLIC_LINKS.map((l, index) => (
                <NavLink key={l.to} to={l.to} style={{ animationDelay: `${index * 35}ms` }} className={`${mobileLinkClass} header-mobile-item`}>{t(l.label)}</NavLink>
              ))}
              <NavLink to="/contact" style={{ animationDelay: `${PUBLIC_LINKS.length * 35}ms` }} className={`${mobileLinkClass} header-mobile-item`}>{t("Contact us")}</NavLink>
              {account?.role === "admin" && <NavLink to="/admin" style={{ animationDelay: `${(PUBLIC_LINKS.length + 1) * 35}ms` }} className={`${mobileLinkClass} header-mobile-item`}>{t("Admin dashboard", "පරිපාලක පුවරුව")}</NavLink>}
              {account ? <ProfileLink account={account} profilePicture={profilePicture} mobile/> : <Link to="/register" className={`${headerBtn.primary} mt-3 h-11 text-base`}>{t("Create account")}</Link>}
              <button type="button" onClick={() => setLanguage(language === "en" ? "si" : "en")} className="mt-3 h-11 rounded-md border border-slate-300 px-4 text-left font-semibold text-blue-800 transition-colors duration-200 hover:bg-blue-50 active:scale-[.99]">{language === "en" ? "සිංහල" : "English"}</button>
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
  const scrolled = useHeaderScrolled();
  return (
    <header className={`sticky top-0 z-40 border-b border-slate-200 bg-white transition-[box-shadow,background-color] duration-300 ${scrolled ? "shadow-md shadow-slate-900/10" : "shadow-none"}`}>
      <div className={`mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-5 transition-[min-height,padding] duration-300 motion-reduce:transition-none ${scrolled ? "min-h-14 gap-y-2 py-1.5" : "min-h-16 gap-y-3 py-3"}`}>
        <Brand to="/admin" subtitle={t(subtitle)} />
        <InteractiveNav label="Administrator navigation" className="gap-2"><NavLink to="/admin" end data-nav-item className={navLinkClass}>{t("Dashboard", "පුවරුව")}</NavLink><NavLink to="/admin/site-content" data-nav-item className={navLinkClass}>{t("Site management", "අඩවි කළමනාකරණය")}</NavLink>{children}<button type="button" onClick={() => setLanguage(language === "en" ? "si" : "en")} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-blue-800 transition-colors duration-200 hover:bg-blue-50 active:scale-95">{language === "en" ? "සිංහල" : "English"}</button>{account && <ProfileLink account={account} profilePicture={profilePicture}/>}</InteractiveNav>
      </div>
    </header>
  );
}

function WorkspaceHeader({ onBrandClick, children }) {
  const { language, setLanguage, t } = useLanguage();
  const { account, profilePicture } = useProfileSummary();
  const scrolled = useHeaderScrolled();
  return (
    <header className={`sticky top-0 z-40 border-b border-slate-200 bg-white text-slate-800 transition-[box-shadow,background-color] duration-300 ${scrolled ? "shadow-md shadow-slate-900/10" : "shadow-sm"}`}>
      <div className={`flex flex-wrap items-center justify-between gap-x-6 px-5 transition-[min-height,padding] duration-300 motion-reduce:transition-none ${scrolled ? "min-h-14 gap-y-2 py-1.5" : "min-h-16 gap-y-3 py-3"}`}>
        <Brand to="/admin/documents" subtitle={t("Review workspace", "සමාලෝචන අවකාශය")} onClick={onBrandClick} />
        <InteractiveNav label="Workspace" className="gap-2 text-sm"><NavLink to="/admin" data-nav-item className={navLinkClass}>{t("Dashboard", "පුවරුව")}</NavLink>{children}<button type="button" onClick={() => setLanguage(language === "en" ? "si" : "en")} className="rounded-md border border-slate-300 px-3 py-2 font-semibold text-blue-800 transition-colors duration-200 hover:bg-blue-50 active:scale-95">{language === "en" ? "සිංහල" : "English"}</button>{account && <ProfileLink account={account} profilePicture={profilePicture}/>}</InteractiveNav>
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
