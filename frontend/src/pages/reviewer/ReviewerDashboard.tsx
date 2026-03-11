import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Invoice } from '@/lib/types';
import { fetchReviewerCases } from '@/lib/api';
import { RiskBadge, scoreColor } from '@/components/reviewer/RiskBadge';
import { ReviewerFilters, FilterState, defaultFilters, applyFilters, exportToCSV } from '@/components/reviewer/ReviewerFilters';
import { FileText, AlertTriangle, ShieldCheck, Clock, XCircle, TrendingUp } from 'lucide-react';

const ReviewerDashboard = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [tab, setTab] = useState('all');
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const navigate = useNavigate();

  useEffect(() => {
    fetchReviewerCases().then(setInvoices);
  }, []);

  const vendors = useMemo(() => [...new Set(invoices.map(i => i.vendor_name))], [invoices]);
  const filtered = useMemo(() => applyFilters(invoices, filters, tab), [invoices, filters, tab]);

  const total = invoices.length;
  const underReview = invoices.filter(i => i.final_status === 'under_review').length;
  const highRisk = invoices.filter(i => i.risk_level === 'suspected_fraud').length;
  const approved = invoices.filter(i => i.final_status === 'approved').length;
  const rejected = invoices.filter(i => i.final_status === 'rejected').length;
  const totalAmount = invoices.reduce((sum, i) => sum + i.invoice_amount, 0);

  const kpis = [
    { label: 'Total Invoices', value: total, icon: FileText, color: 'text-accent', sub: `$${(totalAmount / 1000).toFixed(0)}K total` },
    { label: 'Under Review', value: underReview, icon: Clock, color: 'text-warning', sub: 'Pending action' },
    { label: 'High Risk', value: highRisk, icon: AlertTriangle, color: 'text-destructive', sub: 'Requires attention' },
    { label: 'Approved', value: approved, icon: ShieldCheck, color: 'text-success', sub: 'Cleared' },
    { label: 'Rejected', value: rejected, icon: XCircle, color: 'text-destructive', sub: 'Blocked' },
  ];

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Fraud Review Console</h1>
            <p className="text-sm text-muted-foreground">Monitor, investigate, and action invoice submissions</p>
          </div>
          <Badge variant="outline" className="gap-1.5 text-xs">
            <TrendingUp className="h-3 w-3" />
            {filtered.length} of {total} shown
          </Badge>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-5">
          {kpis.map(kpi => (
            <Card key={kpi.label} className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">{kpi.label}</CardTitle>
                <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
              </CardHeader>
              <CardContent className="pb-4">
                <div className="text-2xl font-bold">{kpi.value}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">{kpi.sub}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-5">
            <ReviewerFilters
              filters={filters}
              onChange={setFilters}
              vendors={vendors}
              onExport={() => exportToCSV(filtered)}
            />
          </CardContent>
        </Card>

        {/* Queue Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Invoice Queue</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="all">All ({invoices.length})</TabsTrigger>
                <TabsTrigger value="safe">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-success" /> Safe
                  </span>
                </TabsTrigger>
                <TabsTrigger value="needs_review">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-warning" /> Needs Review
                  </span>
                </TabsTrigger>
                <TabsTrigger value="suspected_fraud">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-destructive" /> Suspected Fraud
                  </span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value={tab} className="mt-4">
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead className="font-semibold">Invoice #</TableHead>
                        <TableHead className="font-semibold">Vendor</TableHead>
                        <TableHead className="font-semibold">Amount</TableHead>
                        <TableHead className="font-semibold">Date</TableHead>
                        <TableHead className="font-semibold">Company</TableHead>
                        <TableHead className="font-semibold">Risk Level</TableHead>
                        <TableHead className="text-right font-semibold">ML Score</TableHead>
                        <TableHead className="text-right font-semibold">Rules Score</TableHead>
                        <TableHead className="font-semibold">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                            No invoices match your filters.
                          </TableCell>
                        </TableRow>
                      ) : (
                        filtered.map(inv => (
                          <TableRow
                            key={inv.id}
                            className="cursor-pointer hover:bg-muted/50 transition-colors"
                            onClick={() => navigate(`/reviewer/case/${inv.id}`)}
                          >
                            <TableCell className="font-mono text-sm font-medium">{inv.invoice_number}</TableCell>
                            <TableCell className="text-sm">{inv.vendor_name}</TableCell>
                            <TableCell className="font-mono text-sm">${inv.invoice_amount.toLocaleString()}</TableCell>
                            <TableCell className="text-muted-foreground text-sm">{inv.invoice_date}</TableCell>
                            <TableCell className="text-sm">{inv.company_name}</TableCell>
                            <TableCell><RiskBadge level={inv.risk_level} showIcon /></TableCell>
                            <TableCell className={`text-right font-mono text-sm ${scoreColor(inv.ml_score)}`}>
                              {inv.ml_score.toFixed(2)}
                            </TableCell>
                            <TableCell className={`text-right font-mono text-sm ${scoreColor(inv.rules_score)}`}>
                              {inv.rules_score.toFixed(2)}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="capitalize text-xs">
                                {inv.final_status.replace('_', ' ')}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default ReviewerDashboard;
