import { useId, useState } from 'react';

export interface ChartPoint {
  label: string;
  value: number | null;
}

interface LineChartProps {
  data: ChartPoint[];
  unit?: string;
  height?: number;
  color?: string;
  emptyMessage?: string;
}

export function LineChart({
  data,
  unit = '',
  height = 190,
  color = '#FF7900',
  emptyMessage = 'Sem medições registradas ainda.',
}: LineChartProps) {
  const gradId = useId();
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const validPoints = data
    .map((point, index) => ({ ...point, index }))
    .filter((point): point is { label: string; value: number; index: number } => point.value !== null && Number.isFinite(point.value));

  if (validPoints.length === 0) {
    return (
      <div
        className="w-full flex items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-muted)]"
        style={{ height }}
      >
        {emptyMessage}
      </div>
    );
  }

  const width = 640;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const rawMin = Math.min(...validPoints.map((p) => p.value));
  const rawMax = Math.max(...validPoints.map((p) => p.value));
  const minVal = Math.max(0, Math.floor(rawMin * 0.85));
  const maxVal = rawMax === rawMin ? rawMax + 10 : Math.ceil(rawMax * 1.15);
  const range = Math.max(1, maxVal - minVal);

  const getX = (idx: number) => {
    if (data.length <= 1) return padLeft + plotWidth / 2;
    return padLeft + (idx / (data.length - 1)) * plotWidth;
  };

  const getY = (val: number) => {
    return padTop + plotHeight - ((val - minVal) / range) * plotHeight;
  };

  const pathD = validPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(pt.index).toFixed(1)} ${getY(pt.value).toFixed(1)}`)
    .join(' ');

  const areaD = `${pathD} L ${getX(validPoints[validPoints.length - 1].index).toFixed(1)} ${(padTop + plotHeight).toFixed(1)} L ${getX(validPoints[0].index).toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`;

  const gridLevels = [0, 0.25, 0.5, 0.75, 1];
  const hovered = hoverIndex !== null ? data[hoverIndex] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoverIndex(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridLevels.map((lvl) => {
          const y = padTop + plotHeight - lvl * plotHeight;
          const val = Math.round(minVal + lvl * range);
          return (
            <g key={lvl}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className="text-black/8 dark:text-white/8"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[var(--text-muted)] text-[10px] font-mono-tabular"
              >
                {val}
              </text>
            </g>
          );
        })}

        {validPoints.length > 1 && (
          <path d={areaD} fill={`url(#${gradId})`} />
        )}

        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {validPoints.map((pt) => {
          const cx = getX(pt.index);
          const cy = getY(pt.value);
          const isHovered = hoverIndex === pt.index;
          return (
            <g
              key={pt.index}
              onMouseEnter={() => setHoverIndex(pt.index)}
              className="cursor-pointer"
            >
              <circle cx={cx} cy={cy} r={12} fill="transparent" />
              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 5.5 : 3.5}
                fill={isHovered ? '#FFFFFF' : color}
                stroke={color}
                strokeWidth={2}
              />
            </g>
          );
        })}

        {data.map((pt, idx) => {
          const showLabel =
            data.length <= 8 || idx === 0 || idx === data.length - 1 || idx % Math.ceil(data.length / 6) === 0;
          if (!showLabel) return null;
          return (
            <text
              key={`${pt.label}-${idx}`}
              x={getX(idx)}
              y={height - 8}
              textAnchor="middle"
              className="fill-[var(--text-muted)] text-[10px] font-mono-tabular"
            >
              {pt.label}
            </text>
          );
        })}
      </svg>

      {hovered && hovered.value !== null && (
        <div className="mt-1 flex items-center justify-end gap-2 text-xs font-mono-tabular text-[var(--text-secondary)]">
          <span>{hovered.label}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#FF9A24] font-semibold">
            {hovered.value}
            {unit}
          </span>
        </div>
      )}
    </div>
  );
}
