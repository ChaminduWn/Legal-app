import SiteLayout from "../components/layout/SiteLayout.jsx";

export default function NotFoundPage() {
  return <SiteLayout><main className="mx-auto max-w-3xl px-5 py-16"><h1 className="text-3xl font-bold text-slate-950">Page not found</h1><p className="mt-3 text-slate-600">That page is not part of this application.</p><a className="mt-5 inline-block text-blue-700 underline" href="/home">Return to the home page</a></main></SiteLayout>;
}
