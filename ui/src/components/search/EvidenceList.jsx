export default function EvidenceList({ sources }) {
  if (!sources.length) return null;
  return <details className="mt-5 rounded-xl bg-slate-50 p-4"><summary className="cursor-pointer font-semibold">Evidence used ({sources.length})</summary>{sources.map((source, index) => <article className="mt-3 border-t pt-3" key={source.source_id || index}><p className="font-medium">{source.law} · Section {source.section} · page {source.page_start}{source.page_end !== source.page_start ? `–${source.page_end}` : ""}</p>{source.heading && <p className="mt-1 text-sm text-slate-600">{source.heading}</p>}<p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{source.text}</p></article>)}</details>;
}
