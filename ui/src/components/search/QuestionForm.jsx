import useLanguage from "../../hooks/useLanguage.jsx";

const EXAMPLES = [
  "My phone was snatched from my bag on a bus",
  "My landlord wants me out within a week",
  "My employer has not paid my salary for two months",
];

export default function QuestionForm({
  question,
  setQuestion,
  asOf,
  setAsOf,
  aiEnabled,
  setAiEnabled,
  aiAvailable,
  busy,
  onSubmit,
  content = {},
  examples,
}) {
  const { t } = useLanguage();
  const sampleRows =
    Array.isArray(examples) && examples.length
      ? examples
      : EXAMPLES.map((title) => ({ title, query: title }));
  const canSubmit = !busy && question.trim().length >= 3;

  return (
    <section className="overflow-hidden rounded-2xl border-2 border-[#151b54]/20 bg-white shadow-[0_22px_60px_-15px_rgba(21,27,84,0.22),0_4px_16px_-4px_rgba(21,27,84,0.08)] ring-1 ring-[#151b54]/5">
      <form onSubmit={onSubmit}>
        <div className="flex items-center justify-between gap-3 bg-[#182445] px-5 py-3.5 text-white">
          <label
            htmlFor="question"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-wide text-white"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]"
            />
            {content.questionLabel ||
              t("Describe what happened", "සිදු වූ දේ විස්තර කරන්න")}
          </label>
          <span
            className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-blue-50 ring-1 ring-white/20"
            aria-hidden="true"
          >
            {question.length} / 4000
          </span>
        </div>

        <textarea
          id="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows="3"
          maxLength="4000"
          placeholder={
            content.placeholder ||
            t(
              "Write it the way you would tell a friend. Include what happened, when, and where.",
              "මිතුරෙකුට කියන ආකාරයට සිදු වූ දේ, වේලාව සහ ස්ථානය විස්තර කරන්න."
            )
          }
          className="block min-h-[120px] w-full resize-y border-0 bg-white px-5 py-4 font-serif text-[17px] leading-7 text-slate-950 placeholder:font-sans placeholder:text-[15px] placeholder:text-slate-400 focus:outline-none focus-visible:outline-none focus:ring-0"
        />

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/80 bg-slate-50/75 px-5 py-3">
          <span className="mr-0.5 text-[11px] font-bold uppercase tracking-wider text-[#151b54]">
            {t("Try:", "උදාහරණ:")}
          </span>
          {sampleRows.map((example) => (
            <button
              key={example.title}
              type="button"
              onClick={() =>
                setQuestion(example.query || example.desc || example.title)
              }
              className="rounded-full border border-slate-300/90 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#3fd0cf] hover:bg-gradient-to-r hover:from-[#14336b] hover:to-[#2b7bbf] hover:text-white hover:shadow-md active:translate-y-0"
            >
              {example.title}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 bg-gradient-to-b from-slate-50 to-slate-100/90 px-5 py-4">
          <label className="text-xs font-semibold tracking-wide text-slate-700">
            {t(
              "Check the law as it stood on (optional)",
              "අදාළ දිනයේ නීතිය පරීක්ෂා කරන්න (විකල්ප)"
            )}
            <input
              type="date"
              value={asOf}
              onChange={(e) => setAsOf(e.target.value)}
              className="mt-1.5 block rounded-lg border border-[#5b8fd1] bg-[#243454] px-3 py-2 text-sm font-semibold text-white shadow-md shadow-[#080d1c]/20 transition-colors [color-scheme:dark] focus:border-[#3fd0cf] focus:outline-none focus:ring-2 focus:ring-[#3fd0cf]/30"
            />
          </label>
          <button
            disabled={!canSubmit}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#243454] px-5 text-sm font-semibold text-white shadow-md shadow-[#080d1c]/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#304568] hover:shadow-lg hover:shadow-[#080d1c]/30 active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-slate-800/85 disabled:text-slate-200 disabled:shadow-none disabled:opacity-75"
          >
            <span>
              {busy
                ? t("Searching sources…", "මූලාශ්‍ර සොයමින්…")
                : content.submitButton ||
                  t("Find relevant law", "අදාළ නීතිය සොයන්න")}
            </span>
            {!busy && (
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            )}
          </button>
        </div>

        <div className="border-t border-slate-200 bg-white px-5 py-3.5 transition-colors has-[:checked]:bg-blue-50/45">
          <label
            className={`flex items-start gap-2.5 text-sm ${
              aiAvailable
                ? "cursor-pointer text-slate-800"
                : "cursor-not-allowed text-slate-500"
            }`}
          >
            <input
              type="checkbox"
              checked={!!aiEnabled}
              onChange={(e) => setAiEnabled(e.target.checked)}
              disabled={!aiAvailable || busy}
              className="mt-0.5 h-4 w-4 rounded border-slate-400 text-[#151b54] focus:ring-[#2e4097] disabled:cursor-not-allowed"
            />
            <span>
              <strong className="font-semibold text-slate-900">
                {t(
                  "Use AI to explain the sources (optional)",
                  "මූලාශ්‍ර පැහැදිලි කිරීමට AI භාවිත කරන්න (විකල්ප)"
                )}
              </strong>
              <span className="mt-0.5 block text-xs font-normal text-slate-600">
                {aiAvailable
                  ? t(
                      "Off by default. Matching verified legal sources are shown either way.",
                      "පෙරනිමියෙන් අක්‍රියයි. දෙවිධියෙන්ම ගැළපෙන සත්‍යාපිත නීති මූලාශ්‍ර පෙන්වයි."
                    )
                  : t(
                      "AI explanations are currently disabled by the administrator.",
                      "පරිපාලක විසින් AI පැහැදිලි කිරීම් දැනට අක්‍රිය කර ඇත."
                    )}
              </span>
            </span>
          </label>
        </div>
      </form>
      <p className="flex items-center gap-2 border-t border-slate-200/80 bg-[#151b54]/[0.03] px-5 py-2.5 text-xs font-medium text-slate-600">
        <svg
          className="h-3.5 w-3.5 shrink-0 text-[#2e4097]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <span>
          {content.privacyNotice ||
            t(
              "Leave out names, ID numbers and other private details.",
              "නම්, හැඳුනුම්පත් අංක සහ පෞද්ගලික තොරතුරු ඇතුළත් නොකරන්න."
            )}
        </span>
      </p>
    </section>
  );
}
