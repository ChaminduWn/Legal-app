import { Link } from "react-router-dom";

export default function Footer({ variant = "public" }) {
  if (variant === "workspace")
    return <footer className="border-t border-slate-200 px-5 py-4 text-center text-xs text-slate-500">Neethi document review workspace. Publication is always an explicit step.</footer>;
  if (variant === "dashboard")
    return <footer className="mx-auto max-w-7xl px-5 py-8 text-sm text-slate-500">Neethi administrator workspace</footer>;
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-5 px-5 py-8 md:grid-cols-[1fr_auto] md:items-center">
        <p className="max-w-xl text-sm leading-6 text-slate-600">
          <strong className="font-semibold text-slate-800">General legal information only.</strong>{" "}
          Neethi explains published Sri Lankan sources. It is not legal advice and cannot replace a lawyer.
        </p>
        <nav aria-label="Footer" className="flex gap-5 text-sm font-medium text-slate-600">
          <Link className="hover:text-slate-950" to="/evaluation">Search evaluation</Link>
          <Link className="hover:text-slate-950" to="/login">Sign in</Link>
        </nav>
      </div>
    </footer>
  );
}
