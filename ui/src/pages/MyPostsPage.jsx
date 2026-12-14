import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import { getJson } from "../api/client.js";
import useLanguage from "../hooks/useLanguage.jsx";
import { panel, primary } from "../shared/classes.js";

export default function MyPostsPage() {
  const navigate = useNavigate(), location = useLocation(); const { t } = useLanguage();
  const [posts, setPosts] = useState([]), [error, setError] = useState("");
  useEffect(() => { getJson("/api/content/mine").then(setPosts).catch(() => navigate("/login?next=/blog/mine", { replace: true })); }, [navigate]);
  const statusLabel = { pending: t("Awaiting admin approval", "පරිපාලක අනුමැතිය අපේක්ෂාවෙන්"), published: t("Published", "පළ කර ඇත"), rejected: t("Needs changes", "වෙනස්කම් අවශ්‍යයි") };
  return <SiteLayout><main className="mx-auto max-w-5xl px-5 py-10"><div className="flex items-end justify-between gap-4"><div><h1 className="font-serif text-3xl font-bold text-slate-950">{t("My submissions", "මගේ ඉදිරිපත් කිරීම්")}</h1><p className="mt-2 text-slate-600">{t("Check your post review status here.", "ඔබගේ ලිපි සමාලෝචන තත්ත්වය මෙහි බලන්න.")}</p></div><Link className={primary} to="/blog/write">{t("Write a post", "ලිපියක් ලියන්න")}</Link></div>
    {location.state?.submitted && <p role="status" className="mt-5 rounded-lg bg-blue-50 p-4 text-blue-900">{t("Your post was submitted and is waiting for admin approval.", "ඔබගේ ලිපිය යොමු කර ඇති අතර පරිපාලක අනුමැතිය අපේක්ෂාවෙන් ඇත.")}</p>}
    {error && <p role="alert" className="mt-5 text-red-700">{error}</p>}
    <div className="mt-6 space-y-3">{posts.map(post=><article key={post.id} className={`${panel} flex flex-wrap items-center justify-between gap-4`}><div><p className="text-xs font-bold uppercase text-blue-700">{post.category} · {statusLabel[post.status] || post.status}</p><h2 className="mt-1 font-serif text-xl font-semibold">{post.heading}</h2><time className="mt-1 block text-xs text-slate-500">{new Date(post.created_at).toLocaleDateString()}</time>{post.rejection_reason&&<p className="mt-2 text-sm text-red-700"><strong>{t("Admin reason:","පරිපාලක හේතුව:")}</strong> {post.rejection_reason}</p>}{post.scheduled_at&&<p className="mt-1 text-xs text-blue-700">{t("Scheduled:","කාලසටහන්ගත කර ඇත:")} {new Date(post.scheduled_at).toLocaleString()}</p>}</div>{post.status === "published" && <Link className="text-sm text-blue-800 underline" to={`/blog/${post.slug}`}>{t("View post", "ලිපිය බලන්න")}</Link>}</article>)}{!posts.length && <section className={`${panel} py-12 text-center text-slate-600`}>{t("You haven’t submitted a post yet.", "ඔබ තවම ලිපියක් යොමු කර නැත.")}</section>}</div>
  </main></SiteLayout>;
}
