import { panel, primary } from "../../shared/classes.js";

export default function FollowUpForm({ followups, answers, setAnswers, onSubmit, busy }) {
  if (!followups.length) return null;
  return <form className={`${panel} mt-6`} onSubmit={onSubmit}><h2 className="text-xl font-semibold">A little more context</h2><p className="my-2 text-slate-600">These details may change which law applies.</p>
    {followups.map(item => <fieldset className="my-5" key={item.question_id}><legend className="mb-2 font-medium">{item.question}</legend><div className="flex flex-wrap gap-2">{item.options.map(option => <label key={option} className="cursor-pointer rounded-lg border px-3 py-2 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50"><input className="sr-only" type="radio" name={item.question_id} value={option} checked={answers[item.question_id] === option} onChange={() => setAnswers({ ...answers, [item.question_id]: option })}/>{option}</label>)}</div></fieldset>)}
    <button className={primary} disabled={busy}>Continue legal search →</button>
  </form>;
}
