import { panel, button } from "../../shared/classes.js";
import EvidenceList from "./EvidenceList.jsx";

export default function ResultBrief({ result, sources, onAskAnother }) {
  if (!result) return null;
  return <section className={`${panel} mt-6`}><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Legal information brief · {result.confidence_state || "review"}</p><h2 className="mt-2 text-2xl font-bold">What the available law may mean</h2><p className="mt-4 whitespace-pre-line leading-7">{result.summary}</p>
    {result.legal_references?.length > 0 && <div className="mt-6"><h3 className="font-semibold">Potentially relevant law</h3>{result.legal_references.map((item, index) => <article key={index} className="mt-3 rounded-xl bg-slate-50 p-4"><h4 className="font-semibold">{item.law} · Section {item.section}{item.edition_year ? ` · ${item.edition_year}` : ""}</h4><p className="mt-2 leading-6">{item.explanation}</p>{item.official_source_url && <a className="mt-2 inline-block text-blue-700 underline" href={item.official_source_url} target="_blank" rel="noreferrer">View source</a>}</article>)}</div>}
    {result.recommended_actions?.length > 0 && <div className="mt-6"><h3 className="font-semibold">Practical next steps</h3><ul className="mt-2 list-disc space-y-1 pl-5">{result.recommended_actions.map((action, index) => <li key={index}>{action}</li>)}</ul></div>}
    {result.uncertainties?.length > 0 && <div className="mt-5 rounded-xl bg-amber-50 p-4"><h3 className="font-semibold">Important context</h3><ul className="mt-2 list-disc pl-5">{result.uncertainties.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
    <EvidenceList sources={sources}/><p className="mt-6 border-t pt-4 text-sm text-slate-500">{result.disclaimer}</p><button className={`${button} mt-3 border border-slate-300`} onClick={onAskAnother}>Ask another question</button>
  </section>;
}
