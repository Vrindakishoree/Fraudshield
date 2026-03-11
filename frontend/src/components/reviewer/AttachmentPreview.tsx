import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Paperclip, FileText, Download, Eye } from 'lucide-react';

interface AttachmentPreviewProps {
  attachmentUrl?: string;
  invoiceNumber: string;
}

export function AttachmentPreview({ attachmentUrl, invoiceNumber }: AttachmentPreviewProps) {
  const hasAttachment = !!attachmentUrl;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-muted-foreground" />
          Attachments
        </CardTitle>
      </CardHeader>
      <CardContent>
        {hasAttachment ? (
          <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <FileText className="h-5 w-5 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{invoiceNumber}-attachment.pdf</p>
                <p className="text-xs text-muted-foreground">PDF Document · 2.4 MB</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-1.5">
                <Eye className="h-3.5 w-3.5" /> Preview
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Download className="h-3.5 w-3.5" /> Download
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed bg-muted/20 p-6 text-center">
            <Paperclip className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No attachments uploaded</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
