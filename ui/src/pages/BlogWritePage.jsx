import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import { getJson, postForm, postJson } from "../api/client.js";
import useLanguage from "../hooks/useLanguage.jsx";
import { field, label, panel, primary } from "../shared/classes.js";

export default function BlogWritePage() {
  const navigate = useNavigate(); const { t } = useLanguage();
  const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  useEffect(() => { getJson("/api/auth/me").catch(() => navigate("/login?next=/blog/write", { replace: true })); }, [navigate]);
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const files = { thumbnail: form.elements.thumbnail.files[0], image: [...form.elements.photos.files], pdf: [...form.elements.pdfs.files] };
    try {
      const post = await postJson("/api/content/posts", { kind: "blog", category: values.category, heading: values.heading, subheading: values.subheading || null, excerpt: values.excerpt, body: values.body, video_url: values.video_url || null, external_url: values.external_url || null });
      const uploads = [...(files.thumbnail ? [["thumbnail", files.thumbnail]] : []), ...files.image.map(file => ["image", file]), ...files.pdf.map(file => ["pdf", file])];
      for (const [kind, file] of uploads) { const data = new FormData(); data.append("kind", kind); data.append("file", file); await postForm(`/api/content/posts/${post.id}/assets`, data); }
      navigate("/blog/mine", { state: { submitted: true } });
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }
  return <SiteLayout><main className="mx-auto max-w-3xl px-5 py-10"><Link to="/blog" className="text-sm font-semibold text-blue-800 hover:underline">← {t("Back to blog", "බ්ලොග් වෙත ආපසු")}</Link><section className={`${panel} mt-5`}><p className="text-xs font-bold uppercase tracking-wider text-blue-700">{t("Community blog", "ප්‍රජා බ්ලොග්")}</p><h1 className="mt-2 font-serif text-3xl font-bold text-slate-950">{t("Write a post", "ලිපියක් ලියන්න")}</h1><p className="mt-2 text-sm text-slate-600">{t("Your post goes to the admin review queue and appears publicly only after approval.", "ඔබගේ ලිපිය පරිපාලක සමාලෝචනයට යොමු කරනු ලබන අතර අනුමැතියෙන් පසුව පමණක් ප්‍රසිද්ධ වේ.")}</p>
    <form className="mt-6 space-y-4" onSubmit={submit}>
      <label className={label}>{t("Category", "වර්ගය")}<input required minLength="2" maxLength="80" name="category" className={field}/></label>
      <label className={label}>{t("Heading", "මාතෘකාව")}<input required minLength="3" maxLength="180" name="heading" className={field}/></label>
      <label className={label}>{t("Subheading (optional)", "උපමාතෘකාව (විකල්ප)")}<input maxLength="240" name="subheading" className={field}/></label>
      <label className={label}>{t("Short introduction", "කෙටි හැඳින්වීම")}<textarea rows="2" maxLength="500" name="excerpt" className={field}/></label>
      <label className={label}>{t("Post text", "ලිපියේ පෙළ")}<textarea required minLength="20" maxLength="50000" rows="12" name="body" className={field}/></label>
      <label className={label}>{t("YouTube or Facebook video link (optional)", "YouTube හෝ Facebook වීඩියෝ සබැඳිය (විකල්ප)")}<input type="url" name="video_url" placeholder="https://youtube.com/…" className={field}/></label>
      <label className={label}>{t("Related link (optional)", "අදාළ සබැඳිය (විකල්ප)")}<input type="url" name="external_url" placeholder="https://…" className={field}/></label>
      <label className={label}>{t("Thumbnail image", "කුඩා පෙරදසුන් ඡායාරූපය")}<input type="file" name="thumbnail" accept="image/jpeg,image/png,image/webp" className={field}/><span className="mt-1 block text-xs font-normal text-slate-500">JPG, PNG, WebP · 8 MB max</span></label>
      <label className={label}>{t("Photos", "ඡායාරූප")}<input type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp" className={field}/><span className="mt-1 block text-xs font-normal text-slate-500">JPG, PNG, WebP · 8 MB each</span></label>
      <label className={label}>{t("PDF documents", "PDF ලේඛන")}<input type="file" name="pdfs" multiple accept="application/pdf,.pdf" className={field}/><span className="mt-1 block text-xs font-normal text-slate-500">20 MB max each</span></label>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button className={primary} disabled={saving}>{saving ? t("Submitting…", "යොමු කරමින්…") : t("Submit for approval", "අනුමැතිය සඳහා යොමු කරන්න")}</button>
    </form>
  </section></main></SiteLayout>;
}
