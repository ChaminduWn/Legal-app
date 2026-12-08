import Brand from "./Brand.jsx";

export function SiteHeader() {
  return <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><Brand/><nav className="flex items-center gap-4 text-sm"><a className="text-slate-600 hover:text-blue-700" href="/evaluation">Search evaluation</a><a className="text-slate-600 hover:text-blue-700" href="/login">Sign in</a><a className="rounded-lg bg-blue-700 px-3 py-2 font-semibold text-white hover:bg-blue-800" href="/register">Create account</a></nav></div></header>;
}

export function SiteFooter() {
  return <footer className="mx-auto max-w-6xl px-5 py-8 text-sm text-slate-500">General legal information only. This is not legal advice.</footer>;
}

export default function SiteLayout({ children }) {
  return <div className="min-h-screen bg-slate-50 text-slate-800"><SiteHeader/>{children}<SiteFooter/></div>;
}
