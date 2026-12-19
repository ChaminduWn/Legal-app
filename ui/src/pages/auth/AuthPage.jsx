import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import SiteLayout from "../../components/layout/SiteLayout.jsx";
import { field, label } from "../../shared/classes.js";
import PasswordInput from "../../components/PasswordInput.jsx";
import useAuth from "../../hooks/useAuth.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import LawGavel from "./LawGavel.jsx";
import { showToast } from "../../components/ToastHost.jsx";
import lady1Img from "../../images/lady1.png";
import lady2Img from "../../images/lady2.png";

// Same starfield + deep-blue sky as the home hero
const sky = {
  backgroundImage: [
    "radial-gradient(1.5px 1.5px at 12% 18%, rgba(255,255,255,.55) 50%, transparent 51%)",
    "radial-gradient(1px 1px at 78% 12%, rgba(255,255,255,.45) 50%, transparent 51%)",
    "radial-gradient(1.5px 1.5px at 40% 72%, rgba(255,255,255,.4) 50%, transparent 51%)",
    "radial-gradient(1px 1px at 90% 66%, rgba(255,255,255,.5) 50%, transparent 51%)",
    "radial-gradient(1px 1px at 22% 88%, rgba(255,255,255,.35) 50%, transparent 51%)",
    "radial-gradient(ellipse 70% 50% at 85% 105%, rgba(34,211,238,.18), transparent 70%)",
    "linear-gradient(180deg, #06122b 0%, #0a2250 55%, #0d3b73 100%)",
  ].join(","),
  backgroundSize: "320px 320px, 260px 260px, 380px 380px, 300px 300px, 340px 340px, 100% 100%, 100% 100%",
};

export default function AuthPage({ adminOnly = false, initialMode = "signin" }) {
  const auth = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const LEFT_VISUAL = "statue"; // "statue" | "gavel"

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

  // Pill tabs, same shape language as the home page's situation chips
  const tab = (value, text) => (
    <button
      type="button"
      onClick={() => setMode(value)}
      disabled={busy}
      aria-pressed={mode === value}
      className={`rounded-full py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
        mode === value ? "bg-blue-900 text-white shadow" : "text-slate-600 hover:text-blue-900"
      }`}
    >
      {t(text, text === "Sign in" ? "පුරනය වන්න" : "ගිණුමක් සාදන්න")}
    </button>
  );

  const headline = adminOnly
    ? ["Check the original. Verify the passage.", "Publish with care."]
    : ["Know what the law says", "before you decide what to do."];

  return (
    <SiteLayout>
      <main className="relative overflow-hidden" style={sky}>
        <div className="mx-auto flex min-h-[calc(100vh-5.5rem)] max-w-5xl items-center px-5 py-10 md:py-14">
          <div className="grid w-full gap-4 md:grid-cols-[2fr_3fr]">
            {/* Left: image panel tinted to the home page's blues, thin cyan line as the divider */}
            <aside className="relative hidden overflow-hidden rounded-2xl border border-white/25 bg-blue-950 p-9 shadow-2xl shadow-black/40 text-white md:flex md:flex-col md:justify-between">
              {/* sky + soft cyan glow behind the statue, same palette as the home hero */}
              <div className="absolute inset-0 bg-gradient-to-b from-[#06122b] via-blue-950 to-blue-800" />
              <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />

              <div className="relative" />

              <div className="relative flex flex-1 items-center justify-center py-4">
                {LEFT_VISUAL === "gavel" ? (
                  <LawGavel />
                ) : (
                  <>
                    <div className="absolute h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
                    <img
                      src={mode === "signin" ? lady2Img : lady1Img}
                      alt=""
                      aria-hidden="true"
                      className="relative max-h-[19rem] w-auto select-none [filter:brightness(1.7)_contrast(1.1)_drop-shadow(0_0_18px_rgba(34,211,238,.25))]"
                      decoding="async"
                      draggable="false"
                    />
                  </>
                )}
              </div>

              <div className="relative">
                <p className="font-serif text-2xl font-semibold leading-snug">
                  {headline[0]} <span className="text-cyan-300">{headline[1]}</span>
                </p>
                <p className="mt-4 text-sm text-slate-200">
                  {adminOnly ? "Only reviewed sources reach public search." : "One account for saved questions and, for reviewers, the document workspace."}
                </p>
              </div>
            </aside>

            {/* Right: plain white card. A div (not section) with the background image reset,
                so no global gradient can tint the header. */}
            <div className="overflow-hidden rounded-2xl bg-white shadow-2xl shadow-black/40 [background-image:none]">
              <div className="bg-white p-7 sm:p-10">
                <h1 className="font-serif text-3xl font-semibold text-slate-950">
                  {mode === "signin" ? t("Welcome back", "නැවත සාදරයෙන් පිළිගනිමු") : t("Create your account", "ඔබේ ගිණුම සාදන්න")}
                </h1>
                <p className="mt-2 text-slate-600">
                  {adminOnly ? "Sign in to import, review, and publish legal sources." : "Administrators use this same screen to reach the review dashboard."}
                </p>

                {!adminOnly && (
                  <div className="mt-6 grid grid-cols-2 gap-1 rounded-full bg-slate-100 p-1">
                    {tab("signin", "Sign in")}
                    {tab("signup", "Create account")}
                  </div>
                )}

                <form noValidate onSubmit={submit} className="mt-6 space-y-4">
                  {mode === "signup" && !adminOnly && (
                    <>
                      <label className={`${label} hidden`}>{t("Your name", "ඔබේ නම")}<input name="display_name" maxLength="100" autoComplete="name" className={field} /></label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className={label}>{t("Username", "පරිශීලක නාමය")}<input name="username" required minLength="3" maxLength="10" pattern="[A-Za-z0-9_.-]+" autoComplete="username" className={field} /></label>
                        <label className={label}>{t("Email address", "විද්‍යුත් තැපැල් ලිපිනය")}<input name="email" type="email" required minLength="3" maxLength="20" autoComplete="email" className={field} /></label>
                      </div>
                    </>
                  )}
                  {mode === "signin" && (
                    <label className={label}>{t("Username or email", "පරිශීලක නාමය හෝ විද්‍යුත් තැපෑල")}<input name="identifier" required autoComplete="username" className={field} /></label>
                  )}
                  <label className={label}>
                    {t("Password", "මුරපදය")}
                    <PasswordInput name="password" required minLength="8" maxLength="20" autoComplete={mode === "signin" ? "current-password" : "new-password"} />
                  </label>
                  <button
                    disabled={busy}
                    className="h-11 w-full rounded-lg bg-gradient-to-r from-blue-900 to-blue-700 text-sm font-semibold text-white shadow-md transition hover:from-blue-800 hover:to-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy ? t("Please wait…", "කරුණාකර රැඳී සිටින්න…") : mode === "signin" ? t("Sign in", "පුරනය වන්න") : t("Create account", "ගිණුමක් සාදන්න")}
                  </button>
                </form>
              </div>

              <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 text-center">
                <a href="/home" className="text-sm font-medium text-blue-800 hover:underline">{t("Back to the legal guide", "නීති මාර්ගෝපදේශය වෙත ආපසු")}</a>
              </div>
            </div>
          </div>
        </div>
      </main>
    </SiteLayout>
  );
}