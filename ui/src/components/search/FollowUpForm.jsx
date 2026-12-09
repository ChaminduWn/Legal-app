import { panel, primary } from "../../shared/classes.js";

export default function FollowUpForm({ followups, answers, setAnswers, onSubmit, busy }) {
  if (!followups.length) return null;
  const unanswered = followups.some((f) => !answers[f.question_id]);
  return (
    <form className={`${panel} mt-6 border-l-4 border-l-amber-400`} onSubmit={onSubmit}>
      <h2 className="font-serif text-2xl font-semibold text-slate-950">A little more context</h2>
      <p className="mt-1 text-slate-600">These details can change which law applies.</p>
      {followups.map((item) => (
        <fieldset className="mt-6" key={item.question_id}>
          <legend className="mb-3 font-medium text-slate-900">{item.question}</legend>
          <div className="flex flex-wrap gap-2">
            {item.options.map((option) => (
              <label
                key={option}
                className="cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2 text-sm transition-colors hover:border-slate-400 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-700 has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-500"
              >
                <input
                  className="sr-only"
                  type="radio"
                  name={item.question_id}
                  value={option}
                  checked={answers[item.question_id] === option}
                  onChange={() => setAnswers({ ...answers, [item.question_id]: option })}
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="mt-7 flex items-center gap-4">
        <button className={primary} disabled={busy}>{busy ? "Searching sources…" : "Continue search"}</button>
        {unanswered && <span className="text-sm text-slate-500">Unanswered questions are searched without that detail.</span>}
      </div>
    </form>
  );
}
