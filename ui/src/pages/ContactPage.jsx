import { useEffect, useState } from "react";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import { getJson, postJson } from "../api/client.js";
import useLanguage from "../hooks/useLanguage.jsx";
import { field, label, primary, panel } from "../shared/classes.js";

export default function ContactPage() {
  const { language, t } = useLanguage();
  const [content, setContent] = useState(null), [message, setMessage] = useState(""), [error, setError] = useState("");
  useEffect(() => { getJson("/api/site-content").then(setContent).catch(() => {}); }, []);
  const data = content?.[language] || {};
  async function submit(event) {
    event.preventDefault(); setError(""); setMessage("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try { await postJson("/api/contact", Object.fromEntries(form)); setMessage(t("Your message was sent. Thank you.", "ඔබගේ පණිවිඩය යවා ඇත. ස්තුතියි.")); formElement.reset(); }
    catch (e) { setError(e.message); }
  }
  return <SiteLayout><main className="mx-auto grid max-w-5xl gap-8 px-5 py-12 md:grid-cols-2 md:py-16">
    <section><h1 className="mt-3 font-serif text-4xl font-bold text-slate-950">{data.contactTitle || t("Contact Neethi", "නීති අමතන්න")}</h1><p className="mt-4 leading-7 text-slate-600">{data.contactIntro || t("Questions about the service or need help using it? Send our team a message.", "සේවාව පිළිබඳ ප්‍රශ්නයක් හෝ භාවිතයට සහාය අවශ්‍යද? අපට පණිවිඩයක් එවන්න.")}</p>
      <dl className="mt-8 grid gap-3 sm:grid-cols-2">
        {[[t("Email", "විද්‍යුත් තැපෑල"), data.contactEmail, "✉"], [t("Phone", "දුරකථන"), data.contactPhone, "⌕"], [t("Address", "ලිපිනය"), data.contactAddress, "⌖"], [t("Hours", "කාර්යාල වේලාව"), data.contactHours, "◷"]].filter(x => x[1]).map(([k, v, icon]) => <div key={k} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-blue-700"><span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-base text-blue-800">{icon}</span>{k}</dt><dd className="mt-3 text-slate-800">{k === t("Email", "විද්‍යුත් තැපෑල") ? <a className="text-blue-800 underline" href={`mailto:${v}`}>{v}</a> : v}</dd></div>)}
      </dl>
    </section>
    <form onSubmit={submit} className={`${panel} space-y-4`}><h2 className="font-serif text-2xl font-semibold">{t("Send us a message", "අපට පණිවිඩයක් එවන්න")}</h2>
      <label className={label}>{t("Your name", "ඔබේ නම")}<input required minLength="2" maxLength="100" name="name" className={field}/></label>
      <label className={label}>{t("Email address", "විද්‍යුත් තැපැල් ලිපිනය")}<input required type="email" maxLength="254" name="email" className={field}/></label>
      <label className={label}>{t("Your message", "ඔබේ පණිවිඩය")}<textarea required minLength="5" maxLength="5000" rows="6" name="message" className={field}/></label>
      {message && <p role="status" className="text-sm text-blue-800">{message}</p>}{error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className={primary}>{t("Send message", "පණිවිඩය යවන්න")}</button>
    </form>
  </main></SiteLayout>;
}
