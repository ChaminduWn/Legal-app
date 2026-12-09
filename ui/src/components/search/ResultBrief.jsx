import { button } from "../../shared/classes.js";
import EvidenceList from "./EvidenceList.jsx";

export default function ResultBrief({ result, sources, onAskAnother }) {
  if (!result) return null;
  const refs = result.legal_references || [];
  const steps = result.recommended_actions || [];
  const caveats = result.uncertainties || [];

  return (
    <section className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" aria-label="Legal information brief">
      <article className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-slate-950">What the available law may mean</h2>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          Confidence in sources found: <strong className="font-semibold text-slate-700">{result.confidence_state || "needs review"}</strong>
        </p>
        <p className="mt-6 max-w-[68ch] whitespace-pre-line font-serif text-[17px] leading-8 text-slate-800">{result.summary}</p>

        {refs.length > 0 && (
          <div className="mt-9">
            <h3 className="text-sm font-semibold text-slate-900">Potentially relevant law</h3>
            <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
              {refs.map((item, index) => (
                <div key={index} className="grid gap-4 p-4 sm:grid-cols-[110px_minmax(0,1fr)]">
                  <div className="sm:border-r sm:border-slate-200 sm:pr-4 sm:text-right">
                    <span className="block font-serif text-2xl font-bold leading-none text-blue-800">§ {item.section}</span>
                    {item.edition_year && <span className="mt-1.5 block text-xs text-slate-500">{item.edition_year} edition</span>}
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">{item.law}</h4>
                    <p className="mt-1.5 leading-7 text-slate-700">{item.explanation}</p>
                    {item.official_source_url && (
                      <a className="mt-2 inline-block text-sm font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900" href={item.official_source_url} target="_blank" rel="noreferrer">
                        Read the official source
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <EvidenceList sources={sources} />
        <p className="mt-8 border-t border-slate-200 pt-4 text-sm text-slate-500">{result.disclaimer}</p>
      </article>

      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        {steps.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="font-serif text-xl font-semibold text-slate-950">Practical next steps</h3>
            <ol className="mt-4 space-y-3">
              {steps.map((action, index) => (
                <li key={index} className="flex gap-3 text-sm leading-6 text-slate-700">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-700 text-xs font-semibold text-white">{index + 1}</span>
                  <span>{action}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        {caveats.length > 0 && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-5">
            <h3 className="font-semibold text-amber-950">Keep in mind</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-amber-950/90">
              {caveats.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </div>
        )}
        <button className={`${button} w-full`} onClick={onAskAnother}>Ask another question</button>
      </aside>
    </section>
  );
}
