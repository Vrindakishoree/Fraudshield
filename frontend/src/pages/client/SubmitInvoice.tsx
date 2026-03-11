import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { submitInvoice } from '@/lib/api';
import { ArrowLeft, Upload, CheckCircle2 } from 'lucide-react';

const SubmitInvoice = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [attachment, setAttachment] = useState<File | null>(null);

  const [form, setForm] = useState({
    company_name: '',
    invoice_number: '',
    vendor_name: '',
    vendor_id: '',
    invoice_date: '',
    due_date: '',
    invoice_amount: '',
    currency: 'USD',
    payment_terms: 'Net 30',
    po_number: '',
    cost_center: '',
    approver_name: '',
    bank_account_number: '',
    ifsc_or_swift: '',
    country: 'United States',
    invoice_description: '',
  });

  const updateField = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await submitInvoice({
        ...form,
        invoice_amount: parseFloat(form.invoice_amount),
        attachment: attachment || undefined,
      });
      setSubmitted(true);
      toast({ title: 'Invoice submitted', description: 'Your invoice has been submitted for processing.' });
    } catch {
      toast({ title: 'Submission failed', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh] animate-fade-in">
          <Card className="max-w-md w-full text-center">
            <CardContent className="pt-8 pb-8 space-y-4">
              <CheckCircle2 className="h-16 w-16 text-success mx-auto" />
              <h2 className="text-xl font-bold">Submitted Successfully</h2>
              <p className="text-muted-foreground">Your invoice has been received and is being processed. You can track its status on your dashboard.</p>
              <div className="pt-2">
                <Button onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Submit Invoice</h1>
            <p className="text-sm text-muted-foreground">Fill in the invoice details below</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Company & Vendor</CardTitle>
              <CardDescription>Basic invoice information</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Company Name</Label>
                <Input required value={form.company_name} onChange={e => updateField('company_name', e.target.value)} placeholder="Acme Corp" />
              </div>
              <div className="space-y-2">
                <Label>Invoice Number</Label>
                <Input required value={form.invoice_number} onChange={e => updateField('invoice_number', e.target.value)} placeholder="INV-2024-0001" />
              </div>
              <div className="space-y-2">
                <Label>Vendor Name</Label>
                <Input required value={form.vendor_name} onChange={e => updateField('vendor_name', e.target.value)} placeholder="Vendor Inc." />
              </div>
              <div className="space-y-2">
                <Label>Vendor ID</Label>
                <Input required value={form.vendor_id} onChange={e => updateField('vendor_id', e.target.value)} placeholder="V-0001" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Financial Details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Invoice Date</Label>
                <Input required type="date" value={form.invoice_date} onChange={e => updateField('invoice_date', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input required type="date" value={form.due_date} onChange={e => updateField('due_date', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Invoice Amount</Label>
                <Input required type="number" step="0.01" min="0" value={form.invoice_amount} onChange={e => updateField('invoice_amount', e.target.value)} placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={form.currency} onValueChange={v => updateField('currency', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                    <SelectItem value="INR">INR</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Payment Terms</Label>
                <Select value={form.payment_terms} onValueChange={v => updateField('payment_terms', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Due on receipt">Due on receipt</SelectItem>
                    <SelectItem value="Net 7">Net 7</SelectItem>
                    <SelectItem value="Net 15">Net 15</SelectItem>
                    <SelectItem value="Net 30">Net 30</SelectItem>
                    <SelectItem value="Net 45">Net 45</SelectItem>
                    <SelectItem value="Net 60">Net 60</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>PO Number</Label>
                <Input value={form.po_number} onChange={e => updateField('po_number', e.target.value)} placeholder="PO-2024-0001" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Additional Information</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Cost Center</Label>
                <Input value={form.cost_center} onChange={e => updateField('cost_center', e.target.value)} placeholder="CC-IT-200" />
              </div>
              <div className="space-y-2">
                <Label>Approver Name</Label>
                <Input required value={form.approver_name} onChange={e => updateField('approver_name', e.target.value)} placeholder="Jane Doe" />
              </div>
              <div className="space-y-2">
                <Label>Bank Account Number</Label>
                <Input required value={form.bank_account_number} onChange={e => updateField('bank_account_number', e.target.value)} placeholder="****1234" />
              </div>
              <div className="space-y-2">
                <Label>IFSC / SWIFT Code</Label>
                <Input required value={form.ifsc_or_swift} onChange={e => updateField('ifsc_or_swift', e.target.value)} placeholder="BOFAUS3N" />
              </div>
              <div className="space-y-2">
                <Label>Country</Label>
                <Input required value={form.country} onChange={e => updateField('country', e.target.value)} placeholder="United States" />
              </div>
              <div className="space-y-2">
                <Label>Attachment</Label>
                <div className="flex items-center gap-2">
                  <Input type="file" onChange={e => setAttachment(e.target.files?.[0] || null)} className="text-sm" />
                  {attachment && <Upload className="h-4 w-4 text-success" />}
                </div>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Invoice Description</Label>
                <Textarea required value={form.invoice_description} onChange={e => updateField('invoice_description', e.target.value)} placeholder="Describe the goods or services..." rows={3} />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => navigate('/dashboard')}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? 'Submitting...' : 'Submit Invoice'}</Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
};

export default SubmitInvoice;
