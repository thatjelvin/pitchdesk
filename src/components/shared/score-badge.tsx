import { cn } from '@/lib/utils';
import { getScoreColor, getScoreBgColor } from '@/lib/utils';

interface ScoreBadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function ScoreBadge({ score, size = 'md', showLabel = false, className }: ScoreBadgeProps) {
  const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
  };

  const label = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : 'Needs Work';

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div
        className={cn(
          'flex items-center justify-center rounded-full font-bold',
          sizeClasses[size],
          getScoreBgColor(score)
        )}
      >
        {score}
      </div>
      {showLabel && (
        <span className={cn('text-sm font-medium', getScoreColor(score))}>
          {label}
        </span>
      )}
    </div>
  );
}

interface ScoreBreakdownProps {
  breakdown: {
    signalUsage: number;
    relevance: number;
    toneMatch: number;
    specificity: number;
  };
}

export function ScoreBreakdown({ breakdown }: ScoreBreakdownProps) {
  const items = [
    { label: 'Signal Usage', value: breakdown.signalUsage, max: 30 },
    { label: 'Relevance', value: breakdown.relevance, max: 30 },
    { label: 'Tone Match', value: breakdown.toneMatch, max: 20 },
    { label: 'Specificity', value: breakdown.specificity, max: 20 },
  ];

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-3">
          <span className="w-28 text-xs text-gray-600">{item.label}</span>
          <div className="h-2 flex-1 rounded-full bg-gray-100">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                item.value / item.max >= 0.8
                  ? 'bg-green-500'
                  : item.value / item.max >= 0.6
                  ? 'bg-yellow-500'
                  : 'bg-red-500'
              )}
              style={{ width: `${(item.value / item.max) * 100}%` }}
            />
          </div>
          <span className="w-12 text-right text-xs font-medium text-gray-700">
            {item.value}/{item.max}
          </span>
        </div>
      ))}
    </div>
  );
}
