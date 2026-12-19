import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import { getJson } from "../api/client.js";
import useLanguage from "../hooks/useLanguage.jsx";
import { panel } from "../shared/classes.js";

const pageText = {
  news: { title: ["News", "පුවත්"], intro: ["Updates and announcements from Neethi.", "නීති වෙතින් යාවත්කාලීන සහ නිවේදන."] },
  advertisement: { title: ["Advertisements", "දැන්වීම්"], intro: ["Notices and services shared with our community.", "අපගේ ප්‍රජාව සමඟ බෙදාගන්නා දැන්වීම් සහ සේවා."] },
  blog: { title: ["Neethi blog", "නීති බ්ලොග්"], intro: ["Articles and perspectives from our community.", "අපගේ ප්‍රජාවේ ලිපි සහ අදහස්."] },
};

export default function EditorialListPage({ kind }) {
  const { t } = useLanguage(); const [posts, setPosts] = useState([]); const [error, setError] = useState(""); const [query, setQuery] = useState(""); const [category, setCategory] = useState("all");
  useEffect(() => { getJson(`/api/content/posts?kind=${kind}`).then(setPosts).catch(e => setError(e.message)); }, [kind]);
  const text = pageText[kind]; const target = post => kind === "blog" ? `/blog/${post.slug}` : `/content/${kind}/${post.slug}`;
  const categories = useMemo(() => ["all", ...new Set(posts.map(post => post.category).filter(Boolean))], [posts]);
  const visiblePosts = useMemo(() => posts.filter(post => { const haystack = `${post.heading} ${post.subheading || ""} ${post.excerpt || ""} ${post.body || ""}`.toLowerCase(); return (category === "all" || post.category === category) && (!query.trim() || haystack.includes(query.toLowerCase().trim())); }), [posts, category, query]);
  return <SiteLayout><main className="mx-auto max-w-6xl px-5 py-12"><section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 px-6 py-6 text-white shadow-lg sm:px-9 sm:py-8"><span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-blue-800"><span className="h-2 w-2 rounded-full bg-sky-400" /> Neethi {kind === "advertisement" ? "advertisements" : kind}</span><h1 className="mt-4 font-serif text-3xl font-bold tracking-tight sm:text-4xl">{t(...text.title)}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100 sm:text-base">{t(...text.intro)}</p></section>
    <div className="mt-7 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row"><input value={query} onChange={e => setQuery(e.target.value)} placeholder={kind === "blog" ? "Search articles..." : `Search ${kind === "advertisement" ? "advertisements" : "news"}...`} className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100" /><select value={category} onChange={e => setCategory(e.target.value)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-700">{categories.map(item => <option key={item} value={item}>{item === "all" ? "All categories" : item}</option>)}</select></div>
    {error && <p role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-red-800">{error}</p>}{!error && !visiblePosts.length && <section className={`${panel} mt-8 py-14 text-center text-slate-600`}>{posts.length ? "No matching results found." : t("Nothing has been published here yet.", "මෙහි තවම කිසිවක් පළ කර නැත.")}</section>}
    <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{visiblePosts.map(post => <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" key={post.id}>{post.thumbnail_id && <Link to={target(post)}><img className="h-48 w-full object-cover" src={`/api/content/assets/${post.thumbnail_id}`} alt="" /></Link>}<div className="p-5"><p className="text-xs font-bold uppercase tracking-wide text-blue-700">{post.category}</p><h2 className="mt-2 font-serif text-xl font-semibold text-slate-950"><Link className="hover:text-blue-800" to={target(post)}>{post.heading}</Link></h2>{post.subheading && <p className="mt-1 text-sm font-medium text-slate-600">{post.subheading}</p>}<p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{post.excerpt || post.body}</p><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500"><time>{post.published_at && new Date(post.published_at).toLocaleDateString()}</time><span>{post.like_count} ♥ · {post.comment_count} {t("comments", "අදහස්")}</span></div></div></article>)}</div>
  </main></SiteLayout>;
}
