import { useEffect, useState } from "react";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import { getJson } from "../api/client.js";
import useLanguage from "../hooks/useLanguage.jsx";
import { panel } from "../shared/classes.js";

export default function StudentSupportPage() {
  const { language, t } = useLanguage(); const [content, setContent] = useState(null), [error, setError] = useState("");
  useEffect(() => { getJson("/api/content/pages/student-support").then(setContent).catch(e => setError(e.message)); }, []);
  const page = content?.[language] || content?.en;
  return <SiteLayout><main className="mx-auto max-w-4xl px-5 py-12"><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">Neethi</p>{error ? <p role="alert" className="mt-5 text-red-700">{error}</p> : page && <><h1 className="mt-3 font-serif text-4xl font-bold text-slate-950">{page.title}</h1><p className="mt-4 text-lg leading-8 text-slate-600">{page.intro}</p><article className={`${panel} mt-8 whitespace-pre-wrap leading-8 text-slate-700`}>{page.body}</article><p className="mt-6 text-sm text-slate-500">{t("General legal information only. For personal legal advice, contact a qualified lawyer.", "සාමාන්‍ය නීති තොරතුරු පමණි. පුද්ගලික නීති උපදෙස් සඳහා සුදුසුකම් ලත් නීතිඥයෙකු අමතන්න.")}</p></>}</main></SiteLayout>;
}
