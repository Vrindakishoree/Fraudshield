interface ScoreBarProps {
  label: string;
  score: number;
  icon: React.ElementType;
}

export function ScoreBar({ label, score, icon: Icon }: ScoreBarProps) {
  const pct = Math.round(score * 100);
  const color = score >= 0.75 ? 'bg-destructive' : score >= 0.4 ? 'bg-warning' : 'bg-success';
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Icon className="h-3.5 w-3.5" />{label}
        </span>
        <span className="font-mono font-bold">{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-muted">
        <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
