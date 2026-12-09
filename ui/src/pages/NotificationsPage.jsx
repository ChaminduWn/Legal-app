import { useEffect, useState } from "react";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import useLanguage from "../hooks/useLanguage.jsx";
import useAuth from "../hooks/useAuth.js";
import { getJson, post } from "../api/client.js";
import { panel } from "../shared/classes.js";

export default function NotificationsPage() {
  const { language, t } = useLanguage(); const auth = useAuth();
  const [items, setItems] = useState([]), [error, setError] = useState("");
  useEffect(() => { auth.loadAccount().then(() => getJson("/api/auth/notifications")).then(setItems).catch(() => location.assign("/login")); }, []);
  useEffect(() => { if (items.some(item => !item.read_at)) post("/api/auth/notifications/read").catch(() => {}); }, [items]);
  return <SiteLayout><main className="mx-auto max-w-3xl px-5 py-12"><h1 className="font-serif text-4xl font-bold text-slate-950">{t("Notifications", "දැනුම්දීම්")}</h1><p className="mt-2 text-slate-600">{t("Account and service updates", "ගිණුම් සහ සේවා යාවත්කාලීන")}</p>
    {error && <p role="alert" className="mt-5 text-red-700">{error}</p>}
    <section className="mt-7 space-y-3">{items.length ? items.map(item => <article className={panel} key={item.id}><div className="flex items-start justify-between gap-4"><div><h2 className="font-semibold text-slate-900">{language === "si" && item.title === "Welcome to Neethi" ? "නීති වෙත සාදරයෙන් පිළිගනිමු" : item.title}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{language === "si" && item.title === "Welcome to Neethi" ? "ඔබගේ ගිණුම සූදානම්. ඔබේ ගිණුම් පිටුවෙන් පැතිකඩ යාවත්කාලීන කරන්න." : item.body}</p></div><time className="shrink-0 text-xs text-slate-500">{new Date(item.created_at).toLocaleDateString(language === "si" ? "si-LK" : "en-US")}</time></div></article>) : <div className={`${panel} py-12 text-center`}><h2 className="font-semibold">{t("No notifications yet", "තවම දැනුම්දීම් නැත")}</h2><p className="mt-2 text-sm text-slate-600">{t("You’ll see account and service updates here.", "ගිණුම් සහ සේවා යාවත්කාලීන මෙහි පෙන්වනු ඇත.")}</p></div>}</section>
  </main></SiteLayout>;
}
