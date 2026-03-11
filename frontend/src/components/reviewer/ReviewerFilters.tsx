import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Download, X } from 'lucide-react';
import { Invoice, RiskLevel } from '@/lib/types';

export interface FilterState {
  search: string;
  dateFrom: string;
  dateTo: string;
  amountMin: string;
  amountMax: string;
  vendor: string;
  risk: string;
}

export const defaultFilters: FilterState = {
  search: '',
  dateFrom: '',
  dateTo: '',
  amountMin: '',
  amountMax: '',
  vendor: '',
  risk: 'all',
};

interface ReviewerFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  vendors: string[];
  onExport: () => void;
}

export function ReviewerFilters({ filters, onChange, vendors, onExport }: ReviewerFiltersProps) {
  const update = (key: keyof FilterState, value: string) =>
    onChange({ ...filters, [key]: value });

  const hasActiveFilters = Object.entries(filters).some(
    ([key, val]) => key !== 'risk' ? val !== '' : val !== 'all'
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search invoices, vendors, companies..."
            value={filters.search}
            onChange={e => update('search', e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={filters.risk} onValueChange={v => update('risk', v)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Risk Level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Risk Levels</SelectItem>
            <SelectItem value="safe">Safe</SelectItem>
            <SelectItem value="needs_review">Needs Review</SelectItem>
            <SelectItem value="suspected_fraud">Suspected Fraud</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filters.vendor || 'all'} onValueChange={v => update('vendor', v === 'all' ? '' : v)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Vendor" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Vendors</SelectItem>
            {vendors.map(v => (
              <SelectItem key={v} value={v}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="outline" size="sm" onClick={onExport} className="gap-1.5">
          <Download className="h-3.5 w-3.5" /> Export CSV
        </Button>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={() => onChange(defaultFilters)} className="gap-1.5 text-muted-foreground">
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Date:</span>
          <Input type="date" value={filters.dateFrom} onChange={e => update('dateFrom', e.target.value)} className="h-8 w-[140px] text-xs" />
          <span>to</span>
          <Input type="date" value={filters.dateTo} onChange={e => update('dateTo', e.target.value)} className="h-8 w-[140px] text-xs" />
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Amount:</span>
          <Input type="number" placeholder="Min" value={filters.amountMin} onChange={e => update('amountMin', e.target.value)} className="h-8 w-[100px] text-xs" />
          <span>–</span>
          <Input type="number" placeholder="Max" value={filters.amountMax} onChange={e => update('amountMax', e.target.value)} className="h-8 w-[100px] text-xs" />
        </div>
      </div>
    </div>
  );
}

export function applyFilters(invoices: Invoice[], filters: FilterState, tab: string): Invoice[] {
  let result = invoices;

  // Tab filter
  if (tab !== 'all') {
    result = result.filter(i => i.risk_level === tab);
  }

  // Risk dropdown (when tab is 'all')
  if (tab === 'all' && filters.risk !== 'all') {
    result = result.filter(i => i.risk_level === filters.risk as RiskLevel);
  }

  // Search
  if (filters.search) {
    const s = filters.search.toLowerCase();
    result = result.filter(i =>
      i.invoice_number.toLowerCase().includes(s) ||
      i.vendor_name.toLowerCase().includes(s) ||
      i.company_name.toLowerCase().includes(s)
    );
  }

  // Date
  if (filters.dateFrom) {
    result = result.filter(i => i.invoice_date >= filters.dateFrom);
  }
  if (filters.dateTo) {
    result = result.filter(i => i.invoice_date <= filters.dateTo);
  }

  // Amount
  if (filters.amountMin) {
    result = result.filter(i => i.invoice_amount >= parseFloat(filters.amountMin));
  }
  if (filters.amountMax) {
    result = result.filter(i => i.invoice_amount <= parseFloat(filters.amountMax));
  }

  // Vendor
  if (filters.vendor) {
    result = result.filter(i => i.vendor_name === filters.vendor);
  }

  return result;
}

export function exportToCSV(invoices: Invoice[]) {
  const headers = ['Invoice #', 'Vendor', 'Amount', 'Date', 'Company', 'Risk Level', 'ML Score', 'Rules Score', 'Status'];
  const rows = invoices.map(i => [
    i.invoice_number,
    i.vendor_name,
    i.invoice_amount.toString(),
    i.invoice_date,
    i.company_name,
    i.risk_level,
    i.ml_score.toFixed(2),
    i.rules_score.toFixed(2),
    i.final_status,
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fraud-review-queue-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
