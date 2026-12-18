import { Link } from "react-router-dom";
import SiteLayout from "../components/layout/SiteLayout.jsx";

export default function QuietGardenPage() {
  return <SiteLayout><main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
    <Link to="/student-support" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-800 hover:underline">
      <span aria-hidden="true">←</span> Back to Student Support
    </Link>
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-black shadow-sm">
      <iframe title="Quiet Garden" src="/Quiet%20Garden.html" className="h-[calc(85vh-12.75rem)] min-h-[560px] w-full border-0" />
    </div>
  </main></SiteLayout>;
}
