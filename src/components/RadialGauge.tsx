import { useId } from 'react';

interface RadialGaugeProps {
  label: string;
  value: number | null;
  unit?: string;
  subtitle?: string;
  size?: number;
  unavailableText?: string;
}

export function RadialGauge({
  label,
  value,
  unit = '%',
  subtitle,
  size = 196,
  unavailableText = 'INDISPONÍVEL',
}: RadialGaugeProps) {
  const gradId = useId();
  const isAvailable = value !== null && Number.isFinite(value);
  const clamped = isAvailable ? Math.max(0, Math.min(100, value)) : 0;

  const strokeWidth = 11;
  const center = size / 2;
  const radius = center - strokeWidth - 14;
  // 240-degree sweeping arc (inspired by hardware monitor reference)
  const startAngle = 150;
  const sweepAngle = 240;
  const circumference = 2 * Math.PI * radius;
  const arcLength = (sweepAngle / 360) * circumference;
  const progressLength = (clamped / 100) * arcLength;

  const describeRotation = startAngle;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
          role="img"
          aria-label={`${label}: ${isAvailable ? `${clamped}${unit}` : unavailableText}`}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF9A24" />
              <stop offset="100%" stopColor="#FF5500" />
            </linearGradient>
          </defs>

          {/* Subtle outer metallic bezel ring */}
          <circle
            cx={center}
            cy={center}
            r={radius + 11}
            fill="none"
            stroke="currentColor"
            className="text-white/6 dark:text-white/8"
            strokeWidth="1.5"
          />

          {/* Track arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-black/10 dark:text-white/10"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            transform={`rotate(${describeRotation} ${center} ${center})`}
          />

          {/* Active arc */}
          {isAvailable && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${progressLength} ${circumference}`}
              transform={`rotate(${describeRotation} ${center} ${center})`}
              style={{
                transition: 'stroke-dasharray 320ms cubic-bezier(0.16, 1, 0.3, 1)',
                filter: 'drop-shadow(0 0 8px rgba(255, 121, 0, 0.45))',
              }}
            />
          )}

          {/* Inner hairline dial ring */}
          <circle
            cx={center}
            cy={center}
            r={radius - 13}
            fill="none"
            stroke="#FF7900"
            strokeOpacity={isAvailable ? '0.28' : '0.1'}
            strokeWidth="1"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5">
          {isAvailable ? (
            <div className="font-mono-tabular text-3xl font-semibold tracking-tight text-[var(--text-primary)] leading-none">
              {Math.round(clamped)}
              <span className="text-lg text-[#FF9A24] ml-0.5">{unit}</span>
            </div>
          ) : (
            <div className="font-mono-tabular text-xs font-semibold tracking-wider text-[var(--text-muted)]">
              {unavailableText}
            </div>
          )}
          <div className="text-xs font-medium text-[#FF9A24] mt-2">{label}</div>
          {subtitle && (
            <div className="font-mono-tabular text-[11px] text-[var(--text-muted)] mt-0.5 truncate max-w-full">
              {subtitle}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
