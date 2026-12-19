import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import { getJson, patchJson } from "../../api/client.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { headerBtn } from "../../components/layout/Header.jsx";
import { showToast } from "../../components/ToastHost.jsx";

const STATUS_META = {
  new: {
    en: "New",
    si: "නව",
    badge: "bg-amber-50 text-amber-800 ring-amber-600/25",
    dot: "bg-amber-500",
    bar: "from-amber-500 via-orange-500 to-red-500",
    avatar: "from-amber-500 to-orange-600",
  },
  contacted: {
    en: "Contacted",
    si: "සම්බන්ධ විය",
    badge: "bg-indigo-50 text-[#151b54] ring-indigo-600/20",
    dot: "bg-[#2e4097]",
    bar: "from-[#151b54] via-[#2e4097] to-indigo-600",
    avatar: "from-[#151b54] to-[#3c50b3]",
  },
  closed: {
    en: "Closed",
    si: "වසා දැමූ",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    bar: "from-emerald-500 via-teal-500 to-cyan-600",
    avatar: "from-emerald-600 to-teal-600",
  },
};

function StatusBadge({ status, t }) {
  const meta = STATUS_META[status] || STATUS_META.new;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {t(meta.en, meta.si)}
    </span>
  );
}

function MessageModal({ item, busy, onClose, onStatusChange, onCopyEmail, t }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const mailto = `mailto:${item.email}?subject=${encodeURIComponent("Re: Your message to Neethi")}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("Contact message", "සම්බන්ධතා පණිවිඩය")}
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="bg-gradient-to-r from-[#151b54] via-[#1d2770] to-[#2e4097] px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <span
                aria-hidden="true"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/15 font-serif text-xl font-bold text-white ring-2 ring-white/25"
              >
                {item.name?.trim()?.[0]?.toUpperCase() || "?"}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate font-serif text-2xl font-bold text-white">{item.name}</h2>
                  <StatusBadge status={item.status} t={t} />
                </div>
                <p className="mt-1 truncate text-sm text-blue-100">{item.email}</p>
                <p className="mt-0.5 text-xs text-blue-200/80">
                  {new Date(item.created_at).toLocaleString()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("Close", "වසන්න")}
              className="rounded-lg p-1.5 text-blue-100 transition-colors hover:bg-white/15 hover:text-white"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="space-y-5 p-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {t("Message", "පණිවිඩය")}
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-7 text-slate-800">{item.message}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap gap-2">
              <a
                href={mailto}
                className="inline-flex h-9.5 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#151b54] to-[#2e4097] px-4 text-sm font-semibold text-white shadow-sm hover:from-[#1b246e] hover:to-[#3c50b3]"
              >
                {t("Reply by email", "විද්‍යුත් තැපෑලෙන් පිළිතුරු දෙන්න")} ↗
              </a>
              <button
                type="button"
                onClick={() => onCopyEmail(item.email)}
                className="h-9.5 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("Copy email", "විද්‍යුත් තැපෑල පිටපත් කරන්න")}
              </button>
              {item.status === "new" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onStatusChange(item.id, "contacted")}
                  className="h-9.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 text-sm font-semibold text-[#151b54] hover:bg-indigo-100 disabled:opacity-50"
                >
                  {t("Mark contacted", "සම්බන්ධ වූ බව සලකුණු කරන්න")}
                </button>
              )}
              {item.status === "contacted" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onStatusChange(item.id, "closed")}
                  className="h-9.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                >
                  {t("Close message", "පණිවිඩය වසන්න")}
                </button>
              )}
              {item.status !== "new" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onStatusChange(item.id, "new")}
                  className="h-9.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                >
                  {t("Reopen", "නැවත විවෘත කරන්න")}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-9.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t("Close", "වසන්න")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ContactMessagesPage() {
  const { t } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState("cards");
  const [selected, setSelected] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const data = await getJson("/api/admin/contact-messages");
      setMessages(data);
      setError("");
    } catch (e) {
      setError(e.message || t("Could not load contact messages."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function update(id, status) {
    setBusy(true);
    try {
      await patchJson(`/api/admin/contact-messages/${id}`, { status });
      setMessages((current) => current.map((m) => (m.id === id ? { ...m, status } : m)));
      setSelected((current) => (current?.id === id ? { ...current, status } : current));
      showToast(
        status === "contacted"
          ? t("Marked as contacted.", "සම්බන්ධ වූ බව සලකුණු කරන ලදී.")
          : status === "closed"
            ? t("Message closed.", "පණිවිඩය වසා දමන ලදී.")
            : t("Message reopened.", "පණිවිඩය නැවත විවෘත කරන ලදී.")
      );
    } catch (e) {
      setError(e.message);
      showToast(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function copyEmail(email) {
    try {
      await navigator.clipboard?.writeText(email);
      showToast(t("Email copied to clipboard.", "විද්‍යුත් තැපෑල පිටපත් කරන ලදී."));
    } catch {
      showToast(email);
    }
  }

  const counts = useMemo(() => {
    const unread = messages.filter((m) => m.status === "new").length;
    const contacted = messages.filter((m) => m.status === "contacted").length;
    const closed = messages.filter((m) => m.status === "closed").length;
    return { total: messages.length, new: unread, contacted, closed };
  }, [messages]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return messages.filter((item) => {
      if (filter !== "all" && item.status !== filter) return false;
      if (!needle) return true;
      return `${item.name} ${item.email} ${item.message}`.toLowerCase().includes(needle);
    });
  }, [messages, filter, query]);

  const statCards = [
    {
      key: "all",
      label: t("Total messages", "මුළු පණිවිඩ"),
      value: counts.total,
      hint: t("Show all inquiries", "සියලු විමසීම් පෙන්වන්න"),
      tone: "border-[#151b54] bg-gradient-to-br from-[#151b54] via-[#1d2770] to-[#2e4097] shadow-md shadow-[#151b54]/20",
    },
    {
      key: "new",
      label: t("New messages", "නව පණිවිඩ"),
      value: counts.new,
      hint: t("Needs response", "පිළිතුරු අවශ්‍යයි"),
      tone: "border-orange-600 bg-gradient-to-br from-amber-500 via-orange-600 to-red-600 shadow-md shadow-orange-600/20",
    },
    {
      key: "contacted",
      label: t("Contacted", "සම්බන්ධ වූ"),
      value: counts.contacted,
      hint: t("In progress", "ක්‍රියාත්මක වෙමින්"),
      tone: "border-violet-700 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 shadow-md shadow-violet-600/20",
    },
    {
      key: "closed",
      label: t("Closed", "වසා දැමූ"),
      value: counts.closed,
      hint: t("Resolved inquiries", "විසඳූ විමසීම්"),
      tone: "border-emerald-700 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 shadow-md shadow-emerald-600/20",
    },
  ];

  return (
    <AdminShell
      actions={
        <button type="button" className={headerBtn.success} onClick={load} disabled={loading}>
          {loading ? t("Loading…", "පූරණය වෙමින්…") : t("Refresh", "යාවත්කාලීන කරන්න")}
        </button>
      }
    >
      <div className="mx-auto max-w-6xl">
        <div>
          <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">
            {t("Contact messages", "සම්බන්ධතා පණිවිඩ")}
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            {t(
              "Review messages sent through the public contact form, reply directly by email, and track resolution status.",
              "පොදු සම්බන්ධතා පෝරමය හරහා එවූ පණිවිඩ සමාලෝචනය කර, විද්‍යුත් තැපෑලෙන් පිළිතුරු දී තත්ත්වය කළමනාකරණය කරන්න."
            )}
          </p>
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
            {error}
          </p>
        )}

        <dl className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={() => setFilter(card.key)}
              className={`rounded-2xl border p-5 text-left text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${card.tone} ${
                filter === card.key ? "ring-2 ring-slate-900/20 ring-offset-2" : ""
              }`}
            >
              <dt className="text-sm font-medium text-white/85">{card.label}</dt>
              <dd className="mt-2 font-serif text-4xl font-bold tabular-nums text-white">{card.value}</dd>
              <p className="mt-2 text-xs font-semibold text-white/80">{card.hint} →</p>
            </button>
          ))}
        </dl>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-slate-800" htmlFor="contact-search">
                {t("Search messages", "පණිවිඩ සොයන්න")}
              </label>
              <div className="relative mt-2">
                <svg
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  id="contact-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("Filter by name, email, or message…", "නම, විද්‍යුත් තැපෑල හෝ පණිවිඩය අනුව සොයන්න…")}
                  className="block w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                {[
                  ["all", t("All", "සියල්ල")],
                  ["new", t("New", "නව")],
                  ["contacted", t("Contacted", "සම්බන්ධ වූ")],
                  ["closed", t("Closed", "වසා දැමූ")],
                ].map(([value, text]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      filter === value ? "bg-[#151b54] text-white shadow-xs" : "text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    {text}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === "cards" ? "bg-white text-[#151b54] shadow-xs" : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {t("Cards", "කාඩ්පත්")}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === "list" ? "bg-white text-[#151b54] shadow-xs" : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {t("List", "ලැයිස්තුව")}
                </button>
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs font-medium text-slate-500">
            {t("Showing", "පෙන්වන්නේ")} <strong className="text-slate-800">{visible.length}</strong> {t("of", "න්")}{" "}
            <strong className="text-slate-800">{messages.length}</strong> {t("messages", "පණිවිඩ")}
          </p>
        </section>

        <section className="mt-5">
          {!visible.length ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center shadow-xs">
              <p className="text-base font-semibold text-slate-700">
                {loading ? t("Loading messages…", "පණිවිඩ පූරණය වෙමින්…") : t("No messages in this view.", "මෙම දසුනේ පණිවිඩ නොමැත.")}
              </p>
            </div>
          ) : viewMode === "list" ? (
            <div className="space-y-3">
              {visible.map((item) => {
                const meta = STATUS_META[item.status] || STATUS_META.new;
                return (
                  <article
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <span
                        aria-hidden="true"
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br ${meta.avatar} text-sm font-bold text-white shadow-xs`}
                      >
                        {item.name?.trim()?.[0]?.toUpperCase() || "?"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-serif text-lg font-bold text-slate-950">{item.name}</h2>
                          <StatusBadge status={item.status} t={t} />
                          <time className="text-xs text-slate-400">{new Date(item.created_at).toLocaleString()}</time>
                        </div>
                        <a className="text-xs font-medium text-blue-700 hover:underline" href={`mailto:${item.email}`}>
                          {item.email}
                        </a>
                        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{item.message}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelected(item)}
                        className="h-9 rounded-lg bg-[#151b54] px-3 text-xs font-semibold text-white hover:bg-[#223082]"
                      >
                        {t("View", "බලන්න")}
                      </button>
                      <a
                        href={`mailto:${item.email}?subject=${encodeURIComponent("Re: Your message to Neethi")}`}
                        className="inline-flex h-9 items-center rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-[#151b54] hover:bg-blue-100"
                      >
                        {t("Reply", "පිළිතුරු")} ↗
                      </a>
                      {item.status === "new" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => update(item.id, "contacted")}
                          className="h-9 rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-[#151b54] hover:bg-indigo-100 disabled:opacity-50"
                        >
                          {t("Mark contacted", "සම්බන්ධ විය")}
                        </button>
                      )}
                      {item.status === "contacted" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => update(item.id, "closed")}
                          className="h-9 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          {t("Close", "වසන්න")}
                        </button>
                      )}
                      {item.status !== "new" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => update(item.id, "new")}
                          className="h-9 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                        >
                          {t("Reopen", "නැවත විවෘත")}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((item) => {
                const meta = STATUS_META[item.status] || STATUS_META.new;
                return (
                  <article
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-950/10"
                  >
                    <div className={`h-1.5 w-full bg-gradient-to-r ${meta.bar}`} aria-hidden="true" />

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br ${meta.avatar} text-base font-bold text-white shadow-sm`}
                          >
                            {item.name?.trim()?.[0]?.toUpperCase() || "?"}
                          </span>
                          <div className="min-w-0">
                            <h2 className="truncate font-serif text-lg font-bold text-slate-950">{item.name}</h2>
                            <a
                              href={`mailto:${item.email}`}
                              className="block truncate text-xs font-medium text-blue-700 hover:underline"
                              title={item.email}
                            >
                              {item.email}
                            </a>
                          </div>
                        </div>
                        <StatusBadge status={item.status} t={t} />
                      </div>

                      <div className="mt-4 flex-1 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                        <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                          {item.message}
                        </p>
                      </div>

                      <p className="mt-3 text-xs text-slate-500">
                        <time>{new Date(item.created_at).toLocaleString()}</time>
                      </p>

                      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-3.5">
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          className="inline-flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#151b54] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#223082]"
                        >
                          {t("View", "බලන්න")}
                        </button>

                        <a
                          href={`mailto:${item.email}?subject=${encodeURIComponent("Re: Your message to Neethi")}`}
                          className="inline-flex h-9 w-full items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-[#151b54] transition-colors hover:bg-blue-100"
                        >
                          {t("Reply", "පිළිතුරු")} ↗
                        </a>

                        {item.status === "new" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => update(item.id, "contacted")}
                            className="col-span-2 inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-[#151b54] transition-colors hover:bg-indigo-100 disabled:opacity-50"
                          >
                            {t("Mark contacted", "සම්බන්ධ වූ බව සලකුණු කරන්න")}
                          </button>
                        )}

                        {item.status === "contacted" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => update(item.id, "closed")}
                              className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50"
                            >
                              {t("Close", "වසන්න")}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => update(item.id, "new")}
                              className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
                            >
                              {t("Reopen", "නැවත විවෘත")}
                            </button>
                          </>
                        )}

                        {item.status === "closed" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => update(item.id, "new")}
                            className="col-span-2 inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
                          >
                            {t("Reopen message", "පණිවිඩය නැවත විවෘත කරන්න")}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {selected && (
        <MessageModal
          item={selected}
          busy={busy}
          onClose={() => setSelected(null)}
          onStatusChange={update}
          onCopyEmail={copyEmail}
          t={t}
        />
      )}
    </AdminShell>
  );
}
