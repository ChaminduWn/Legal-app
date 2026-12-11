import { useEffect, useState } from "react";
import SiteLayout from "../components/layout/SiteLayout.jsx";
import { getJson } from "../api/client.js";
import QuestionForm from "../components/search/QuestionForm.jsx";
import FollowUpForm from "../components/search/FollowUpForm.jsx";
import ResultBrief from "../components/search/ResultBrief.jsx";
import useLegalSearch from "../hooks/useLegalSearch.js";
import useLanguage from "../hooks/useLanguage.jsx";

const STEPS = [
  ["Describe it", "Tell us what happened in plain words. No legal terms needed."],
  ["We check the sources", "Neethi searches reviewed Sri Lankan Acts, regulations and judgments."],
  ["Read a cited brief", "You get a summary, the sections involved, and practical next steps."],
];

export default function HomePage() {
  const { language, t } = useLanguage();
  const search = useLegalSearch(language);
  const [content, setContent] = useState(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  useEffect(() => {
    getJson("/api/site-content").then(setContent).catch(() => {});
    getJson("/api/ai-answers/status").then(status => { setAiAvailable(status.enabled); if (!status.enabled) search.setAiEnabled(false); }).catch(() => { setAiAvailable(false); search.setAiEnabled(false); });
  }, []);
  async function submitQuestion(event) {
    event.preventDefault();
    if (!search.aiEnabled) return search.submit(event, false);
    try {
      const status = await getJson("/api/ai-answers/status");
      setAiAvailable(status.enabled);
      if (!status.enabled) {
        search.setAiEnabled(false);
        return search.submit(event, false);
      }
    } catch {
      setAiAvailable(false);
      search.setAiEnabled(false);
      return search.submit(event, false);
    }
    return search.submit(event, true);
  }
  const pageContent = content?.[language] || {};
  const headlineParts = (pageContent.headline || "Understand your situation under Sri Lankan law.").split(/<br\s*\/?\s*>/i).map(part => part.replace(/<[^>]*>/g, "").trim());
  const started = search.result || search.followups.length > 0;

  return (
    <SiteLayout>
      <main>
        <section className="hero-mark border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:py-20">
            <div className="lg:pt-6">
              <h1 className="font-serif text-4xl font-bold leading-[1.1] tracking-tight text-slate-950 sm:text-5xl">
                {headlineParts.map((part, index) => <span key={index} className={index ? "block text-blue-700" : "block"}>{part}</span>)}
              </h1>
              <p className="mt-5 max-w-[46ch] text-lg leading-8 text-slate-600">
                {pageContent.intro || t("Describe what happened in your own words. Neethi searches published legal sources and explains what may apply, with the section and page to check.", "සිදු වූ දේ ඔබේම වචනවලින් විස්තර කරන්න. නීති ප්‍රකාශිත ශ්‍රී ලාංකික නීති මූලාශ්‍ර සොයා අදාළ විය හැකි දේ පැහැදිලි කරයි.")}
              </p>
              <ul className="mt-7 space-y-2 text-sm text-slate-700">
                {["Every answer cites a section you can read", "Law can be checked as it stood on a past date", "Information only, never a substitute for a lawyer"].map((line, index) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <svg className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>
                    {t(line, ["සෑම පිළිතුරකම ඔබට කියවිය හැකි වගන්තියක් දක්වයි", "පසුගිය දිනයක පැවති නීතිය පරීක්ෂා කළ හැකිය", "මෙය තොරතුරු පමණි; නීතිඥයෙකුට ආදේශකයක් නොවේ"][index])}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <QuestionForm question={search.question} setQuestion={search.setQuestion} asOf={search.asOf} setAsOf={search.setAsOf} aiEnabled={search.aiEnabled} setAiEnabled={search.setAiEnabled} aiAvailable={aiAvailable} busy={search.busy} onSubmit={submitQuestion} content={pageContent} examples={pageContent.examples} />
              {search.error && <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">{search.error}</p>}
              <FollowUpForm followups={search.followups} answers={search.answers} setAnswers={search.setAnswers} onSubmit={search.continueWith} busy={search.busy} />
            </div>
          </div>
        </section>

        {search.result && (
          <div className="mx-auto max-w-6xl px-5 pb-16">
            <ResultBrief result={search.result} sources={search.sources} onAskAnother={search.reset} />
          </div>
        )}

        {!started && (
          <section className="mx-auto max-w-6xl px-5 py-14" aria-labelledby="how">
            <h2 id="how" className="font-serif text-2xl font-semibold text-slate-950">{t("How it works", "මෙය ක්‍රියා කරන ආකාරය")}</h2>
            <ol className="mt-6 grid gap-6 md:grid-cols-3">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="border-t-2 border-blue-700 pt-4">
                  <p className="text-sm text-slate-500">{t("Step", "පියවර")} {i + 1}</p>
                  <h3 className="mt-1 font-semibold text-slate-900">{t(title, ["විස්තර කරන්න", "අපි මූලාශ්‍ර පරීක්ෂා කරමු", "මූලාශ්‍ර සහිත සාරාංශය කියවන්න"][i])}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{t(text, ["සිදු වූ දේ සරල වචනවලින් කියන්න. නීතිමය වචන අවශ්‍ය නැත.", "සමාලෝචනය කළ ශ්‍රී ලංකා පනත්, රෙගුලාසි සහ තීන්දු නීති සොයයි.", "සාරාංශය, අදාළ වගන්ති සහ ප්‍රායෝගික ඊළඟ පියවර ඔබට ලැබේ."][i])}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
    </SiteLayout>
  );
}
