import { useEffect } from "react";
import SiteLayout from "../../components/layout/SiteLayout.jsx";
import { button, primary, panel } from "../../shared/classes.js";
import useAuth from "../../hooks/useAuth.js";

export default function AccountPage() {
  const auth = useAuth();
  const account = auth.account;

  useEffect(() => { auth.loadAccount().catch(() => location.assign("/login")); }, []);

  async function logout() { await auth.signOut(); location.assign("/home"); }

  const rows = account && [
    ["Name", account.display_name],
    ["Username", `@${account.username}`],
    ["Email", account.email],
    ["Account type", account.role === "admin" ? "Administrator" : "Member"],
    ["Member since", new Date(account.created_at).toLocaleDateString()],
  ];

  return (
    <SiteLayout>
      <main className="mx-auto max-w-3xl px-5 py-12">
        <a className="text-sm font-medium text-blue-700 hover:underline" href="/home">Back to the legal guide</a>
        <section className={`${panel} mt-5`}>
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-blue-800 font-serif text-2xl font-bold text-amber-300" aria-hidden="true">
              {account?.display_name?.[0]?.toUpperCase() || "·"}
            </span>
            <div>
              <h1 className="font-serif text-3xl font-semibold text-slate-950">{account?.display_name || "Your account"}</h1>
              <p className="text-sm text-slate-500">{account ? `@${account.username}` : "Loading…"}</p>
            </div>
          </div>

          {account && (
            <dl className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {rows.map(([k, v]) => (
                <div className="flex justify-between gap-4 py-3.5 text-sm" key={k}>
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-semibold text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-7 flex flex-wrap gap-3">
            {account?.role === "admin" && <a className={primary} href="/admin">Open admin dashboard</a>}
            <button className={button} onClick={logout}>Sign out</button>
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
