import type { TrendPoint } from '@/types/domain';

interface ChartSectionProps {
  eyebrow: string;
  title: string;
  description: string;
  data: TrendPoint[];
  primarySuffix?: string;
  secondaryLabel?: string;
}

function buildPath(values: number[], width: number, height: number, padding: number): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(max - min, 1);

  return values
    .map((value, index) => {
      const x = padding + (index / Math.max(values.length - 1, 1)) * (width - padding * 2);
      const y = height - padding - ((value - min) / range) * (height - padding * 2);
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
}

export function ChartSection({
  eyebrow,
  title,
  description,
  data,
  primarySuffix = '',
  secondaryLabel,
}: ChartSectionProps) {
  const width = 760;
  const height = 280;
  const padding = 28;
  const primaryValues = data.map((point) => point.value);
  const primaryPath = buildPath(primaryValues, width, height, padding);
  const primaryArea = `${primaryPath} L ${width - padding} ${height - padding} L ${padding} ${height - padding} Z`;
  const secondaryValues = data.some((point) => typeof point.secondaryValue === 'number')
    ? data.map((point) => point.secondaryValue ?? 0)
    : null;
  const secondaryPath = secondaryValues ? buildPath(secondaryValues, width, height, padding) : null;

  return (
    <section className="border-b border-stone-200 pb-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone-400">{eyebrow}</p>
          <h3 className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-stone-950">{title}</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">{description}</p>
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-stone-500">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--brand)]" />
            Primary trend
          </span>
          {secondaryPath ? (
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-stone-400" />
              {secondaryLabel ?? 'Secondary trend'}
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-5 overflow-hidden bg-transparent">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-[260px] w-full">
          {[0.2, 0.4, 0.6, 0.8].map((ratio) => (
            <line
              key={ratio}
              x1={padding}
              y1={height - padding - (height - padding * 2) * ratio}
              x2={width - padding}
              y2={height - padding - (height - padding * 2) * ratio}
              stroke="rgba(24,24,27,0.08)"
              strokeDasharray="4 6"
            />
          ))}
          <path d={primaryArea} fill="rgba(75, 95, 134, 0.08)" />
          <path d={primaryPath} fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" />
          {secondaryPath ? (
            <path d={secondaryPath} fill="none" stroke="rgba(63,63,70,0.55)" strokeWidth="2.2" strokeLinecap="round" />
          ) : null}
          {data.map((point, index) => {
            const x = padding + (index / Math.max(data.length - 1, 1)) * (width - padding * 2);
            const min = Math.min(...primaryValues);
            const max = Math.max(...primaryValues);
            const range = Math.max(max - min, 1);
            const y = height - padding - ((point.value - min) / range) * (height - padding * 2);
            return <circle key={point.label} cx={x} cy={y} r="3.5" fill="var(--brand)" />;
          })}
        </svg>

        <div className="mt-1 grid grid-cols-2 gap-3 border-t border-stone-200 pt-3 text-[11px] text-stone-500 sm:grid-cols-4 lg:grid-cols-7">
          {data.map((point) => (
            <div key={point.label}>
              <p className="font-medium text-stone-800">
                {point.value}
                {primarySuffix}
              </p>
              <p className="mt-1">{point.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
