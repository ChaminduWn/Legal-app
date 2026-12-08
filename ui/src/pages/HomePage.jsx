import SiteLayout from "../components/layout/SiteLayout.jsx";
import QuestionForm from "../components/search/QuestionForm.jsx";
import FollowUpForm from "../components/search/FollowUpForm.jsx";
import ResultBrief from "../components/search/ResultBrief.jsx";
import useLegalSearch from "../hooks/useLegalSearch.js";

export default function HomePage() {
  const search = useLegalSearch();
  return <SiteLayout><main className="mx-auto max-w-4xl px-5 py-12">
    <div className="mb-8 max-w-2xl"><p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-700">A clearer place to start</p><h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">Understand your situation.<br/><span className="text-blue-700">Know your next step.</span></h1><p className="mt-5 text-lg leading-8 text-slate-600">Describe what happened in your own words. Neethi searches available Sri Lankan legal sources and explains potentially relevant information.</p></div>
    <QuestionForm question={search.question} setQuestion={search.setQuestion} asOf={search.asOf} setAsOf={search.setAsOf} busy={search.busy} onSubmit={search.submit}/>
    {search.error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-800">{search.error}</p>}
    <FollowUpForm followups={search.followups} answers={search.answers} setAnswers={search.setAnswers} onSubmit={search.continueWith} busy={search.busy}/>
    <ResultBrief result={search.result} sources={search.sources} onAskAnother={search.reset}/>
  </main></SiteLayout>;
}
