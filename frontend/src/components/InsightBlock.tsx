interface InsightBlockProps {
  eyebrow: string;
  headline: string;
  narrative: string;
  recommendations: string[];
}

export function InsightBlock({ eyebrow, headline, narrative, recommendations }: InsightBlockProps) {
  return (
    <section className="border-l border-stone-200 pl-5">
      <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">{eyebrow}</p>
      <h3 className="mt-3 text-lg font-semibold leading-tight text-stone-950">{headline}</h3>
      <p className="mt-3 text-sm leading-7 text-stone-600">{narrative}</p>
      <div className="mt-5 space-y-3 pt-1">
        {recommendations.map((recommendation) => (
          <div key={recommendation} className="flex gap-3 text-sm leading-6 text-stone-600">
            <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--brand)]" />
            <p>{recommendation}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
