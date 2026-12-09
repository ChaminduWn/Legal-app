import useLanguage from "../../hooks/useLanguage.jsx";

export default function EvidenceList({ sources }) {
  const { t } = useLanguage();
  if (!sources.length) return null;
  return (
    <details className="mt-8 rounded-lg border border-slate-200 bg-slate-50">
      <summary className="cursor-pointer px-4 py-3 font-semibold text-slate-900">
        {t("Source passages used", "භාවිත කළ මූලාශ්‍ර ඡේද")} <span className="ml-1 font-normal text-slate-500">({sources.length})</span>
      </summary>
      <div className="divide-y divide-slate-200 border-t border-slate-200">
        {sources.map((source, index) => (
          <article className="p-4" key={source.source_id || index}>
            <p className="text-sm font-semibold text-slate-900">
              {source.law}
              <span className="font-normal text-slate-500">
                {" "}· {t("Section", "වගන්තිය")} {source.section} · {t("page", "පිටුව")} {source.page_start}
                {source.page_end !== source.page_start ? `–${source.page_end}` : ""}
              </span>
            </p>
            {source.heading && <p className="mt-1 text-sm text-slate-600">{source.heading}</p>}
            <p className="mt-3 whitespace-pre-line border-l-2 border-amber-300 pl-4 font-serif text-[15px] leading-7 text-slate-700">{source.text}</p>
          </article>
        ))}
      </div>
    </details>
  );
}
