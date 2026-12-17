import { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  EXPECTED_IMPORT_COLUMNS,
  generateSampleImportCsv,
  parseCsvMatrix,
  validateImportFileMetadata,
  validateImportRows,
} from '@/services/shipmentImport.service';
import type {
  Shipment,
  ShipmentImportResult,
  ShipmentImportRowValidation,
} from '@/types/shipment.types';
import { ImportValidationTable } from './ImportValidationTable';

interface BulkImportWizardProps {
  existingShipments: ReadonlyArray<Shipment>;
  onConfirmImport: (validRows: ReadonlyArray<ShipmentImportRowValidation>) => number;
}

export function BulkImportWizard({
  existingShipments,
  onConfirmImport,
}: BulkImportWizardProps): JSX.Element {
  const [fileError, setFileError] = useState<string | null>(null);
  const [rawMatrix, setRawMatrix] = useState<string[][] | null>(null);
  const [fileName, setFileName] = useState('');
  const [columnMap, setColumnMap] = useState<Record<string, number>>({});
  const [validationResult, setValidationResult] = useState<ShipmentImportResult | null>(null);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  const loadCsvContent = (name: string, content: string): void => {
    const matrix = parseCsvMatrix(content);
    if (matrix.length < 2) {
      setFileError('CSV must contain a header row and at least one shipment row.');
      return;
    }
    const headers = matrix[0].map((h) => h.toLowerCase().trim());
    const initialMap: Record<string, number> = {};
    EXPECTED_IMPORT_COLUMNS.forEach((col) => {
      initialMap[col] = headers.indexOf(col);
    });
    setFileName(name);
    setRawMatrix(matrix);
    setColumnMap(initialMap);
    setImportedCount(null);
    setValidationResult(
      validateImportRows({
        fileName: name,
        matrix,
        columnMap: initialMap,
        existingShipments,
      }),
    );
  };

  const handleFile = async (file: File): Promise<void> => {
    setFileError(null);
    const metaErr = validateImportFileMetadata(file);
    if (metaErr) {
      setFileError(metaErr);
      return;
    }
    if (file.name.toLowerCase().endsWith('.xlsx')) {
      setFileError(
        'Demonstration binary .xlsx parsing requires offline spreadsheet conversion — please use Download Sample CSV or upload a UTF-8 .csv file.',
      );
      return;
    }
    const text = await file.text();
    loadCsvContent(file.name, text);
  };

  const handleColumnChange = (expectedKey: string, headerIndex: number): void => {
    if (!rawMatrix) return;
    const nextMap = { ...columnMap, [expectedKey]: headerIndex };
    setColumnMap(nextMap);
    setValidationResult(
      validateImportRows({
        fileName,
        matrix: rawMatrix,
        columnMap: nextMap,
        existingShipments,
      }),
    );
  };

  const handleDownloadSample = (): void => {
    const csv = generateSampleImportCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fleetvoice-sample-shipments.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCommitImport = (): void => {
    if (!validationResult) return;
    const count = onConfirmImport(validationResult.rows.filter((r) => r.valid && !r.isDuplicate));
    setImportedCount(count);
  };

  return (
    <div className="space-y-6">
      <div className="fv-card p-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-navy">
              Local Browser Bulk Import (Max 2 MB · 200 Rows)
            </h2>
            <p className="mt-1 text-navy-muted">
              Files are parsed locally in your browser without server uploads or permanent storage.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadSample}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-frost px-3 font-semibold text-navy hover:bg-powder-soft"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download Sample CSV
            </button>
            <button
              type="button"
              onClick={() => loadCsvContent('sample-shipments.csv', generateSampleImportCsv())}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-3 font-semibold text-navy hover:bg-powder-soft"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              Load Sample Into Preview
            </button>
          </div>
        </div>

        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) void handleFile(f);
          }}
          className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-navy/20 bg-frost/60 p-8 text-center transition-colors hover:bg-powder-soft/40"
        >
          <Upload className="h-7 w-7 text-navy" aria-hidden="true" />
          <span className="mt-2 font-semibold text-navy">
            Drag &amp; drop a CSV file here, or click to select
          </span>
          <span className="mt-1 text-[11px] text-navy-muted">
            Accepted formats: .csv, .xlsx · Duplicate shipment_id rows flagged automatically
          </span>
          <input
            type="file"
            accept=".csv,.xlsx"
            aria-label="Upload shipment CSV file"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
        </label>

        {fileError ? (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-coral-deep/30 bg-coral-soft p-3 font-semibold text-coral-ink"
          >
            {fileError}
          </div>
        ) : null}
      </div>

      {rawMatrix && validationResult ? (
        <div className="space-y-5">
          <div className="fv-card space-y-3 p-5 text-xs">
            <h3 className="font-display text-base font-semibold text-navy">
              Column Mapping · {fileName}
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {EXPECTED_IMPORT_COLUMNS.map((expectedKey) => (
                <label key={expectedKey} className="font-semibold text-navy">
                  <span className="font-mono text-[11px]">{expectedKey}</span>
                  <select
                    value={columnMap[expectedKey] ?? -1}
                    onChange={(e) => handleColumnChange(expectedKey, Number(e.target.value))}
                    className="mt-1 h-8 w-full rounded-lg border border-navy/15 bg-frost px-2 text-xs text-navy"
                  >
                    <option value={-1}>Unmapped</option>
                    {rawMatrix[0].map((colHeader, idx) => (
                      <option key={`${expectedKey}-${idx}`} value={idx}>
                        {colHeader}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="fv-card p-3.5">
              <div className="font-bold uppercase text-navy-muted">Parsed Rows</div>
              <div className="mt-1 font-display text-2xl font-semibold text-navy">
                {validationResult.totalRows}
              </div>
            </div>
            <div className="fv-card p-3.5">
              <div className="font-bold uppercase text-success">Valid Rows</div>
              <div className="mt-1 font-display text-2xl font-semibold text-success">
                {validationResult.validRows}
              </div>
            </div>
            <div className="fv-card p-3.5">
              <div className="font-bold uppercase text-coral-ink">Duplicates</div>
              <div className="mt-1 font-display text-2xl font-semibold text-coral-ink">
                {validationResult.duplicateRows}
              </div>
            </div>
            <div className="fv-card p-3.5">
              <div className="font-bold uppercase text-coral-deep">Errors</div>
              <div className="mt-1 font-display text-2xl font-semibold text-coral-deep">
                {validationResult.errorRows}
              </div>
            </div>
          </div>

          <ImportValidationTable rows={validationResult.rows} />

          {importedCount !== null ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-success/25 bg-success-soft p-4 text-xs font-semibold text-success"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Imported {importedCount} valid simulated shipment(s) into the active workspace.
                </span>
              </div>
              <Link to="/app/shipments" className="btn-primary text-xs">
                View Shipment Directory
              </Link>
            </div>
          ) : (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={validationResult.validRows === 0}
                onClick={handleCommitImport}
                className="btn-primary text-xs disabled:opacity-50"
              >
                Import {validationResult.validRows} Valid Shipment(s)
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
