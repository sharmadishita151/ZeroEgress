import { SanitizationConfig } from '@shared/schemas';
import { detectPii, PiiMatch } from './detectors';
import { applyRedaction, PseudonymMappingEntry } from './redactors';

export interface CsvSanitizationResult {
  sanitizedCsv: string;
  totalCells: number;
  redactedCellsCount: number;
  totalEntitiesRedacted: number;
  allMatches: PiiMatch[];
  pseudonymRegistry: PseudonymMappingEntry[];
  processingTimeMs: number;
}

/**
 * RFC-4180 Compliant CSV Line Parser
 * Handles quoted fields with embedded commas, quotes, and newlines.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;
  let i = 0;

  while (i < csvText.length) {
    const char = csvText[i];
    const nextChar = i + 1 < csvText.length ? csvText[i + 1] : '';

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          // Escaped quote: "" -> "
          currentCell += '"';
          i += 2;
          continue;
        } else {
          // Closing quote
          inQuotes = false;
          i++;
          continue;
        }
      } else {
        currentCell += char;
        i++;
        continue;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
        i++;
        continue;
      } else if (char === ',') {
        currentRow.push(currentCell);
        currentCell = '';
        i++;
        continue;
      } else if (char === '\r') {
        if (nextChar === '\n') {
          currentRow.push(currentCell);
          rows.push(currentRow);
          currentRow = [];
          currentCell = '';
          i += 2;
          continue;
        } else {
          currentRow.push(currentCell);
          rows.push(currentRow);
          currentRow = [];
          currentCell = '';
          i++;
          continue;
        }
      } else if (char === '\n') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
        continue;
      } else {
        currentCell += char;
        i++;
        continue;
      }
    }
  }

  // Push last cell & row if any content remains
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows;
}

/**
 * Formats a CSV cell back to RFC-4180 representation.
 * Wraps in double quotes if it contains commas, double quotes, or newlines.
 */
export function serializeCsvCell(value: string): string {
  if (value.includes('"') || value.includes(',') || value.includes('\n') || value.includes('\r')) {
    const escaped = value.replace(/"/g, '""');
    return `"${escaped}"`;
  }
  return value;
}

/**
 * Sanitizes a CSV string cell-by-cell to guarantee schema and column alignment integrity.
 */
export function sanitizeCsv(
  csvText: string,
  config: SanitizationConfig
): CsvSanitizationResult {
  const startTime = performance.now();
  const rows = parseCsvRows(csvText);

  let totalCells = 0;
  let redactedCellsCount = 0;
  let totalEntitiesRedacted = 0;
  const allMatches: PiiMatch[] = [];

  // Consistent session maps for entire CSV
  const pseudonymRegistryMap = new Map<string, string>();
  const pseudonymCounters = {
    EMAIL: 0,
    PHONE: 0,
    IP_ADDRESS: 0,
    IN_PAN: 0,
    IN_AADHAAR: 0,
    CREDIT_CARD: 0,
  };
  const registryEntries = new Map<string, PseudonymMappingEntry>();

  const sanitizedRows: string[][] = [];

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex];
    const sanitizedRow: string[] = [];

    for (let colIndex = 0; colIndex < row.length; colIndex++) {
      totalCells++;
      const cell = row[colIndex];

      // Skip header row if desired, but user data might contain headers
      // Usually detect PII in all cells
      const detection = detectPii(cell, config);

      if (detection.matches.length > 0) {
        redactedCellsCount++;
        totalEntitiesRedacted += detection.matches.length;
        allMatches.push(...detection.matches);

        const redaction = applyRedaction(
          cell,
          detection.matches,
          config,
          pseudonymRegistryMap,
          pseudonymCounters,
          registryEntries
        );
        sanitizedRow.push(redaction.sanitizedText);
      } else {
        sanitizedRow.push(cell);
      }
    }

    sanitizedRows.push(sanitizedRow);
  }

  const sanitizedCsv = sanitizedRows
    .map((row) => row.map(serializeCsvCell).join(','))
    .join('\n');

  const processingTimeMs = Math.round((performance.now() - startTime) * 100) / 100;

  return {
    sanitizedCsv,
    totalCells,
    redactedCellsCount,
    totalEntitiesRedacted,
    allMatches,
    pseudonymRegistry: Array.from(registryEntries.values()),
    processingTimeMs,
  };
}
