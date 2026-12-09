import { useState } from "react";
import SiteLayout from "../../components/layout/SiteLayout.jsx";
import { primary, field, label } from "../../shared/classes.js";
import useAuth from "../../hooks/useAuth.js";

export default function AuthPage({ adminOnly = false, initialMode = "signin" }) {
  const auth = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(new URLSearchParams(location.search).has("error") ? "Sign-in details were not recognized." : "");

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const payload = mode === "signin"
      ? { identifier: f.get("identifier"), password: f.get("password") }
      : { display_name: f.get("display_name"), username: f.get("username"), email: f.get("email"), password: f.get("password") };
    try {
      const data = mode === "signup" ? await auth.register(payload) : await auth.signIn(payload, adminOnly);
      if (adminOnly && data.account.role !== "admin") throw Error("Administrator access is required.");
      location.assign(adminOnly ? "/admin/documents" : data.account.role === "admin" ? "/admin" : "/account");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const tab = (value, text) => (
    <button
      type="button"
      onClick={() => { setMode(value); setError(""); }}
      aria-pressed={mode === value}
      className={`rounded-md py-2 text-sm font-semibold transition-colors ${mode === value ? "bg-white text-slate-950 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
    >
      {text}
    </button>
  );

  return (
    <SiteLayout>
      <main className="mx-auto grid max-w-5xl gap-0 px-5 py-10 md:grid-cols-[2fr_3fr] md:py-16">
        <aside className="hidden rounded-l-lg bg-slate-950 p-10 text-white md:flex md:flex-col md:justify-between">
          <span className="font-serif text-6xl font-bold text-amber-300" aria-hidden="true">§</span>
          <div>
            <p className="font-serif text-2xl leading-snug">
              {adminOnly ? "Check the original. Verify the passage. Publish with care." : "Know what the law says before you decide what to do."}
            </p>
            <p className="mt-4 text-sm text-slate-300">
              {adminOnly ? "Only reviewed sources reach public search." : "One account for saved questions and, for reviewers, the document workspace."}
            </p>
          </div>
        </aside>

        <section className="rounded-lg border border-slate-200 bg-white p-7 sm:p-10 md:rounded-l-none">
          <p className="text-sm font-medium text-blue-700">{adminOnly ? "Administrator sign in" : "Your Neethi account"}</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-slate-950">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-2 text-slate-600">
            {adminOnly ? "Sign in to import, review, and publish legal sources." : "Administrators use this same screen to reach the review dashboard."}
          </p>

          {!adminOnly && (
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              {tab("signin", "Sign in")}
              {tab("signup", "Create account")}
            </div>
          )}

          {error && <p role="alert" className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && !adminOnly && (
              <>
                <label className={label}>Your name<input name="display_name" required minLength="2" maxLength="100" autoComplete="name" className={field} /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={label}>Username<input name="username" required maxLength="64" autoComplete="username" className={field} /></label>
                  <label className={label}>Email address<input name="email" type="email" required maxLength="254" autoComplete="email" className={field} /></label>
                </div>
              </>
            )}
            {mode === "signin" && (
              <label className={label}>Username or email<input name="identifier" required autoComplete="username" className={field} /></label>
            )}
            <label className={label}>
              Password
              <input name="password" type="password" required minLength="8" autoComplete={mode === "signin" ? "current-password" : "new-password"} className={field} />
              <span className="mt-1 block text-xs font-normal text-slate-500">At least 8 characters.</span>
            </label>
            <button className={`${primary} h-11 w-full`} disabled={busy}>
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <a href="/home" className="mt-6 block text-center text-sm font-medium text-blue-700 hover:underline">Back to the legal guide</a>
        </section>
      </main>
    </SiteLayout>
  );
}
