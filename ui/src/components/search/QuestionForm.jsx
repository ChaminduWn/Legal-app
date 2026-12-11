import { primary } from "../../shared/classes.js";
import useLanguage from "../../hooks/useLanguage.jsx";

const EXAMPLES = [
  "My phone was snatched from my bag on a bus",
  "My landlord wants me out within a week",
  "My employer has not paid my salary for two months",
];

export default function QuestionForm({ question, setQuestion, asOf, setAsOf, aiEnabled, setAiEnabled, aiAvailable, busy, onSubmit, content = {}, examples }) {
  const { language, t } = useLanguage();
  const sampleRows = Array.isArray(examples) && examples.length ? examples : EXAMPLES.map(title => ({ title, query: title }));
  return (
    <section className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
      <form onSubmit={onSubmit}>
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
          <label htmlFor="question" className="text-sm font-semibold text-slate-900">{content.questionLabel || t("Describe what happened", "සිදු වූ දේ විස්තර කරන්න")}</label>
          <span className="text-xs text-slate-500" aria-hidden="true">{question.length} / 4000</span>
        </div>
        <textarea
          id="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows="6"
          maxLength="4000"
          placeholder={content.placeholder || t("Write it the way you would tell a friend. Include what happened, when, and where.", "මිතුරෙකුට කියන ආකාරයට සිදු වූ දේ, වේලාව සහ ස්ථානය විස්තර කරන්න.")}
          className="block w-full resize-y border-0 bg-white p-5 font-serif text-[17px] leading-8 text-slate-900 placeholder:font-sans placeholder:text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-200"
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-3">
          <span className="text-xs text-slate-500">{t("Try:", "උදාහරණ:")}</span>
          {sampleRows.map((example) => (
            <button
              key={example.title}
              type="button"
              onClick={() => setQuestion(example.query || example.desc || example.title)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
            >
              {example.title}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4">
          <label className="text-sm text-slate-600">
            {t("Check the law as it stood on (optional)", "අදාළ දිනයේ නීතිය පරීක්ෂා කරන්න (විකල්ප)")}
            <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="mt-1 block rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900" />
          </label>
          <button disabled={busy || question.trim().length < 3} className={primary}>
            {busy ? t("Searching sources…", "මූලාශ්‍ර සොයමින්…") : (content.submitButton || t("Find relevant law", "අදාළ නීතිය සොයන්න"))}
          </button>
        </div>
        <div className="border-t border-slate-200 px-5 py-3">
          <label className={`flex items-start gap-2.5 text-sm ${aiAvailable ? "cursor-pointer text-slate-700" : "cursor-not-allowed text-slate-400"}`}>
            <input type="checkbox" checked={!!aiEnabled} onChange={e => setAiEnabled(e.target.checked)} disabled={!aiAvailable || busy} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-800 focus:ring-blue-700 disabled:cursor-not-allowed"/>
            <span><strong className="font-semibold">{t("Use AI to explain the sources (optional)", "මූලාශ්‍ර පැහැදිලි කිරීමට AI භාවිත කරන්න (විකල්ප)")}</strong><span className="mt-0.5 block text-xs font-normal">{aiAvailable ? t("Off by default. Matching verified legal sources are shown either way.", "පෙරනිමියෙන් අක්‍රියයි. දෙවිධියෙන්ම ගැළපෙන සත්‍යාපිත නීති මූලාශ්‍ර පෙන්වයි.") : t("AI explanations are currently disabled by the administrator.", "පරිපාලක විසින් AI පැහැදිලි කිරීම් දැනට අක්‍රිය කර ඇත.")}</span></span>
          </label>
        </div>
      </form>
      <p className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
        {content.privacyNotice || t("Leave out names, ID numbers and other private details.", "නම්, හැඳුනුම්පත් අංක සහ පෞද්ගලික තොරතුරු ඇතුළත් නොකරන්න.")}
      </p>
    </section>
  );
}
