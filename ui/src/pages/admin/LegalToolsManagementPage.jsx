import { useEffect, useMemo, useRef, useState } from "react";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import { getJson, postForm, postJson } from "../../api/client.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { headerBtn } from "../../components/layout/Header.jsx";
import { field, label } from "../../shared/classes.js";
import { showToast } from "../../components/ToastHost.jsx";

const blank = {
  tool_key: "epf",
  category: "Employment",
  source_title: "",
  source_type: "Act",
  source_url: "",
  publication_date: "",
  effective_from: "",
  effective_until: "",
  jurisdiction: "Sri Lanka",
  formula: "",
  assumptions: "",
  status: "draft",
  reviewer: "",
  reviewed_at: "",
  dates_confirmed: false,
  rule_version: "v1",
  source_file: "",
};

const STATUS_META = {
  verified: {
    en: "Verified",
    si: "සත්‍යාපිත",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    bar: "from-emerald-500 via-teal-500 to-cyan-600",
  },
  pending_review: {
    en: "Pending review",
    si: "සමාලෝචනය අපේක්ෂිත",
    badge: "bg-amber-50 text-amber-800 ring-amber-600/25",
    dot: "bg-amber-500",
    bar: "from-amber-500 via-orange-500 to-red-500",
  },
  draft: {
    en: "Draft",
    si: "කෙටුම්පත",
    badge: "bg-indigo-50 text-[#151b54] ring-indigo-600/20",
    dot: "bg-[#2e4097]",
    bar: "from-[#151b54] via-[#2e4097] to-indigo-600",
  },
  retired: {
    en: "Retired",
    si: "විශ්‍රාම ගැන්වූ",
    badge: "bg-slate-100 text-slate-600 ring-slate-300",
    dot: "bg-slate-400",
    bar: "from-slate-400 via-slate-500 to-slate-600",
  },
};

function ModalShell({ title, onClose, wide = false, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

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
        aria-label={title}
        className={`relative max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl ${
          wide ? "max-w-2xl" : "max-w-md"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function StatusBadge({ status, t }) {
  const meta = STATUS_META[status] || STATUS_META.draft;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {t(meta.en, meta.si)}
    </span>
  );
}

function AuditModal({ rule, events, loading, onClose, t }) {
  return (
    <ModalShell title={t("Audit history", "විගණන ඉතිහාසය")} wide onClose={onClose}>
      <div className="bg-gradient-to-r from-[#151b54] via-[#1d2770] to-[#2e4097] px-6 py-5 text-white">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-widest text-blue-200">
              {rule.tool_key} · {rule.rule_version || "v1"}
            </span>
            <h2 className="mt-1 truncate font-serif text-2xl font-bold text-white">{rule.source_title}</h2>
            <p className="mt-1 text-xs text-blue-100/85">
              {t("Rule lifecycle and verification audit trail", "රීති ජීවන චක්‍රය සහ සත්‍යාපන ඉතිහාසය")}
            </p>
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

      <div className="p-6">
        {loading ? (
          <div className="space-y-3" aria-hidden="true">
            <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : events?.length ? (
          <ol className="relative space-y-4 border-l-2 border-blue-200 pl-6">
            {events.map((event) => (
              <li key={event.id} className="relative rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <span
                  aria-hidden="true"
                  className="absolute -left-[31px] top-4 h-3 w-3 rounded-full border-2 border-white bg-[#2e4097] shadow-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-sm font-bold capitalize text-slate-900">
                    {event.action.replaceAll("_", " ")}
                  </strong>
                  <time className="text-xs text-slate-500">{new Date(event.created_at).toLocaleString()}</time>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  <span className="rounded bg-white px-1.5 py-0.5 ring-1 ring-slate-200">{event.from_status || "new"}</span>
                  <span className="mx-1.5 text-slate-400">→</span>
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-[#151b54] ring-1 ring-blue-200">
                    {event.to_status}
                  </span>
                  <span className="ml-2 text-slate-500">· {t("by", "විසින්")} {event.actor}</span>
                </p>
                {event.details && <p className="mt-2 text-xs leading-5 text-slate-700">{event.details}</p>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-10 text-center text-sm text-slate-500">
            {t("No audit events recorded for this rule yet.", "මෙම රීතිය සඳහා තවම විගණන වාර්තා නොමැත.")}
          </p>
        )}

        <div className="mt-5 flex justify-end border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t("Close", "වසන්න")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export default function LegalToolsManagementPage() {
  const { t } = useLanguage();
  const composerRef = useRef(null);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [toolFilter, setToolFilter] = useState("all");
  const [viewMode, setViewMode] = useState("cards");

  const [auditRule, setAuditRule] = useState(null);
  const [auditEvents, setAuditEvents] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setRules(await getJson("/api/admin/legal-tools/rules"));
      setError("");
    } catch (e) {
      setError(e.message || t("Could not load legal tool rules."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  function openNewComposer() {
    setEditing(false);
    setForm(blank);
    setFile(null);
    setComposerOpen(true);
    requestAnimationFrame(() => composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function startEdit(rule) {
    setEditing(true);
    setForm({ ...blank, ...rule, dates_confirmed: Boolean(rule.dates_confirmed) });
    setFile(null);
    setComposerOpen(true);
    requestAnimationFrame(() => composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function closeComposer() {
    setComposerOpen(false);
    setEditing(false);
    setForm(blank);
    setFile(null);
  }

  async function upload() {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("source", file);
      const result = await postForm("/api/admin/legal-tools/sources", body);
      setForm((current) => ({
        ...current,
        source_file: result.source_file,
        source_title: current.source_title || result.suggested_title,
        publication_date: current.publication_date || result.suggested_dates?.[0] || "",
      }));
      const msg = `Uploaded ${result.original_name}. Confirm the suggested dates before saving.`;
      setNotice(msg);
      showToast(t("Source document uploaded.", "මූලාශ්‍ර ලේඛනය උඩුගත කරන ලදී."));
    } catch (e) {
      setError(e.message);
      showToast(e.message, "error");
    } finally {
      setUploading(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await postJson("/api/admin/legal-tools/rules", form);
      const msg = editing ? t("Rule updated.", "රීතිය යාවත්කාලීන විය.") : t("Rule saved.", "රීතිය සුරැකුණි.");
      setNotice(msg);
      showToast(msg);
      closeComposer();
      await load();
    } catch (e) {
      setError(e.message);
      showToast(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function workflow(rule, action) {
    setBusy(true);
    setError("");
    try {
      await postJson(`/api/admin/legal-tools/rules/${rule.id}/workflow/${action}`, { actor: "admin" });
      const msg = `Rule ${action.replaceAll("_", " ")} completed.`;
      setNotice(msg);
      showToast(msg);
      await load();
    } catch (e) {
      setError(e.message);
      showToast(e.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function openAudit(rule) {
    setAuditRule(rule);
    setAuditEvents([]);
    setAuditLoading(true);
    try {
      setAuditEvents(await getJson(`/api/admin/legal-tools/rules/${rule.id}/audit`));
    } catch (e) {
      setError(e.message);
    } finally {
      setAuditLoading(false);
    }
  }

  const counts = useMemo(
    () => ({
      total: rules.length,
      verified: rules.filter((r) => r.status === "verified").length,
      pending_review: rules.filter((r) => r.status === "pending_review").length,
      draft: rules.filter((r) => r.status === "draft").length,
      retired: rules.filter((r) => r.status === "retired").length,
    }),
    [rules]
  );

  const toolKeys = useMemo(
    () => Array.from(new Set(rules.map((r) => r.tool_key).filter(Boolean))).sort(),
    [rules]
  );

  const filteredRules = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return rules.filter((rule) => {
      if (statusFilter !== "all" && rule.status !== statusFilter) return false;
      if (toolFilter !== "all" && rule.tool_key !== toolFilter) return false;
      if (!needle) return true;
      return [rule.tool_key, rule.category, rule.source_title, rule.formula, rule.source_type, rule.reviewer].some(
        (v) => v?.toLocaleLowerCase().includes(needle)
      );
    });
  }, [rules, query, statusFilter, toolFilter]);

  const statCards = [
    {
      key: "all",
      label: t("Total rules", "මුළු රීති"),
      value: counts.total,
      hint: t("Show all tool rules", "සියලු රීති පෙන්වන්න"),
      tone: "border-[#151b54] bg-gradient-to-br from-[#151b54] via-[#1d2770] to-[#2e4097] shadow-md shadow-[#151b54]/20",
    },
    {
      key: "verified",
      label: t("Verified live", "සත්‍යාපිත රීති"),
      value: counts.verified,
      hint: t("Active in public tools", "පොදු මෙවලම්වල සක්‍රියයි"),
      tone: "border-emerald-700 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 shadow-md shadow-emerald-600/20",
    },
    {
      key: "pending_review",
      label: t("Pending review", "සමාලෝචනය අපේක්ෂිත"),
      value: counts.pending_review,
      hint: t("Awaiting verification", "සත්‍යාපනය බලාපොරොත්තුවෙන්"),
      tone: "border-orange-600 bg-gradient-to-br from-amber-500 via-orange-600 to-red-600 shadow-md shadow-orange-600/20",
    },
    {
      key: "draft",
      label: t("Drafts", "කෙටුම්පත්"),
      value: counts.draft,
      hint: t("In preparation", "සකසමින් පවතී"),
      tone: "border-violet-700 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 shadow-md shadow-violet-600/20",
    },
  ];

  return (
    <AdminShell
      actions={
        <>
          <button type="button" className={headerBtn.success} onClick={load} disabled={loading}>
            {loading ? t("Loading…", "පූරණය වෙමින්…") : t("Refresh", "යාවත්කාලීන කරන්න")}
          </button>
          <button
            type="button"
            className={headerBtn.primary}
            onClick={() => (composerOpen && !editing ? closeComposer() : openNewComposer())}
          >
            {composerOpen && !editing ? t("Close editor", "සංස්කාරකය වසන්න") : `+ ${t("Add rule", "රීතියක් එක් කරන්න")}`}
          </button>
        </>
      }
    >
      <div className="mx-auto max-w-6xl">
        <div>
          <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">
            {t("Legal tool rules", "නීති මෙවලම් රීති")}
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            {t(
              "Manage verified official sources, formulas, effective dates, and review workflows for citizen legal calculators.",
              "පුරවැසි නීති ගණක යන්ත්‍ර සඳහා නිල මූලාශ්‍ර, සූත්‍ර, බලාත්මක දිනයන් සහ සමාලෝචන ක්‍රියාවලි කළමනාකරණය කරන්න."
            )}
          </p>
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-900">
            {notice}
          </p>
        )}

        <dl className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={() => setStatusFilter(card.key)}
              className={`rounded-2xl border p-5 text-left text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${card.tone} ${
                statusFilter === card.key ? "ring-2 ring-slate-900/20 ring-offset-2" : ""
              }`}
            >
              <dt className="text-sm font-medium text-white/85">{card.label}</dt>
              <dd className="mt-2 font-serif text-4xl font-bold tabular-nums text-white">{card.value}</dd>
              <p className="mt-2 text-xs font-semibold text-white/80">{card.hint} →</p>
            </button>
          ))}
        </dl>

        {composerOpen && (
          <section
            ref={composerRef}
            className="mt-6 overflow-hidden rounded-2xl border-2 border-[#151b54]/15 bg-white shadow-lg shadow-blue-950/5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#151b54] via-[#1d2770] to-[#2e4097] px-6 py-4 text-white">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-blue-200">
                  {editing ? t("Editing rule", "රීතිය සංස්කරණය") : t("Rule builder", "රීති සකසනය")}
                </span>
                <h2 className="font-serif text-2xl font-bold text-white">
                  {editing ? `${form.tool_key} · ${form.source_title || "Rule"}` : t("Add new legal tool rule", "නව නීති මෙවලම් රීතියක් එක් කරන්න")}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeComposer}
                className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                {t("Close", "වසන්න")}
              </button>
            </div>

            <form onSubmit={save} className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={label}>
                    {t("Tool key", "මෙවලම් යතුර")}
                    <input className={field} value={form.tool_key} onChange={(e) => update("tool_key", e.target.value)} required placeholder="epf, etf, gratuity…" />
                  </label>
                  <label className={label}>
                    {t("Category", "වර්ගය")}
                    <input className={field} value={form.category} onChange={(e) => update("category", e.target.value)} required />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                  <label className={label}>
                    {t("Source title", "මූලාශ්‍රයේ මාතෘකාව")}
                    <input className={field} value={form.source_title} onChange={(e) => update("source_title", e.target.value)} required />
                  </label>
                  <label className={label}>
                    {t("Source type", "මූලාශ්‍ර වර්ගය")}
                    <select className={field} value={form.source_type} onChange={(e) => update("source_type", e.target.value)}>
                      <option>Act</option>
                      <option>Regulation</option>
                      <option>Gazette</option>
                      <option>Official guidance</option>
                      <option>Fee schedule</option>
                    </select>
                  </label>
                </div>

                <label className={label}>
                  {t("Official source URL", "නිල මූලාශ්‍ර සබැඳිය")}
                  <input type="url" className={field} placeholder="https://…" value={form.source_url} onChange={(e) => update("source_url", e.target.value)} required />
                </label>

                <label className={label}>
                  {t("Formula / calculation rule", "සූත්‍රය / ගණනය කිරීමේ රීතිය")}
                  <input className={field} value={form.formula} onChange={(e) => update("formula", e.target.value)} required placeholder="e.g. Employee 8%; employer 12% of total monthly earnings" />
                </label>

                <label className={label}>
                  {t("Assumptions & notes", "උපකල්පන සහ සටහන්")}
                  <textarea rows="3" className={field} value={form.assumptions} onChange={(e) => update("assumptions", e.target.value)} />
                </label>
              </div>

              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t("Source document & effective dates", "මූලාශ්‍ර ලේඛනය සහ දිනයන්")}
                </h3>

                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {t("Upload official source", "නිල මූලාශ්‍රය උඩුගත කරන්න")}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt,.html"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#151b54] hover:file:bg-blue-100"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={upload}
                    disabled={!file || uploading}
                    className="mt-2.5 h-8.5 w-full rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-[#151b54] transition-colors hover:bg-blue-100 disabled:opacity-50"
                  >
                    {uploading ? t("Uploading…", "උඩුගත කරමින්…") : t("Upload & suggest dates", "උඩුගත කර දිනයන් යෝජනා කරන්න")}
                  </button>
                  {form.source_file && (
                    <p className="mt-2 truncate rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                      {t("Stored:", "සුරැකි ගොනුව:")} {form.source_file}
                    </p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={label}>
                    {t("Publication date", "පළ කළ දිනය")}
                    <input type="date" className={field} value={form.publication_date || ""} onChange={(e) => update("publication_date", e.target.value)} />
                  </label>
                  <label className={label}>
                    {t("Effective from", "බලාත්මක දිනය")}
                    <input type="date" className={field} value={form.effective_from || ""} onChange={(e) => update("effective_from", e.target.value)} required />
                  </label>
                  <label className={label}>
                    {t("Effective until", "අවසන් දිනය")}
                    <input type="date" className={field} value={form.effective_until || ""} onChange={(e) => update("effective_until", e.target.value)} />
                  </label>
                  <label className={label}>
                    {t("Rule version", "අනුවාදය")}
                    <input className={field} value={form.rule_version} onChange={(e) => update("rule_version", e.target.value)} required />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={label}>
                    {t("Jurisdiction", "අධිකරණ බල ප්‍රදේශය")}
                    <input className={field} value={form.jurisdiction} onChange={(e) => update("jurisdiction", e.target.value)} required />
                  </label>
                  <label className={label}>
                    {t("Status", "තත්ත්වය")}
                    <select className={field} value={form.status} onChange={(e) => update("status", e.target.value)}>
                      <option value="draft">{t("Draft", "කෙටුම්පත")}</option>
                      <option value="pending_review">{t("Pending review", "සමාලෝචනය අපේක්ෂිත")}</option>
                      <option value="retired">{t("Retired", "විශ්‍රාම ගැන්වූ")}</option>
                    </select>
                  </label>
                </div>

                <label className={label}>
                  {t("Reviewer", "සමාලෝචකයා")}
                  <input className={field} value={form.reviewer || ""} onChange={(e) => update("reviewer", e.target.value)} />
                </label>

                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#151b54]"
                    checked={Boolean(form.dates_confirmed)}
                    onChange={(e) => update("dates_confirmed", e.target.checked)}
                  />
                  <span>{t("I confirmed the publication and effective dates against the official source.", "නිල මූලාශ්‍රයට අනුව පළ කළ සහ බලාත්මක දිනයන් මා විසින් තහවුරු කරන ලදී.")}</span>
                </label>

                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <button type="submit" className={`${headerBtn.primary} flex-1`} disabled={busy}>
                    {busy ? t("Saving…", "සුරකිමින්…") : editing ? t("Update rule", "රීතිය යාවත්කාලීන කරන්න") : t("Save rule", "රීතිය සුරකින්න")}
                  </button>
                  <button type="button" className={headerBtn.secondary} onClick={closeComposer}>
                    {t("Cancel", "අවලංගු කරන්න")}
                  </button>
                </div>
              </div>
            </form>
          </section>
        )}

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-slate-800" htmlFor="rule-search">
                {t("Search stored rules", "සුරැකි රීති සොයන්න")}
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
                  id="rule-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("Tool key, title, category, or formula…", "මෙවලම් යතුර, මාතෘකාව, වර්ගය හෝ සූත්‍රය…")}
                  className="block w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                {[
                  ["all", t("All", "සියල්ල")],
                  ["verified", t("Verified", "සත්‍යාපිත")],
                  ["pending_review", t("Pending", "අපේක්ෂිත")],
                  ["draft", t("Draft", "කෙටුම්පත්")],
                  ["retired", t("Retired", "විශ්‍රාම")],
                ].map(([value, text]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatusFilter(value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === value ? "bg-[#151b54] text-white shadow-xs" : "text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    {text}
                  </button>
                ))}
              </div>

              {toolKeys.length > 1 && (
                <select
                  aria-label={t("Filter by tool key", "මෙවලම් යතුර අනුව පෙරන්න")}
                  value={toolFilter}
                  onChange={(e) => setToolFilter(e.target.value)}
                  className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold uppercase text-slate-700 focus:border-blue-600 focus:outline-none"
                >
                  <option value="all">{t("All tools", "සියලු මෙවලම්")}</option>
                  {toolKeys.map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
              )}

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
            {t("Showing", "පෙන්වන්නේ")} <strong className="text-slate-800">{filteredRules.length}</strong> {t("of", "න්")}{" "}
            <strong className="text-slate-800">{rules.length}</strong> {t("rules", "රීති")}
          </p>
        </section>

        <section className="mt-5">
          {!filteredRules.length ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center shadow-xs">
              <p className="text-base font-semibold text-slate-700">
                {loading ? t("Loading rules…", "රීති පූරණය වෙමින්…") : t("No rules match your current filters.", "වත්මන් පෙරහන්වලට ගැළපෙන රීති නොමැත.")}
              </p>
            </div>
          ) : viewMode === "list" ? (
            <div className="space-y-3">
              {filteredRules.map((rule) => (
                <article
                  key={rule.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#151b54]">
                        {rule.tool_key}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {rule.rule_version || "v1"}
                      </span>
                      <StatusBadge status={rule.status} t={t} />
                    </div>
                    <h3 className="mt-1.5 font-serif text-lg font-bold text-slate-950">{rule.source_title}</h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {rule.category} · {rule.source_type} · {t("Effective", "බලාත්මක")} {rule.effective_from}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => startEdit(rule)} className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      {t("Edit", "සංස්කරණය")}
                    </button>
                    {rule.status === "draft" && (
                      <button type="button" disabled={busy} onClick={() => workflow(rule, "submit_review")} className="h-9 rounded-lg bg-[#151b54] px-3 text-xs font-semibold text-white hover:bg-[#223082]">
                        {t("Submit review", "සමාලෝචනයට")}
                      </button>
                    )}
                    {rule.status === "pending_review" && (
                      <button type="button" disabled={busy} onClick={() => workflow(rule, "verify")} className="h-9 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700">
                        {t("Verify", "සත්‍යාපනය")}
                      </button>
                    )}
                    {rule.status === "verified" && (
                      <button type="button" disabled={busy} onClick={() => workflow(rule, "retire")} className="h-9 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100">
                        {t("Retire", "විශ්‍රාම")}
                      </button>
                    )}
                    <button type="button" onClick={() => openAudit(rule)} className="h-9 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-[#151b54] hover:bg-blue-100">
                      {t("Audit", "ඉතිහාසය")}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {filteredRules.map((rule) => {
                const meta = STATUS_META[rule.status] || STATUS_META.draft;
                return (
                  <article
                    key={rule.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-950/10"
                  >
                    <div className={`h-1.5 w-full bg-gradient-to-r ${meta.bar}`} aria-hidden="true" />
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#151b54] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                            {rule.tool_key}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            {rule.rule_version || "v1"}
                          </span>
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#151b54]">
                            {rule.category}
                          </span>
                        </div>
                        <StatusBadge status={rule.status} t={t} />
                      </div>

                      <h3 className="mt-3 font-serif text-xl font-bold leading-snug text-slate-950">
                        {rule.source_title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        {rule.source_type} · {rule.jurisdiction || "Sri Lanka"}
                      </p>

                      <div className="mt-3.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {t("Formula / rule", "සූත්‍රය / රීතිය")}
                        </p>
                        <p className="mt-1 text-sm font-medium leading-6 text-slate-800">{rule.formula}</p>
                      </div>

                      <dl className="mt-3.5 grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <dt className="text-slate-500">{t("Effective from", "බලාත්මක දිනය")}</dt>
                          <dd className="mt-0.5 font-semibold text-slate-900">{rule.effective_from || "—"}</dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">{t("Reviewer", "සමාලෝචකයා")}</dt>
                          <dd className="mt-0.5 truncate font-semibold text-slate-900">{rule.reviewer || "—"}</dd>
                        </div>
                      </dl>

                      {rule.source_url && (
                        <a
                          href={rule.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                        >
                          {t("Open official source", "නිල මූලාශ්‍රය විවෘත කරන්න")} ↗
                        </a>
                      )}

                      <div className="mt-auto pt-4">
                        <div className="grid grid-cols-3 gap-2 border-t border-slate-200/80 pt-3.5">
                          <button
                            type="button"
                            onClick={() => startEdit(rule)}
                            className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                          >
                            {t("Edit", "සංස්කරණය")}
                          </button>

                          {rule.status === "draft" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => workflow(rule, "submit_review")}
                              className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg bg-[#151b54] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#223082] disabled:opacity-50"
                            >
                              {t("Submit", "ඉදිරිපත්")}
                            </button>
                          )}
                          {rule.status === "pending_review" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => workflow(rule, "verify")}
                              className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                            >
                              {t("Verify", "සත්‍යාපනය")}
                            </button>
                          )}
                          {rule.status === "verified" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => workflow(rule, "retire")}
                              className="inline-flex h-9 w-full items-center justify-center whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
                            >
                              {t("Retire", "විශ්‍රාම")}
                            </button>
                          )}
                          {rule.status === "retired" && (
                            <span className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-slate-100 px-2.5 text-xs font-semibold text-slate-500">
                              {t("Archived", "සංරක්ෂිතයි")}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => openAudit(rule)}
                            className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-xs font-semibold text-[#151b54] transition-colors hover:bg-blue-100"
                          >
                            {t("Audit", "ඉතිහාසය")}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {auditRule && (
        <AuditModal
          rule={auditRule}
          events={auditEvents}
          loading={auditLoading}
          onClose={() => setAuditRule(null)}
          t={t}
        />
      )}
    </AdminShell>
  );
}
