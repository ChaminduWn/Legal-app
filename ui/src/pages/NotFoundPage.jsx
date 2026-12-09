import SiteLayout from "../components/layout/SiteLayout.jsx";
import useLanguage from "../hooks/useLanguage.jsx";

export default function NotFoundPage() {
  const { t } = useLanguage();
  return <SiteLayout><main className="mx-auto max-w-3xl px-5 py-16"><h1 className="text-3xl font-bold text-slate-950">{t("Page not found", "පිටුව හමු නොවීය")}</h1><p className="mt-3 text-slate-600">{t("That page is not part of this application.", "මෙම පිටුව පද්ධතියේ නොමැත.")}</p><a className="mt-5 inline-block text-blue-700 underline" href="/home">{t("Return to the home page", "මුල් පිටුවට ආපසු යන්න")}</a></main></SiteLayout>;
}
