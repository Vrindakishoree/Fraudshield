import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Invoice } from '@/lib/types';
import { fetchReviewerCaseById, submitReviewerAction } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { RiskBadge } from '@/components/reviewer/RiskBadge';
import { ScoreBar } from '@/components/reviewer/ScoreBar';
import { AuditTimeline } from '@/components/reviewer/AuditTimeline';
import { AttachmentPreview } from '@/components/reviewer/AttachmentPreview';
import {
  ArrowLeft, Send, MessageSquare, AlertTriangle,
  CheckCircle2, XCircle, Clock, Brain, BookOpen, ShieldAlert,
  Activity,
} from 'lucide-react';

const CaseDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (id) fetchReviewerCaseById(id).then(inv => setInvoice(inv || null));
  }, [id]);

  if (!invoice) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[40vh] text-muted-foreground">Loading case...</div>
      </AppLayout>
    );
  }

  const handleAction = async (action: string) => {
    await submitReviewerAction(invoice.id, action, note || undefined);
    toast({ title: `Action: ${action}`, description: `Invoice ${invoice.invoice_number} marked as ${action}` });
  };

  const handleAddNote = () => {
    if (!note.trim()) return;
    toast({ title: 'Note added', description: 'Your note has been saved.' });
    setNote('');
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/reviewer')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold">{invoice.invoice_number}</h1>
              <RiskBadge level={invoice.risk_level} showIcon />
            </div>
            <p className="text-sm text-muted-foreground">{invoice.vendor_name} · {invoice.company_name}</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Invoice Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Invoice Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 text-sm">
                  {[
                    ['Company', invoice.company_name],
                    ['Vendor', `${invoice.vendor_name} (${invoice.vendor_id})`],
                    ['Amount', `${invoice.currency} ${invoice.invoice_amount.toLocaleString()}`],
                    ['Invoice Date', invoice.invoice_date],
                    ['Due Date', invoice.due_date],
                    ['Payment Terms', invoice.payment_terms],
                    ['PO Number', invoice.po_number || '—'],
                    ['Cost Center', invoice.cost_center],
                    ['Approver', invoice.approver_name],
                    ['Bank Account', invoice.bank_account_number],
                    ['IFSC/SWIFT', invoice.ifsc_or_swift],
                    ['Country', invoice.country],
                  ].map(([label, value]) => (
                    <div key={label as string}>
                      <span className="text-muted-foreground">{label}</span>
                      <p className="font-medium">{value}</p>
                    </div>
                  ))}
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground">Description</span>
                    <p className="font-medium">{invoice.invoice_description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Triggered Rules */}
            {invoice.triggered_rules.length > 0 && (
              <Card className="border-destructive/20">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    Triggered Rules ({invoice.triggered_rules.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {invoice.triggered_rules.map((rule, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <XCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                        <span className="font-mono text-xs">{rule}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Explanations */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-accent" />
                  Analysis Explanations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {invoice.explanations.map((exp, i) => (
                    <li key={i} className="text-sm flex items-start gap-2">
                      <span className="text-muted-foreground mt-0.5">•</span>
                      {exp}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Attachment Preview */}
            <AttachmentPreview attachmentUrl={invoice.attachment_url} invoiceNumber={invoice.invoice_number} />

            {/* Audit Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  Audit Trail
                </CardTitle>
              </CardHeader>
              <CardContent>
                <AuditTimeline entries={invoice.audit_trail} />
              </CardContent>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Fraud Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Brain className="h-4 w-4 text-accent" />
                  Fraud Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ScoreBar label="ML Score" score={invoice.ml_score} icon={Brain} />
                <ScoreBar label="Rules Score" score={invoice.rules_score} icon={ShieldAlert} />
                <ScoreBar label="Anomaly Score" score={invoice.anomaly_score} icon={Activity} />
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Final Status</span>
                  <Badge variant="outline" className="capitalize">{invoice.final_status.replace('_', ' ')}</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Reviewer Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Reviewer Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start text-success hover:text-success" onClick={() => handleAction('mark_safe')}>
                  <CheckCircle2 className="mr-2 h-4 w-4" /> Mark as Safe
                </Button>
                <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive" onClick={() => handleAction('mark_fraud')}>
                  <XCircle className="mr-2 h-4 w-4" /> Mark as Fraud
                </Button>
                <Button variant="outline" className="w-full justify-start text-warning hover:text-warning" onClick={() => handleAction('send_for_review')}>
                  <Clock className="mr-2 h-4 w-4" /> Send for Review
                </Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => handleAction('request_more_info')}>
                  <Send className="mr-2 h-4 w-4" /> Request More Info
                </Button>
              </CardContent>
            </Card>

            {/* Reviewer Notes */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Reviewer Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {invoice.reviewer_notes.map(n => (
                  <div key={n.id} className="text-sm border rounded-md p-3 bg-muted/30">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium">{n.author}</span>
                      <span className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-muted-foreground">{n.text}</p>
                  </div>
                ))}
                <div className="space-y-2">
                  <Textarea placeholder="Add a note..." value={note} onChange={e => setNote(e.target.value)} rows={3} />
                  <Button size="sm" onClick={handleAddNote} disabled={!note.trim()}>Add Note</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default CaseDetail;
