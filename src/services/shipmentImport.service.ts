import type {
  Shipment,
  ShipmentImportResult,
  ShipmentImportRowValidation,
  ShipmentPriority,
} from '@/types/shipment.types';

export const IMPORT_MAX_BYTES = 2 * 1024 * 1024;
export const IMPORT_MAX_ROWS = 200;

export const EXPECTED_IMPORT_COLUMNS = [
  'shipment_id',
  'customer_name',
  'origin',
  'destination',
  'cargo_description',
  'package_count',
  'weight_kg',
  'pickup_date',
  'expected_delivery_date',
  'priority',
] as const;

export function generateSampleImportCsv(): string {
  const header = EXPECTED_IMPORT_COLUMNS.join(',');
  const rows = [
    'SHP-5101,Deccan Retail Distribution,Bengaluru Peenya Depot,Coimbatore Hub,Retail Store Appliances,24,4200,2026-12-17,2026-12-17,Priority',
    'SHP-5102,Coromandel Industrial Supply,Hosur Manufacturing Zone,Chennai Port Gate 3,Machined Gear Housings,16,8500,2026-12-17,2026-12-18,Standard',
  ];
  return [header, ...rows].join('\n');
}

export function validateImportFileMetadata(file: { name: string; size: number }): string | null {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx')) {
    return 'Unsupported file type. Upload a .csv or .xlsx demonstration spreadsheet.';
  }
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  if (file.size > IMPORT_MAX_BYTES) {
    return `File exceeds demonstration 2 MB size cap (${(file.size / (1024 * 1024)).toFixed(2)} MB).`;
  }
  return null;
}

export function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!clean) return [];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) {
    rows.push(row);
  }
  return rows;
}

export function validateImportRows(params: {
  fileName: string;
  matrix: string[][];
  columnMap: Readonly<Record<string, number>>;
  existingShipments: ReadonlyArray<Shipment>;
}): ShipmentImportResult {
  const { fileName, matrix, columnMap, existingShipments } = params;
  const dataRows = matrix.slice(1, 1 + IMPORT_MAX_ROWS);

  const existingIds = new Set(existingShipments.map((s) => s.id.toUpperCase()));
  const seenInUpload = new Set<string>();

  const validatedRows: ShipmentImportRowValidation[] = dataRows.map((cols, idx) => {
    const getCol = (key: (typeof EXPECTED_IMPORT_COLUMNS)[number]): string => {
      const colIdx = columnMap[key];
      return colIdx !== undefined && colIdx >= 0 ? (cols[colIdx] ?? '').trim() : '';
    };

    const shipmentId = getCol('shipment_id').toUpperCase();
    const customerName = getCol('customer_name');
    const origin = getCol('origin');
    const destination = getCol('destination');
    const cargoDescription = getCol('cargo_description');
    const packageCount = Number(getCol('package_count'));
    const weightKg = Number(getCol('weight_kg'));
    const pickupDate = getCol('pickup_date');
    const expectedDeliveryDate = getCol('expected_delivery_date');
    const rawPriority = getCol('priority') || 'Standard';
    const priority: ShipmentPriority =
      rawPriority === 'Priority' || rawPriority === 'Urgent' ? rawPriority : 'Standard';

    const errors: string[] = [];
    if (!shipmentId || shipmentId.length < 4) errors.push('Missing/short shipment_id');
    if (!customerName) errors.push('Missing customer_name');
    if (!origin) errors.push('Missing origin');
    if (!destination) errors.push('Missing destination');
    if (!cargoDescription) errors.push('Missing cargo_description');
    if (!Number.isFinite(packageCount) || packageCount < 1) {
      errors.push('Invalid package_count');
    }
    if (!Number.isFinite(weightKg) || weightKg <= 0) errors.push('Invalid weight_kg');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) errors.push('Invalid pickup_date (YYYY-MM-DD)');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expectedDeliveryDate)) {
      errors.push('Invalid expected_delivery_date');
    } else if (pickupDate && expectedDeliveryDate < pickupDate) {
      errors.push('Delivery date precedes pickup date');
    }

    const isDuplicate =
      Boolean(shipmentId) && (existingIds.has(shipmentId) || seenInUpload.has(shipmentId));
    if (isDuplicate) {
      errors.push(`Duplicate shipment ID ${shipmentId}`);
    }
    if (shipmentId) seenInUpload.add(shipmentId);

    return {
      rowIndex: idx + 1,
      shipmentId,
      customerName,
      origin,
      destination,
      cargoDescription,
      packageCount: Number.isFinite(packageCount) ? packageCount : 0,
      weightKg: Number.isFinite(weightKg) ? weightKg : 0,
      pickupDate,
      expectedDeliveryDate,
      priority,
      valid: errors.length === 0,
      isDuplicate,
      errors,
    };
  });

  const duplicateRows = validatedRows.filter((r) => r.isDuplicate).length;
  const validRows = validatedRows.filter((r) => r.valid).length;
  const errorRows = validatedRows.length - validRows;

  return {
    fileName,
    totalRows: validatedRows.length,
    validRows,
    duplicateRows,
    errorRows,
    importedCount: 0,
    rows: validatedRows,
  };
}
