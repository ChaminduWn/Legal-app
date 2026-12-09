import { Link } from "react-router-dom";

export default function Brand({ to = "/home", dark = false, subtitle = "Sri Lankan Legal Guide", onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="group flex items-center gap-3 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500"
    >
      <span
        aria-hidden="true"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-md text-[22px] leading-none ring-1 ring-inset"
        style={{
          fontFamily: "'Noto Serif Sinhala','Iskoola Pota',serif",
          background: "var(--logo-bg)",
          color: "var(--logo-fg)",
          "--tw-ring-color": "var(--logo-ring)",
        }}
      >
        නී
      </span>
      <span className="leading-none">
        <span className={`block font-serif text-xl font-bold tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>Neethi</span>
        {subtitle && (
          <span className={`mt-1 block text-[11px] font-medium ${dark ? "text-amber-200/90" : "text-slate-500"}`}>{subtitle}</span>
        )}
      </span>
    </Link>
  );
}
