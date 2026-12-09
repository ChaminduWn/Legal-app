import { primary } from "../../shared/classes.js";

const EXAMPLES = [
  "My phone was snatched from my bag on a bus",
  "My landlord wants me out within a week",
  "My employer has not paid my salary for two months",
];

export default function QuestionForm({ question, setQuestion, asOf, setAsOf, busy, onSubmit }) {
  return (
    <section className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
      <form onSubmit={onSubmit}>
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
          <label htmlFor="question" className="text-sm font-semibold text-slate-900">Describe what happened</label>
          <span className="text-xs text-slate-500" aria-hidden="true">{question.length} / 4000</span>
        </div>
        <textarea
          id="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows="6"
          maxLength="4000"
          placeholder="Write it the way you would tell a friend. Include what happened, when, and where."
          className="block w-full resize-y border-0 bg-white p-5 font-serif text-[17px] leading-8 text-slate-900 placeholder:font-sans placeholder:text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-200"
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-3">
          <span className="text-xs text-slate-500">Try:</span>
          {EXAMPLES.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => setQuestion(text)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
            >
              {text}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4">
          <label className="text-sm text-slate-600">
            Check the law as it stood on (optional)
            <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="mt-1 block rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900" />
          </label>
          <button disabled={busy || question.trim().length < 3} className={primary}>
            {busy ? "Searching sources…" : "Find relevant law"}
          </button>
        </div>
      </form>
      <p className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
        Leave out names, ID numbers and other private details.
      </p>
    </section>
  );
}
