import { AuditEntry } from '@/lib/types';
import { CheckCircle2, AlertTriangle, ArrowRight, Clock, ShieldAlert, Send } from 'lucide-react';

const actionIcon = (action: string) => {
  const a = action.toLowerCase();
  if (a.includes('submit')) return <Send className="h-4 w-4 text-accent" />;
  if (a.includes('approved') || a.includes('auto-approved')) return <CheckCircle2 className="h-4 w-4 text-success" />;
  if (a.includes('flagged') || a.includes('critical')) return <ShieldAlert className="h-4 w-4 text-destructive" />;
  if (a.includes('escalat')) return <AlertTriangle className="h-4 w-4 text-warning" />;
  if (a.includes('assign')) return <ArrowRight className="h-4 w-4 text-accent" />;
  if (a.includes('review')) return <Clock className="h-4 w-4 text-muted-foreground" />;
  return <Clock className="h-4 w-4 text-muted-foreground" />;
};

export function AuditTimeline({ entries }: { entries: AuditEntry[] }) {
  return (
    <div className="relative">
      {/* Vertical line */}
      <div className="absolute left-[17px] top-2 bottom-2 w-px bg-border" />

      <div className="space-y-4">
        {entries.map((entry, idx) => (
          <div key={entry.id} className="relative flex gap-4 pl-1">
            {/* Icon node */}
            <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-card">
              {actionIcon(entry.action)}
            </div>

            {/* Content */}
            <div className="flex-1 pb-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{entry.action}</span>
                <span className="text-xs text-muted-foreground">by {entry.performed_by}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{entry.details}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {new Date(entry.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
