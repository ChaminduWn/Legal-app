import { useEffect, useState } from "react";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import { getJson, putJson } from "../../api/client.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { field, label, panel, primary } from "../../shared/classes.js";
import { showToast } from "../../components/ToastHost.jsx";

export default function StudentSupportManagementPage() {
  const { t } = useLanguage();
  const [support, setSupport] = useState(null), [language, setLanguage] = useState("en"), [error, setError] = useState(""), [saving, setSaving] = useState(false);
  useEffect(() => { getJson("/api/content/pages/student-support").then(setSupport).catch(e => setError(e.message)); }, []);
  function update(key, value) { setSupport(current => ({ ...current, [language]: { ...current[language], [key]: value } })); }
  async function save() { setSaving(true); try { await putJson("/api/admin/content/pages/student-support", support); showToast(t("Student support page saved.", "ශිෂ්‍ය සහාය පිටුව සුරැකිණි.")); } catch (e) { setError(e.message); } finally { setSaving(false); } }
  return <AdminShell><div className="mx-auto max-w-6xl"><h1 className="font-serif text-4xl font-bold text-slate-950">{t("Student support page", "ශිෂ්‍ය සහාය පිටුව")}</h1><p className="mt-2 text-slate-600">{t("Manage the public student support page separately from blog and news.", "බ්ලොග් සහ පුවත්වලින් වෙන්ව පොදු ශිෂ්‍ය සහාය පිටුව කළමනාකරණය කරන්න.")}</p><div className="mt-5 flex gap-2"><button className={language === "en" ? primary : "rounded-md border px-4 py-2"} onClick={() => setLanguage("en")}>English</button><button className={language === "si" ? primary : "rounded-md border px-4 py-2"} onClick={() => setLanguage("si")}>සිංහල</button></div>{error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}{support && <section className={`${panel} mt-6 space-y-4`}><label className={label}>{t("Page heading", "පිටු මාතෘකාව")}<input className={field} value={support[language].title} onChange={e => update("title", e.target.value)} /></label><label className={label}>{t("Introduction", "හැඳින්වීම")}<textarea rows="3" className={field} value={support[language].intro} onChange={e => update("intro", e.target.value)} /></label><label className={label}>{t("Page details", "පිටු විස්තර")}<textarea rows="8" className={field} value={support[language].body} onChange={e => update("body", e.target.value)} /></label><button className={primary} onClick={save} disabled={saving}>{saving ? t("Saving…", "සුරකිමින්…") : t("Save student support page", "ශිෂ්‍ය සහාය පිටුව සුරකින්න")}</button></section>}</div></AdminShell>;
}
