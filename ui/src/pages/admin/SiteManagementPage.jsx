import { useEffect, useState } from "react";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import { getJson, putJson } from "../../api/client.js";
import { field, label, panel, primary } from "../../shared/classes.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { showToast } from "../../components/ToastHost.jsx";

const homeFields = ["headline", "intro", "questionLabel", "placeholder", "privacyNotice", "submitButton"];
const contactFields = ["contactTitle", "contactIntro", "contactEmail", "contactPhone", "contactAddress", "contactHours"];
const titles = { headline: "Headline", intro: "Introduction", questionLabel: "Question label", placeholder: "Question placeholder", privacyNotice: "Privacy note", submitButton: "Search button", contactTitle: "Page title", contactIntro: "Introduction", contactEmail: "Email", contactPhone: "Phone", contactAddress: "Address", contactHours: "Reply time / hours" };

export default function SiteManagementPage() {
  const { t } = useLanguage();
  const [content, setContent] = useState(null), [messages, setMessages] = useState([]), [language, setLanguage] = useState("en"), [notice, setNotice] = useState(""), [error, setError] = useState(""), [saving, setSaving] = useState(false), [focusEnabled, setFocusEnabled] = useState(true);
  async function load() {
    try { const [site, inbox, focus] = await Promise.all([getJson("/api/site-content"), getJson("/api/admin/contact-messages"), getJson("/api/admin/settings/focus-mode")]); setContent(site); setMessages(inbox); setFocusEnabled(focus.enabled); setError(""); }
    catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);
  function setValue(key, value) { setContent(current => ({ ...current, [language]: { ...current[language], [key]: value } })); }
  async function save() { setSaving(true); setNotice(""); setError(""); try { await putJson("/api/admin/site-content", content); await putJson("/api/admin/settings/focus-mode", { enabled: focusEnabled }); setNotice(t("Changes saved and are now live.", "වෙනස්කම් සුරැකූ අතර දැන් ක්‍රියාත්මකයි.")); showToast(t("Site content saved and published.")); } catch (e) { setError(e.message); showToast(e.message, "error"); } finally { setSaving(false); } }
  return <AdminShell><div className="mx-auto max-w-6xl">
    <h1 className="font-serif text-4xl font-bold text-slate-950">{t("Site management", "අඩවි කළමනාකරණය")}</h1><p className="mt-2 text-slate-600">{t("Edit public homepage and contact details in English and Sinhala.", "ඉංග්‍රීසි සහ සිංහල භාෂාවලින් මුල් පිටුව සහ සම්බන්ධතා තොරතුරු සංස්කරණය කරන්න.")}</p>
      <div className="my-5 flex gap-2"><button className={`${primary} ${language === "en" ? "" : "!bg-slate-200 !text-slate-800"}`} onClick={() => setLanguage("en")}>English</button><button className={`${primary} ${language === "si" ? "" : "!bg-slate-200 !text-slate-800"}`} onClick={() => setLanguage("si")}>සිංහල</button></div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
      <section className={`${panel} mb-5`}><h2 className="font-serif text-2xl font-semibold">Focus mode</h2><label className="mt-4 flex items-start gap-3 text-sm"><input type="checkbox" checked={focusEnabled} onChange={e => setFocusEnabled(e.target.checked)} /><span>Enable the 15-minute focus mode for users.</span></label></section>
      {content && <><section className={`${panel} mb-5`}><h2 className="mb-5 font-serif text-2xl font-semibold">{t("Home page", "මුල් පිටුව")}</h2><div className="grid gap-4">{homeFields.map(key => <label key={key} className={label}>{titles[key]}{content[language][key]?.length > 100 ? <textarea rows="3" className={field} value={content[language][key] || ""} onChange={e => setValue(key, e.target.value)}/> : <input className={field} value={content[language][key] || ""} onChange={e => setValue(key, e.target.value)}/>}</label>)}</div></section>
      <section id="contact" className={`${panel} mb-5`}><h2 className="mb-5 font-serif text-2xl font-semibold">{t("Contact page", "සම්බන්ධතා පිටුව")}</h2><div className="grid gap-4">{contactFields.map(key => <label key={key} className={label}>{titles[key]}{content[language][key]?.length > 100 ? <textarea rows="3" className={field} value={content[language][key] || ""} onChange={e => setValue(key, e.target.value)}/> : <input className={field} value={content[language][key] || ""} onChange={e => setValue(key, e.target.value)}/>}</label>)}</div></section>
      <div className="mt-5 flex items-center justify-between gap-3">{notice && <span role="status" className="text-sm text-blue-800">{notice}</span>}<button className={primary} onClick={save} disabled={saving}>{saving ? t("Saving…", "සුරකිමින්…") : t("Save changes", "වෙනස්කම් සුරකින්න")}</button></div></>}
      <section className={`${panel} mt-7`}><h2 className="mb-4 font-serif text-2xl font-semibold">{t("Contact messages", "සම්බන්ධතා පණිවිඩ")}</h2>{messages.length ? <div className="space-y-3">{messages.map(item => <article key={item.id} className="rounded-lg border border-slate-200 p-4"><div className="flex flex-wrap justify-between gap-2"><strong>{item.name}</strong><time className="text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</time></div><a className="text-sm text-blue-800 underline" href={`mailto:${item.email}`}>{item.email}</a><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.message}</p></article>)}</div> : <p className="text-sm text-slate-500">{t("No messages yet.", "තවම පණිවිඩ නැත.")}</p>}</section>
  </div></AdminShell>;
}
