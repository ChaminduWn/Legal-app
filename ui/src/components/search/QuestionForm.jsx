import { primary } from "../../shared/classes.js";

export default function QuestionForm({ question, setQuestion, asOf, setAsOf, busy, onSubmit }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><form onSubmit={onSubmit}>
    <label htmlFor="question" className="mb-2 block font-semibold text-slate-900">What happened?</label>
    <textarea id="question" value={question} onChange={event => setQuestion(event.target.value)} rows="5" maxLength="4000" placeholder="For example: My phone was taken from my bag while I was travelling on a bus…" className="w-full rounded-xl border border-slate-300 p-4 leading-7 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/>
    <div className="mt-4 flex flex-wrap items-end justify-between gap-4"><label className="text-sm text-slate-600">Check law as of (optional)<input type="date" value={asOf} onChange={event => setAsOf(event.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2"/></label>
      <button disabled={busy || question.trim().length < 3} className={primary}>{busy ? "Searching…" : "Find relevant information →"}</button></div>
    <p className="mt-3 text-sm text-slate-500">Please avoid names, identity numbers, and other private details.</p>
  </form></section>;
}
