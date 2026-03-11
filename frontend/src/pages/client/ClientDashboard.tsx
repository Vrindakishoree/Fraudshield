import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { FileText, Plus, Clock, CheckCircle2 } from 'lucide-react';
import { fetchClientInvoices } from '@/lib/api';

type ClientInvoice = Awaited<ReturnType<typeof fetchClientInvoices>>[number];

const statusBadge = (status: string) => {
  switch (status) {
    case 'submitted': return <Badge variant="outline" className="bg-accent/10 text-accent">Submitted</Badge>;
    case 'under_review': return <Badge variant="outline" className="bg-warning/10 text-warning">Under Review</Badge>;
    case 'processed': return <Badge variant="outline" className="bg-success/10 text-success">Processed</Badge>;
    default: return <Badge variant="outline">{status}</Badge>;
  }
};

const ClientDashboard = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);

  useEffect(() => {
    fetchClientInvoices().then(setInvoices);
  }, []);

  const submitted = invoices.filter(i => i.status === 'submitted').length;
  const underReview = invoices.filter(i => i.status === 'under_review').length;
  const processed = invoices.filter(i => i.status === 'processed').length;

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Welcome back, {user?.name}</h1>
            <p className="text-muted-foreground text-sm">Submit and track your invoices</p>
          </div>
          <Button asChild>
            <Link to="/dashboard/submit">
              <Plus className="mr-2 h-4 w-4" /> Submit Invoice
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Submitted</CardTitle>
              <FileText className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{submitted}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Under Review</CardTitle>
              <Clock className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{underReview}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Processed</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{processed}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Your Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map(inv => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-sm">{inv.invoice_number}</TableCell>
                    <TableCell>{inv.vendor_name}</TableCell>
                    <TableCell className="font-mono">${inv.invoice_amount.toLocaleString()}</TableCell>
                    <TableCell className="text-muted-foreground">{inv.invoice_date}</TableCell>
                    <TableCell>{statusBadge(inv.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default ClientDashboard;
