import { Badge } from '@/components/ui/badge';
import { RiskLevel } from '@/lib/types';
import { ShieldCheck, AlertTriangle, ShieldAlert } from 'lucide-react';

const config: Record<RiskLevel, { label: string; className: string; icon: React.ElementType }> = {
  safe: { label: 'Safe', className: 'risk-badge-low', icon: ShieldCheck },
  needs_review: { label: 'Needs Review', className: 'risk-badge-medium', icon: AlertTriangle },
  suspected_fraud: { label: 'Suspected Fraud', className: 'risk-badge-high', icon: ShieldAlert },
};

export function RiskBadge({ level, showIcon = false }: { level: RiskLevel; showIcon?: boolean }) {
  const c = config[level];
  const Icon = c.icon;
  return (
    <Badge className={c.className}>
      {showIcon && <Icon className="h-3 w-3 mr-1" />}
      {c.label}
    </Badge>
  );
}

export function scoreColor(score: number) {
  if (score >= 0.75) return 'text-destructive font-bold';
  if (score >= 0.4) return 'text-warning font-semibold';
  return 'text-success';
}
