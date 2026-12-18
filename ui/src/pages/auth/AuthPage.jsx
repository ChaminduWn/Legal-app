import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import SiteLayout from "../../components/layout/SiteLayout.jsx";
import { primary, field, label } from "../../shared/classes.js";
import PasswordInput from "../../components/PasswordInput.jsx";
import useAuth from "../../hooks/useAuth.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import LawGavel from "./LawGavel.jsx";
import { showToast } from "../../components/ToastHost.jsx";
import signinImg from "../../images/auth-signin.webp";
import signupImg from "../../images/auth-signup.webp";

export default function AuthPage({ adminOnly = false, initialMode = "signin" }) {
  const auth = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const LEFT_VISUAL = "image";

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!params.has("error")) return;
    showToast("Sign-in failed. Check your username/email and password.", "error");
    params.delete("error");
    navigate(`${location.pathname}${params.toString() ? `?${params}` : ""}`, { replace: true });
  }, [location.pathname, location.search, navigate]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const submittedMode = mode;
    const f = new FormData(e.currentTarget);
    const displayName = f.get("display_name")?.toString().trim() || null;
    const payload = mode === "signin"
      ? { identifier: f.get("identifier"), password: f.get("password") }
      : { display_name: displayName, username: f.get("username"), email: f.get("email"), password: f.get("password") };
    try {
      const data = mode === "signup" ? await auth.register(payload) : await auth.signIn(payload, adminOnly);
      if (adminOnly && data.account.role !== "admin") throw Error("Administrator access is required.");
      const name = data.account.display_name?.trim() || data.account.username || (submittedMode === "signin" ? payload.identifier : "there");
      showToast(submittedMode === "signup" ? `Welcome to Neethi, ${name}!` : `Welcome back, ${name}!`);
      navigate(adminOnly ? "/admin/documents" : data.account.role === "admin" ? "/admin" : "/account", { replace: true });
    } catch (error) {
      showToast(submittedMode === "signup" ? (error.message || "Could not create your account. Check your details and try again.") : "Sign-in failed. Check your details and try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  const IMAGES = {
    signin: signinImg,
    signup: signupImg,
  };

  const tab = (value, text) => (
    <button
      type="button"
      onClick={() => setMode(value)}
      disabled={busy}
      aria-pressed={mode === value}
      className={`rounded-md py-2 text-sm font-semibold transition-colors ${mode === value ? "bg-white text-slate-950 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
    >
      {t(text, text === "Sign in" ? "පුරනය වන්න" : "ගිණුමක් සාදන්න")}
    </button>
  );

  return (
    <SiteLayout>
      <main className="mx-auto grid max-w-5xl gap-0 px-5 py-10 md:grid-cols-[2fr_3fr] md:py-16">
        <aside className="relative hidden overflow-hidden rounded-l-lg bg-slate-950 p-10 text-white md:flex md:flex-col md:justify-between">
          {LEFT_VISUAL === "image" && (
            <>
              <img
                key={mode}
                src={IMAGES[mode]}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                loading="lazy"
                decoding="async"
                fetchPriority="low"
              />
              {/* dark gradient so the text stays readable */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/20" />
            </>
          )}

          <div className="relative flex flex-1 items-center">
            {LEFT_VISUAL === "gavel" && <LawGavel />}
          </div>

          <div className="relative">
            <p className="font-serif text-2xl leading-snug">
              {adminOnly ? "Check the original. Verify the passage. Publish with care." : "Know what the law says before you decide what to do."}
            </p>
            <p className="mt-4 text-sm text-slate-300">
              {adminOnly ? "Only reviewed sources reach public search." : "One account for saved questions and, for reviewers, the document workspace."}
            </p>
          </div>
        </aside>

        <section className="rounded-lg border border-slate-200 bg-white p-7 sm:p-10 md:rounded-l-none">
          <p className="text-sm font-medium text-blue-700">{adminOnly ? t("Administrator sign in", "පරිපාලක පුරනය") : t("Your Neethi account", "ඔබේ නීති ගිණුම")}</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-slate-950">{mode === "signin" ? t("Welcome back", "නැවත සාදරයෙන් පිළිගනිමු") : t("Create your account", "ඔබේ ගිණුම සාදන්න")}</h1>
          <p className="mt-2 text-slate-600">
            {adminOnly ? "Sign in to import, review, and publish legal sources." : "Administrators use this same screen to reach the review dashboard."}
          </p>

          {!adminOnly && (
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              {tab("signin", "Sign in")}
              {tab("signup", "Create account")}
            </div>
          )}

          <form noValidate onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && !adminOnly && (
              <>
                <label className={`${label} hidden`}>{t("Your name", "ඔබේ නම")}<input name="display_name" maxLength="100" autoComplete="name" className={field} /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={label}>{t("Username", "පරිශීලක නාමය")}<input name="username" required minLength="3" maxLength="10" pattern="[A-Za-z0-9_.-]+" autoComplete="username" className={field} /><span className="mt-1 block text-xs font-normal text-slate-500">3–10 characters; letters, numbers, dots, underscores, and hyphens.</span></label>
                  <label className={label}>{t("Email address", "විද්‍යුත් තැපැල් ලිපිනය")}<input name="email" type="email" required minLength="3" maxLength="20" autoComplete="email" className={field} /><span className="mt-1 block text-xs font-normal text-slate-500">3–20 characters.</span></label>
                </div>
              </>
            )}
            {mode === "signin" && (
              <label className={label}>{t("Username or email", "පරිශීලක නාමය හෝ විද්‍යුත් තැපෑල")}<input name="identifier" required autoComplete="username" className={field} /></label>
            )}
            <label className={label}>
              {t("Password", "මුරපදය")}
              <PasswordInput name="password" required minLength="8" maxLength="20" autoComplete={mode === "signin" ? "current-password" : "new-password"} />
              <span className="mt-1 block text-xs font-normal text-slate-500">{t("8–20 characters.", "අක්ෂර 8–20 අතර.")}</span>
            </label>
            <button className={`${primary} h-11 w-full`} disabled={busy}>
              {busy ? t("Please wait…", "කරුණාකර රැඳී සිටින්න…") : mode === "signin" ? t("Sign in", "පුරනය වන්න") : t("Create account", "ගිණුමක් සාදන්න")}
            </button>
          </form>

          <a href="/home" className="mt-6 block text-center text-sm font-medium text-blue-700 hover:underline">{t("Back to the legal guide", "නීති මාර්ගෝපදේශය වෙත ආපසු")}</a>
        </section>
      </main>
    </SiteLayout>
  );
}
