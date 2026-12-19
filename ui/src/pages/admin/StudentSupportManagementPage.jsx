import { useEffect, useState } from "react";
import { AdminShell } from "../../components/admin/AdminSidebar.jsx";
import { getJson, putJson } from "../../api/client.js";
import useLanguage from "../../hooks/useLanguage.jsx";
import { headerBtn } from "../../components/layout/Header.jsx";
import { field, label } from "../../shared/classes.js";
import { showToast } from "../../components/ToastHost.jsx";

const emptyCard = { q: "", a: "" };
const emptyQuestion = { question: "", choices: ["", "", "", ""], answer: "", source: "", section: "" };

const TOOLS = [
  { key: "reading", en: "Reading guide", si: "කියවීම් මාර්ගෝපදේශය", descEn: "Long-form student guides and statutory explanations.", descSi: "ශිෂ්‍ය මාර්ගෝපදේශ සහ නීතිමය පැහැදිලි කිරීම්." },
  { key: "flashcards", en: "Flashcards", si: "ෆ්ලෑෂ් කාඩ්පත්", descEn: "Interactive Q&A revision cards for quick recall.", descSi: "ඉක්මන් පුනරීක්ෂණය සඳහා ප්‍රශ්න හා පිළිතුරු කාඩ්පත්." },
  { key: "quiz", en: "Quiz mode", si: "ප්‍රශ්නාවලිය", descEn: "Source-cited multiple-choice practice questions.", descSi: "මූලාශ්‍ර සහිත බහුවරණ පුහුණු ප්‍රශ්න." },
  { key: "calm_mind", en: "Calm Mind Space", si: "සන්සුන් මනස් අවකාශය", descEn: "Quiet Garden breathing & wellbeing companion.", descSi: "හුස්ම ගැනීමේ සහ සුවතා අවකාශය." },
];

export default function StudentSupportManagementPage() {
  const { t } = useLanguage();
  const [support, setSupport] = useState(null);
  const [language, setLanguage] = useState("en");
  const [activeTab, setActiveTab] = useState("reading");
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const data = support?.[language];

  async function load() {
    setLoading(true);
    try {
      setSupport(await getJson("/api/content/pages/student-support"));
      setError("");
      setDirty(false);
    } catch (e) {
      setError(e.message || t("Could not load student support content."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function update(key, value) {
    setDirty(true);
    setSupport((current) => ({ ...current, [language]: { ...current[language], [key]: value } }));
  }

  function updateItem(key, index, value) {
    const list = [...(data?.[key] || [])];
    list[index] = value;
    update(key, list);
  }

  function confirmRemove() {
    if (!deleteTarget) return;
    const { key, index } = deleteTarget;
    update(key, (data?.[key] || []).filter((_, i) => i !== index));
    setDeleteTarget(null);
    showToast(t("Item removed. Save all changes to publish.", "අයිතමය ඉවත් කරන ලදී. ප්‍රකාශ කිරීමට සියලු වෙනස්කම් සුරකින්න."));
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      await putJson("/api/admin/content/pages/student-support", support);
      setDirty(false);
      showToast(t("Student support saved and published.", "ශිෂ්‍ය සහාය සුරැකි අතර ප්‍රකාශිතයි."));
    } catch (e) {
      setError(e.message);
      showToast(e.message, "error");
    } finally {
      setSaving(false);
    }
  }

  const flashcards = data?.flashcards || [];
  const questions = data?.quiz_questions || [];
  const enabledTools = TOOLS.filter((tool) => data?.tool_settings?.[tool.key] !== false).length;

  const statCards = [
    {
      key: "reading",
      label: t("Reading guide", "කියවීම් මාර්ගෝපදේශය"),
      value: data?.body?.trim() ? t("Ready", "සූදානම්") : t("Empty", "හිස්"),
      hint: `${(data?.body || "").length} ${t("characters", "අක්ෂර")}`,
      tone: "border-[#151b54] bg-gradient-to-br from-[#151b54] via-[#1d2770] to-[#2e4097] shadow-md shadow-[#151b54]/20",
    },
    {
      key: "flashcards",
      label: t("Flashcards", "ෆ්ලෑෂ් කාඩ්පත්"),
      value: flashcards.length,
      hint: language === "en" ? "English deck" : "සිංහල කට්ටලය",
      tone: "border-violet-700 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 shadow-md shadow-violet-600/20",
    },
    {
      key: "quiz",
      label: t("Quiz questions", "ප්‍රශ්නාවලි ප්‍රශ්න"),
      value: questions.length,
      hint: t("Source-cited MCQs", "මූලාශ්‍ර සහිත බහුවරණ"),
      tone: "border-emerald-700 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 shadow-md shadow-emerald-600/20",
    },
    {
      key: "tools",
      label: t("Active tools", "සක්‍රිය මෙවලම්"),
      value: `${enabledTools}/${TOOLS.length}`,
      hint: t("Student modules live", "සිසු මොඩියුල"),
      tone: "border-orange-600 bg-gradient-to-br from-amber-500 via-orange-600 to-red-600 shadow-md shadow-orange-600/20",
    },
  ];

  const tabs = [
    { key: "reading", label: t("Reading content", "කියවීම් අන්තර්ගතය") },
    { key: "flashcards", label: `${t("Flashcards", "ෆ්ලෑෂ් කාඩ්පත්")} (${flashcards.length})` },
    { key: "quiz", label: `${t("Quiz questions", "ප්‍රශ්නාවලිය")} (${questions.length})` },
    { key: "tools", label: t("Tools & wellbeing", "මෙවලම් සහ සුවතාව") },
  ];

  return (
    <AdminShell
      actions={
        <>
          <button type="button" className={headerBtn.success} onClick={load} disabled={loading || saving}>
            {loading ? t("Loading…", "පූරණය වෙමින්…") : t("Refresh", "යාවත්කාලීන කරන්න")}
          </button>
          <button type="button" className={headerBtn.primary} onClick={save} disabled={saving || !data}>
            {saving ? t("Saving…", "සුරකිමින්…") : t("Save all changes", "සියලු වෙනස්කම් සුරකින්න")}
          </button>
        </>
      }
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-4xl font-bold tracking-tight text-slate-950">
                {t("Student support management", "ශිෂ්‍ය සහාය කළමනාකරණය")}
              </h1>
              {dirty && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300">
                  {t("Unsaved changes", "සුරැක නැති වෙනස්කම්")}
                </span>
              )}
            </div>
            <p className="mt-2 max-w-2xl text-slate-600">
              {t(
                "Manage bilingual reading guides, flashcards, source-cited quiz questions, and student wellbeing modules.",
                "ද්විභාෂා කියවීම් මාර්ගෝපදේශ, ෆ්ලෑෂ් කාඩ්පත්, මූලාශ්‍ර සහිත ප්‍රශ්නාවලි සහ ශිෂ්‍ය සුවතා මොඩියුල කළමනාකරණය කරන්න."
              )}
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
                language === "en" ? "bg-black text-white shadow-xs" : "text-slate-600 hover:text-slate-950"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage("si")}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
                language === "si" ? "bg-black text-white shadow-xs" : "text-slate-600 hover:text-slate-950"
              }`}
            >
              සිංහල
            </button>
          </div>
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
              onClick={() => setActiveTab(card.key)}
              className={`rounded-2xl border p-5 text-left text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${card.tone} ${
                activeTab === card.key ? "ring-2 ring-slate-900/20 ring-offset-2" : ""
              }`}
            >
              <dt className="text-sm font-medium text-white/85">{card.label}</dt>
              <dd className="mt-2 font-serif text-4xl font-bold tabular-nums text-white">{card.value}</dd>
              <p className="mt-2 text-xs font-semibold text-white/80">{card.hint} →</p>
            </button>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === tab.key
                  ? "bg-gradient-to-r from-[#151b54] to-[#2e4097] text-white shadow-sm"
                  : "text-slate-600 hover:bg-blue-50 hover:text-[#151b54]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading && !data && (
          <div className="mt-6 space-y-4" aria-hidden="true">
            <div className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />
            <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
          </div>
        )}

        {data && activeTab === "reading" && (
          <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-gradient-to-r from-[#151b54] via-[#1d2770] to-[#2e4097] px-6 py-4 text-white">
              <h2 className="font-serif text-2xl font-bold">{t("Reading content", "කියවීම් අන්තර්ගතය")}</h2>
              <p className="mt-0.5 text-xs text-blue-100/90">
                {language === "en" ? "Editing English public guide" : "සිංහල පොදු මාර්ගෝපදේශය සංස්කරණය කරමින්"}
              </p>
            </div>
            <div className="space-y-4 p-6">
              <label className={label}>
                {t("Page heading", "පිටු මාතෘකාව")}
                <input className={field} value={data.title || ""} onChange={(e) => update("title", e.target.value)} />
              </label>
              <label className={label}>
                {t("Introduction", "හැඳින්වීම")}
                <textarea rows="3" className={field} value={data.intro || ""} onChange={(e) => update("intro", e.target.value)} />
              </label>
              <label className={label}>
                <span className="flex items-center justify-between">
                  <span>{t("Page details", "පිටු විස්තර")}</span>
                  <span className="text-xs font-normal text-slate-400">{(data.body || "").length} chars</span>
                </span>
                <textarea
                  rows="10"
                  className={`${field} leading-6`}
                  value={data.body || ""}
                  onChange={(e) => update("body", e.target.value)}
                />
              </label>
            </div>
          </section>
        )}

        {data && activeTab === "flashcards" && (
          <section className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div>
                <h2 className="font-serif text-2xl font-bold text-slate-950">{t("Flashcards deck", "ෆ්ලෑෂ් කාඩ්පත් කට්ටලය")}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {t("Create short question-and-answer revision cards for law students.", "නීති සිසුන් සඳහා කෙටි ප්‍රශ්න හා පිළිතුරු කාඩ්පත් සාදන්න.")}
                </p>
              </div>
              <button
                type="button"
                className={headerBtn.primary}
                onClick={() => update("flashcards", [...flashcards, { ...emptyCard }])}
              >
                + {t("Add card", "කාඩ්පතක් එක් කරන්න")}
              </button>
            </div>

            {flashcards.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {flashcards.map((item, index) => (
                  <article key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="h-1.5 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600" aria-hidden="true" />
                    <div className="p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800 ring-1 ring-violet-200">
                          {t("Card", "කාඩ්පත")} #{index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ key: "flashcards", index, label: `Card #${index + 1}` })}
                          className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-600 hover:text-white"
                        >
                          {t("Delete", "මකන්න")}
                        </button>
                      </div>
                      <label className={label}>
                        {t("Question", "ප්‍රශ්නය")}
                        <input
                          className={field}
                          value={item.q || ""}
                          onChange={(e) => updateItem("flashcards", index, { ...item, q: e.target.value })}
                        />
                      </label>
                      <label className={`${label} mt-3`}>
                        {t("Answer", "පිළිතුර")}
                        <textarea
                          rows="3"
                          className={field}
                          value={item.a || ""}
                          onChange={(e) => updateItem("flashcards", index, { ...item, a: e.target.value })}
                        />
                      </label>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
                <p className="text-sm font-semibold text-slate-600">{t("No flashcards yet. Add the first one.", "තවම ෆ්ලෑෂ් කාඩ්පත් නොමැත.")}</p>
              </div>
            )}
          </section>
        )}

        {data && activeTab === "quiz" && (
          <section className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div>
                <h2 className="font-serif text-2xl font-bold text-slate-950">{t("Approved quiz questions", "අනුමත ප්‍රශ්නාවලි ප්‍රශ්න")}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {t("Every question can include its verified legal source and section citation.", "සෑම ප්‍රශ්නයකටම එහි නීති මූලාශ්‍රය සහ වගන්තිය ඇතුළත් කළ හැක.")}
                </p>
              </div>
              <button
                type="button"
                className={headerBtn.primary}
                onClick={() => update("quiz_questions", [...questions, { ...emptyQuestion, choices: [...emptyQuestion.choices] }])}
              >
                + {t("Add question", "ප්‍රශ්නයක් එක් කරන්න")}
              </button>
            </div>

            {questions.length ? (
              <div className="space-y-4">
                {questions.map((item, index) => {
                  const choices = item.choices || ["", "", "", ""];
                  return (
                    <article key={index} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600" aria-hidden="true" />
                      <div className="p-5">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
                            {t("Question", "ප්‍රශ්නය")} #{index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ key: "quiz_questions", index, label: `Question #${index + 1}` })}
                            className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-600 hover:text-white"
                          >
                            {t("Delete", "මකන්න")}
                          </button>
                        </div>

                        <label className={label}>
                          {t("Question", "ප්‍රශ්නය")}
                          <textarea
                            rows="2"
                            className={field}
                            value={item.question || ""}
                            onChange={(e) => updateItem("quiz_questions", index, { ...item, question: e.target.value })}
                          />
                        </label>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {choices.map((choice, choiceIndex) => {
                            const isCorrect = item.answer && choice && item.answer.trim() === choice.trim();
                            return (
                              <label
                                className={`block rounded-xl border p-3 text-xs font-semibold ${
                                  isCorrect ? "border-emerald-400 bg-emerald-50/70 text-emerald-900" : "border-slate-200 bg-slate-50/60 text-slate-700"
                                }`}
                                key={choiceIndex}
                              >
                                <span className="flex items-center justify-between">
                                  <span>{t("Choice", "විකල්පය")} {choiceIndex + 1}</span>
                                  {isCorrect && <span className="text-[11px] font-bold text-emerald-700">✓ {t("Correct", "නිවැරදි")}</span>}
                                </span>
                                <input
                                  className={field}
                                  value={choice}
                                  onChange={(e) =>
                                    updateItem("quiz_questions", index, {
                                      ...item,
                                      choices: choices.map((x, i) => (i === choiceIndex ? e.target.value : x)),
                                    })
                                  }
                                />
                              </label>
                            );
                          })}
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-3">
                          <label className={label}>
                            {t("Correct answer", "නිවැරදි පිළිතුර")}
                            <input
                              className={field}
                              value={item.answer || ""}
                              onChange={(e) => updateItem("quiz_questions", index, { ...item, answer: e.target.value })}
                            />
                          </label>
                          <label className={label}>
                            {t("Source law / document", "මූලාශ්‍ර නීතිය / ලේඛනය")}
                            <input
                              className={field}
                              value={item.source || ""}
                              onChange={(e) => updateItem("quiz_questions", index, { ...item, source: e.target.value })}
                            />
                          </label>
                          <label className={label}>
                            {t("Section citation", "වගන්තිය")}
                            <input
                              className={field}
                              value={item.section || ""}
                              onChange={(e) => updateItem("quiz_questions", index, { ...item, section: e.target.value })}
                            />
                          </label>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
                <p className="text-sm font-semibold text-slate-600">{t("No approved questions yet. Add the first one.", "තවම ප්‍රශ්න නොමැත.")}</p>
              </div>
            )}
          </section>
        )}

        {data && activeTab === "tools" && (
          <section className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {TOOLS.map((tool) => {
                const enabled = data.tool_settings?.[tool.key] !== false;
                return (
                  <div
                    key={tool.key}
                    className={`flex items-start justify-between gap-4 rounded-2xl border p-5 shadow-sm transition-colors ${
                      enabled ? "border-blue-200 bg-white" : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <div>
                      <h3 className="font-serif text-lg font-bold text-slate-950">{t(tool.en, tool.si)}</h3>
                      <p className="mt-1 text-sm text-slate-600">{t(tool.descEn, tool.descSi)}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={t(tool.en, tool.si)}
                      onClick={() => update("tool_settings", { ...(data.tool_settings || {}), [tool.key]: !enabled })}
                      className={`relative mt-1 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                        enabled ? "bg-[#151b54]" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          enabled ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <label className={label}>
                {t("Wellbeing disclaimer", "සුවතා වියාචනය")}
                <textarea
                  rows="3"
                  className={field}
                  value={data.disclaimer || ""}
                  onChange={(e) => update("disclaimer", e.target.value)}
                />
              </label>
              <div className="mt-4 flex justify-end">
                <button type="button" className={headerBtn.primary} onClick={save} disabled={saving}>
                  {saving ? t("Saving…", "සුරකිමින්…") : t("Save all changes", "සියලු වෙනස්කම් සුරකින්න")}
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="font-serif text-xl font-bold text-slate-950">{t("Remove item?", "අයිතමය ඉවත් කරන්නද?")}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {deleteTarget.label} {t("will be removed from this draft. Click Save all changes to publish.", "මෙම කෙටුම්පතෙන් ඉවත් කරනු ඇත. ප්‍රකාශ කිරීමට සුරකින්න.")}
            </p>
            <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("Cancel", "අවලංගු කරන්න")}
              </button>
              <button
                type="button"
                onClick={confirmRemove}
                className="h-9.5 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
              >
                {t("Remove", "ඉවත් කරන්න")}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
