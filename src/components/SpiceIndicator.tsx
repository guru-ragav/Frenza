import { Flame } from 'lucide-react';

interface SpiceIndicatorProps {
  level?: number;
}

const SPICE_LABELS: Record<number, { label: string; colorClass: string }> = {
  1: { label: 'Mild', colorClass: 'text-[#d4a24c]' },
  2: { label: 'Medium', colorClass: 'text-[#d97724]' },
  3: { label: 'Spicy', colorClass: 'text-[#c94132]' },
};

export function SpiceIndicator({ level = 0 }: SpiceIndicatorProps) {
  const clamped = Math.max(0, Math.min(3, Math.round(level)));
  if (clamped === 0) return null;

  const meta = SPICE_LABELS[clamped] || SPICE_LABELS[2];

  return (
    <div
      className="inline-flex items-center gap-1.5 text-xs text-[#a89f91]"
      aria-label={`Spice level: ${meta.label}`}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <Flame
            key={step}
            className={`h-3.5 w-3.5 ${
              step <= clamped
                ? `${meta.colorClass} fill-current`
                : 'text-[#a89f91]/25'
            }`}
          />
        ))}
      </span>
      <span className="font-medium text-[#f5f0e8]/80">{meta.label}</span>
    </div>
  );
}
