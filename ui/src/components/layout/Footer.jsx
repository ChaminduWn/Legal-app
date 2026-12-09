import { Link } from "react-router-dom";
import useLanguage from "../../hooks/useLanguage.jsx";

export default function Footer({ variant = "public" }) {
  const { t } = useLanguage();
  if (variant === "workspace")
    return <footer className="border-t border-slate-200 px-5 py-4 text-center text-xs text-slate-500">{t("Neethi document review workspace. Publication is always an explicit step.", "නීති ලේඛන සමාලෝචන අවකාශය. ප්‍රකාශනය වෙනම පැහැදිලි පියවරකි.")}</footer>;
  if (variant === "dashboard")
    return <footer className="mx-auto max-w-7xl px-5 py-8 text-sm text-slate-500">{t("Neethi administrator workspace", "නීති පරිපාලන අවකාශය")}</footer>;
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-5 px-5 py-8 md:grid-cols-[1fr_auto] md:items-center">
        <p className="max-w-xl text-sm leading-6 text-slate-600">
          <strong className="font-semibold text-slate-800">{t("General legal information only.", "සාමාන්‍ය නීති තොරතුරු පමණි.")}</strong>{" "}
          {t("Neethi explains published Sri Lankan sources. It is not legal advice and cannot replace a lawyer.", "නීති ප්‍රකාශිත ශ්‍රී ලාංකික මූලාශ්‍ර පැහැදිලි කරයි. මෙය නීති උපදෙස් නොවන අතර නීතිඥයෙකුට ආදේශකයක් නොවේ.")}
        </p>
        <nav aria-label="Footer" className="flex gap-5 text-sm font-medium text-slate-600">
          <Link className="hover:text-slate-950" to="/evaluation">{t("Search evaluation", "ඇගයීම් සෙවීම")}</Link>
          <Link className="hover:text-slate-950" to="/contact">{t("Contact us", "අප අමතන්න")}</Link>
          <Link className="hover:text-slate-950" to="/login">{t("Sign in", "පුරනය වන්න")}</Link>
        </nav>
      </div>
    </footer>
  );
}
