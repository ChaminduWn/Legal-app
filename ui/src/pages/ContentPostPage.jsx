import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import { deleteJson, getJson, postJson } from "../api/client.js";
import useLanguage from "../hooks/useLanguage.jsx";
import { field, label, panel, primary } from "../shared/classes.js";
import ReadingControls from "../components/ReadingControls.jsx";

function embedSource(raw) {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (["youtube.com", "m.youtube.com"].includes(host)) {
      const id = url.searchParams.get("v") || url.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1];
      return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === "youtu.be") { const id = url.pathname.slice(1); return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null; }
    if (["facebook.com", "m.facebook.com", "fb.watch"].includes(host)) return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(raw)}&show_text=false`;
  } catch { return null; }
  return null;
}

export default function ContentPostPage() {
  const { kind, slug } = useParams(); const { t } = useLanguage();
  const [post, setPost] = useState(null), [error, setError] = useState(""), [comment, setComment] = useState(""), [notice, setNotice] = useState("");
  async function load() { try { setPost(await getJson(`/api/content/posts/${encodeURIComponent(slug)}`)); setError(""); } catch (e) { setError(e.message); } }
  useEffect(() => { load(); }, [slug]);
  async function toggleLike() { setNotice(""); try { const value = post.liked ? await deleteJson(`/api/content/posts/${post.id}/likes`) : await postJson(`/api/content/posts/${post.id}/likes`, {}); setPost(current => ({ ...current, liked: value.liked, like_count: value.like_count })); } catch (e) { setNotice(`${e.message} · ${t("Sign in to continue.", "ඉදිරියට යාමට පුරනය වන්න.")}`); } }
  async function submitComment(event) { event.preventDefault(); setNotice(""); try { await postJson(`/api/content/posts/${post.id}/comments`, { body: comment }); setComment(""); await load(); } catch (e) { setNotice(e.message); } }
  const backTo = kind === "blog" ? "/blog" : kind === "news" ? "/news" : "/advertisements";
  const video = post?.video_url ? embedSource(post.video_url) : null;
  return <SiteLayout><main className="mx-auto max-w-4xl px-5 py-10">
    <Link className="text-sm font-semibold text-blue-800 hover:underline" to={backTo}>← {t("Back to", "ආපසු") } {kind === "blog" ? t("Blog", "බ්ලොග්") : kind === "news" ? t("News", "පුවත්") : t("Advertisements", "දැන්වීම්")}</Link>
    {error && <section className={`${panel} mt-5`}><p>{t("This post is unavailable or still awaiting approval.", "මෙම ලිපිය නොමැත, නැතහොත් අනුමැතිය අපේක්ෂාවෙන් පවතී.")}</p></section>}
    {post && <article className="mt-5"><ReadingControls />
      {post.thumbnail_id && <img src={`/api/content/assets/${post.thumbnail_id}`} alt="" className="mb-7 max-h-[480px] w-full rounded-2xl object-cover"/>}
      <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-700">{post.category}</p><h1 className="mt-3 font-serif text-4xl font-bold leading-tight text-slate-950">{post.heading}</h1>{post.subheading && <p className="mt-3 text-xl text-slate-600">{post.subheading}</p>}
      <div className="mt-5 flex flex-wrap gap-4 text-sm text-slate-500"><time>{t("Published", "පළ කළේ")} {post.published_at && new Date(post.published_at).toLocaleDateString()}</time>{post.external_url && <a href={post.external_url} className="text-blue-800 underline" target="_blank" rel="noreferrer">{t("More information", "වැඩි විස්තර")}</a>}</div>
      <div className={`${panel} reading-content mt-7 whitespace-pre-wrap text-[16px] leading-8 text-slate-800`}>{post.body}</div>
      {video && <section className="mt-7 overflow-hidden rounded-xl border border-slate-200 bg-black"><iframe className="aspect-video w-full" src={video} title={t("Embedded video", "ඇතුළත් කළ වීඩියෝව")} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></section>}
      {post.assets?.some(asset => asset.kind === "image") && <div className="mt-7 grid gap-4 sm:grid-cols-2">{post.assets.filter(asset => asset.kind === "image").map(asset => <img key={asset.id} src={asset.url} alt="" className="w-full rounded-xl object-cover"/>)}</div>}
      {post.assets?.some(asset => asset.kind === "pdf") && <section className={`${panel} mt-7`}><h2 className="font-semibold">{t("Attached documents", "අමුණා ඇති ලේඛන")}</h2><ul className="mt-3 space-y-2">{post.assets.filter(asset => asset.kind === "pdf").map(asset => <li key={asset.id}><a className="text-blue-800 underline" href={asset.url} target="_blank" rel="noreferrer">{asset.original_name} · PDF</a></li>)}</ul></section>}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-4"><button className={`${primary} ${post.liked ? "!bg-blue-950" : ""}`} onClick={toggleLike}>♥ {post.liked ? t("Liked", "කැමති") : t("Like", "කැමතියි")} · {post.like_count}</button><p className="text-right text-sm text-slate-600">{t("By", "කර්තෘ")} <strong className="text-slate-900">{post.author_name}</strong></p></div>
      {notice && <p role="status" className="mt-3 text-sm text-blue-800">{notice} <Link className="underline" to="/login">{t("Sign in", "පුරනය වන්න")}</Link></p>}
      {kind === "blog" && <section className="mt-8"><h2 className="font-serif text-2xl font-semibold text-slate-950">{t("Comments", "අදහස්")} ({post.comment_count})</h2><div className="mt-4 space-y-3">{post.comments?.map(item => <article className="rounded-lg border border-slate-200 bg-white p-4" key={item.id}><p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.body}</p><p className="mt-2 text-xs text-slate-500">{item.author_name} · {new Date(item.created_at).toLocaleString()}</p></article>)}</div><form className="mt-5" onSubmit={submitComment}><label className={label}>{t("Add a comment", "අදහසක් එක් කරන්න")}<textarea className={field} rows="3" maxLength="2000" required value={comment} onChange={e=>setComment(e.target.value)}/></label><button className={`${primary} mt-3`}>{t("Post comment", "අදහස පළ කරන්න")}</button></form></section>}
    </article>}
  </main></SiteLayout>;
}
