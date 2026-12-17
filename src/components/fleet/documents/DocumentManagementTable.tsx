import { useMemo, useState } from 'react';
import { Bell, FileText, Pencil, Upload } from 'lucide-react';
import { calculateDocumentStatus } from '@/services/mockFleet.service';
import type { DocumentStatus, VehicleDocument } from '@/types/fleet.types';
import type { DriverDocument } from '@/types/driver.types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { DocumentExpiryBadge } from '../vehicles/DocumentExpiryBadge';

type UnifiedDoc = VehicleDocument | DriverDocument;

interface DocumentManagementTableProps {
  documents: ReadonlyArray<UnifiedDoc>;
  reminderDaysPreference: number;
  onReminderDaysChange: (days: number) => void;
  onUpdateDocument: (
    docId: string,
    updates: { expiryDate: string; filePreviewName?: string; reminderDaysBefore?: number },
  ) => void;
}

export function DocumentManagementTable({
  documents,
  reminderDaysPreference,
  onReminderDaysChange,
  onUpdateDocument,
}: DocumentManagementTableProps): JSX.Element {
  const [statusFilter, setStatusFilter] = useState<'All' | DocumentStatus>('All');
  const [editingDoc, setEditingDoc] = useState<UnifiedDoc | null>(null);
  const [expiryInput, setExpiryInput] = useState('');
  const [fileInputName, setFileInputName] = useState('');

  const filteredDocs = useMemo(
    () =>
      documents.filter((doc) => {
        if (statusFilter === 'All') return true;
        return calculateDocumentStatus(doc.expiryDate) === statusFilter;
      }),
    [documents, statusFilter],
  );

  const openEditor = (doc: UnifiedDoc): void => {
    setEditingDoc(doc);
    setExpiryInput(doc.expiryDate);
    setFileInputName(doc.filePreviewName ?? '');
  };

  return (
    <div className="space-y-4">
      <div className="fv-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', 'Valid', 'Expiring soon', 'Expired', 'Pending review'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-3 py-1.5 font-semibold transition-colors ${
                statusFilter === tab
                  ? 'bg-navy text-frost'
                  : 'border border-navy/15 bg-frost text-navy hover:bg-powder-soft'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 font-semibold text-navy">
          <Bell className="h-3.5 w-3.5 text-coral-deep" aria-hidden="true" />
          <span>Expiry Reminder Lead (days):</span>
          <select
            value={reminderDaysPreference}
            onChange={(e) => onReminderDaysChange(Number(e.target.value))}
            aria-label="Document expiry reminder preference"
            className="h-8 rounded-lg border border-navy/15 bg-frost px-2 text-xs font-semibold text-navy"
          >
            <option value={15}>15 days</option>
            <option value={30}>30 days</option>
            <option value={45}>45 days</option>
            <option value={60}>60 days</option>
          </select>
        </label>
      </div>

      {filteredDocs.length === 0 ? (
        <EmptyState
          title="No documents match this expiry filter"
          description="No simulated document metadata matches the selected status."
        />
      ) : (
        <div className="fv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-navy/10 bg-frost/80 text-[11px] font-bold uppercase tracking-[0.08em] text-navy-muted">
                  <th className="px-3.5 py-3">Document Type</th>
                  <th className="px-3.5 py-3">Related Entity</th>
                  <th className="px-3.5 py-3">Issue Date</th>
                  <th className="px-3.5 py-3">Expiry Date</th>
                  <th className="px-3.5 py-3">Expiry Status</th>
                  <th className="px-3.5 py-3">Verification (Simulated)</th>
                  <th className="px-3.5 py-3 text-right">Edit Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {filteredDocs.map((doc) => {
                  const computedStatus = calculateDocumentStatus(doc.expiryDate);
                  return (
                    <tr key={doc.id} className="hover:bg-frost/50">
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2 font-semibold text-navy">
                          <FileText className="h-3.5 w-3.5 text-navy-muted" aria-hidden="true" />
                          <span>{doc.documentType}</span>
                        </div>
                        {doc.filePreviewName ? (
                          <span className="mt-0.5 block font-mono text-[10px] text-navy-muted">
                            Preview ref: {doc.filePreviewName}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-navy">
                        {doc.entityKind === 'vehicle' ? doc.vehicleReg : doc.driverName}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-navy-muted">{doc.issueDate}</td>
                      <td className="px-3.5 py-3 font-mono font-semibold text-navy">
                        {doc.expiryDate}
                      </td>
                      <td className="px-3.5 py-3">
                        <DocumentExpiryBadge explicitStatus={computedStatus} />
                      </td>
                      <td className="px-3.5 py-3 text-navy-muted">{doc.verificationStatus}</td>
                      <td className="px-3.5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditor(doc)}
                          className="inline-flex items-center gap-1 rounded-lg border border-navy/15 bg-frost px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-powder-soft"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Update
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={editingDoc !== null} onOpenChange={(open) => !open && setEditingDoc(null)}>
        <DialogContent>
          <DialogTitle>Update Document Metadata (Simulated)</DialogTitle>
          <DialogDescription className="mt-1 text-xs text-navy-muted">
            Updates simulated expiry metadata and preview label only. Real identity documents and
            regulatory verification files are never uploaded or stored.
          </DialogDescription>

          <div className="mt-4 space-y-3 text-xs">
            <label className="block font-semibold text-navy">
              Expiry Date
              <input
                type="date"
                value={expiryInput}
                onChange={(e) => setExpiryInput(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-navy/15 bg-frost px-3 text-sm text-navy"
              />
            </label>

            <label className="block font-semibold text-navy">
              Simulated File Upload Preview Name
              <div className="mt-1 flex items-center gap-2">
                <Upload className="h-4 w-4 text-navy-muted" aria-hidden="true" />
                <input
                  type="text"
                  value={fileInputName}
                  onChange={(e) => setFileInputName(e.target.value)}
                  placeholder="simulated-renewal-metadata.pdf"
                  className="h-10 w-full rounded-xl border border-navy/15 bg-frost px-3 text-sm text-navy"
                />
              </div>
            </label>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingDoc(null)}
              className="rounded-xl border border-navy/15 bg-frost px-4 py-2 text-xs font-semibold text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!editingDoc || !expiryInput) return;
                onUpdateDocument(editingDoc.id, {
                  expiryDate: expiryInput,
                  filePreviewName: fileInputName.trim() || undefined,
                  reminderDaysBefore: reminderDaysPreference,
                });
                setEditingDoc(null);
              }}
              className="btn-primary text-xs"
            >
              Save Metadata
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
