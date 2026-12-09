import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import { getJson } from "../api/client.js";
import useLanguage from "../hooks/useLanguage.jsx";
import { panel } from "../shared/classes.js";

export default function AuthorPage() {
  const { username } = useParams();
  const { t } = useLanguage();
  const [author, setAuthor] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { getJson(`/api/authors/${encodeURIComponent(username)}`).then(setAuthor).catch(e => setError(e.message)); }, [username]);
  return <SiteLayout><main className="mx-auto max-w-3xl px-5 py-12">
    <Link className="text-sm font-medium text-blue-700 hover:underline" to="/home">← {t("Home", "මුල් පිටුව")}</Link>
    {error ? <section className={`${panel} mt-5`}><h1 className="font-serif text-3xl font-bold">{t("Author profile unavailable", "ලේඛක පැතිකඩ නොමැත")}</h1><p className="mt-2 text-slate-600">{t("This person has not enabled a public author profile.", "මෙම පුද්ගලයා පොදු ලේඛක පැතිකඩක් සක්‍රිය කර නැත.")}</p></section> : author && <section className={`${panel} mt-5`}>
      <div className="flex items-center gap-4">{author.profile_picture ? <img src={author.profile_picture} alt="" className="h-20 w-20 rounded-full object-cover"/> : <span className="grid h-20 w-20 place-items-center rounded-full bg-blue-800 font-serif text-3xl font-bold text-white">{author.display_name?.[0]?.toUpperCase()}</span>}
        <div><p className="text-xs font-semibold uppercase tracking-wider text-blue-700">{t("Neethi author", "නීති ලේඛක")}</p><h1 className="mt-1 font-serif text-3xl font-bold text-slate-950">{author.display_name}</h1><p className="text-sm text-slate-500">@{author.username}</p></div>
      </div>
      {author.district && <p className="mt-5 text-sm text-slate-600">{t("District", "දිස්ත්‍රික්කය")}: {author.district}</p>}
      {author.bio && <p className="mt-5 whitespace-pre-line leading-7 text-slate-700">{author.bio}</p>}
      <div className="mt-5 flex flex-wrap gap-4 text-sm">{author.linkedin_url && <a className="text-blue-800 underline" href={author.linkedin_url} target="_blank" rel="noreferrer">LinkedIn</a>}{author.website_url && <a className="text-blue-800 underline" href={author.website_url} target="_blank" rel="noreferrer">{t("Personal website", "පුද්ගලික වෙබ් අඩවිය")}</a>}</div>
      <p className="mt-7 border-t border-slate-200 pt-4 text-xs text-slate-500">{t("Public legal articles by this author will appear here when publishing is available.", "ප්‍රකාශන පහසුකම සූදානම් වූ විට මෙම ලේඛකයාගේ පොදු නීති ලිපි මෙහි පෙන්වනු ඇත.")}</p>
    </section>}
  </main></SiteLayout>;
}
