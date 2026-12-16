import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';

export interface PlaceholderPageInfo {
  title: string;
  category: string;
  description: string;
}

interface PlaceholderDialogProps {
  item: PlaceholderPageInfo | null;
  onOpenChange: (open: boolean) => void;
}

export function PlaceholderDialog({ item, onOpenChange }: PlaceholderDialogProps): JSX.Element {
  return (
    <Dialog open={item !== null} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby="placeholder-dialog-desc">
        <Badge>{item?.category ?? 'Preview Placeholder'}</Badge>
        <DialogTitle className="mt-3">{item?.title ?? ''}</DialogTitle>
        <DialogDescription id="placeholder-dialog-desc">
          {item?.description ?? ''}
        </DialogDescription>
        <div className="mt-5 rounded-xl border border-navy/10 bg-frost p-3.5 text-xs leading-relaxed text-navy-muted">
          This is a front-end product preview for FleetVoice AI. Standalone account, documentation,
          and legal pages are represented as placeholders without a live backend.
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Close
            </Button>
          </DialogClose>
          <Link to="/demo" onClick={() => onOpenChange(false)} className="btn-primary">
            Book a Demo
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
