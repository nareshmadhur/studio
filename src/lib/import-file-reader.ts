import { parseCSV, type CsvTemplate, type ParseResult } from '@/lib/csv-parser';
import type { ImportFileType } from '@/types/import-model';

export type ParsedImportFile = ParseResult & {
  sourceType: ImportFileType;
  sheetName?: string;
  workbookSheets?: string[];
};

const spreadsheetExtensions = ['.xlsx', '.xls'];

const templateHeaders: Record<CsvTemplate, string[]> = {
  default: ['Symbol', 'Exchange', 'Quantity', 'PurchasePrice', 'AssetType'],
  groww: ['Stock name', 'Symbol', 'Exchange', 'Type', 'Quantity', 'Price', 'Execution date and time', 'Order status'],
};

const headerAliases: Record<CsvTemplate, Record<string, string[]>> = {
  default: {
    Symbol: ['Symbol', 'Ticker', 'Stock symbol', 'Trading symbol'],
    Exchange: ['Exchange', 'Stock exchange'],
    Quantity: ['Quantity', 'Qty', 'Units'],
    PurchasePrice: ['PurchasePrice', 'Purchase Price', 'Average cost', 'Average price', 'Avg cost', 'Avg price'],
    AssetType: ['AssetType', 'Asset Type', 'Type', 'Asset class'],
  },
  groww: {
    'Stock name': ['Stock name', 'Stock Name', 'Stock', 'Scrip name', 'Security name', 'Company name', 'Instrument name'],
    Symbol: ['Symbol', 'Stock symbol', 'Trading symbol', 'Ticker'],
    Exchange: ['Exchange', 'Stock exchange'],
    Type: ['Type', 'Transaction type', 'Order type', 'Side', 'Buy/Sell'],
    Quantity: ['Quantity', 'Qty', 'Order quantity', 'Executed quantity'],
    Price: ['Price', 'Order price', 'Trade price', 'Value', 'Amount', 'Order value', 'Trade value', 'Total value'],
    'Execution date and time': [
      'Execution date and time',
      'Execution date',
      'Execution time',
      'Executed at',
      'Date and time',
      'Date',
      'Order execution time',
    ],
    'Order status': ['Order status', 'Status'],
  },
};

function isSpreadsheetFile(file: File) {
  const fileName = file.name.toLowerCase();
  return (
    spreadsheetExtensions.some(extension => fileName.endsWith(extension)) ||
    file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    file.type === 'application/vnd.ms-excel'
  );
}

function normalizeHeader(value: string) {
  return value
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^a-zA-Z0-9]+/g, '')
    .toLowerCase();
}

function normalizeCell(value: unknown) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function createAliasLookup(template: CsvTemplate) {
  const lookup = new Map<string, string>();

  Object.entries(headerAliases[template]).forEach(([canonicalHeader, aliases]) => {
    aliases.forEach(alias => {
      lookup.set(normalizeHeader(alias), canonicalHeader);
    });
  });

  return lookup;
}

function canonicalizeHeader(value: string, template: CsvTemplate) {
  return createAliasLookup(template).get(normalizeHeader(value));
}

type HeaderCandidate = {
  startIndex: number;
  windowSize: number;
  headerRow: string[];
  matchedHeaders: string[];
  preview: string;
};

function findHeaderCandidate(rows: string[][], template: CsvTemplate): HeaderCandidate | null {
  const requiredHeaders = templateHeaders[template];
  let bestCandidate: HeaderCandidate | null = null;

  for (let startIndex = 0; startIndex < rows.length; startIndex++) {
    for (let windowSize = 1; windowSize <= 3 && startIndex + windowSize <= rows.length; windowSize++) {
      const headerRows = rows.slice(startIndex, startIndex + windowSize);
      const maxColumns = Math.max(...headerRows.map(row => row.length));
      const headerRow = Array.from({ length: maxColumns }, (_, columnIndex) => {
        const canonicalHeader = headerRows
          .map(row => canonicalizeHeader(row[columnIndex] ?? '', template))
          .find(Boolean);

        return canonicalHeader ?? normalizeCell(headerRows.find(row => row[columnIndex])?.[columnIndex] ?? '');
      });
      const matchedHeaders = Array.from(new Set(headerRow.filter(header => requiredHeaders.includes(header))));
      const candidate = {
        startIndex,
        windowSize,
        headerRow,
        matchedHeaders,
        preview: headerRows.map(row => row.filter(Boolean).join(' | ')).join(' / '),
      };

      if (!bestCandidate || candidate.matchedHeaders.length > bestCandidate.matchedHeaders.length) {
        bestCandidate = candidate;
      }

      if (requiredHeaders.every(header => matchedHeaders.includes(header))) {
        return candidate;
      }
    }
  }

  return bestCandidate;
}

function getWorksheetRows(rows: unknown[][], template: CsvTemplate) {
  const normalizedRows = rows
    .map(row => row.map(normalizeCell))
    .filter(row => row.some(cell => cell.length > 0));
  const candidate = findHeaderCandidate(normalizedRows, template);

  if (!candidate) {
    return {
      rows: [],
      matchedHeaders: [],
      preview: 'No non-empty rows found.',
    };
  }

  const dataRows = normalizedRows.slice(candidate.startIndex + candidate.windowSize);

  return {
    rows: [candidate.headerRow, ...dataRows],
    matchedHeaders: candidate.matchedHeaders,
    preview: candidate.preview,
  };
}

function encodeTsv(rows: string[][]) {
  return rows
    .map(row => row.map(cell => cell.replace(/\t/g, ' ').replace(/\r?\n/g, ' ')).join('\t'))
    .join('\n');
}

export async function parseImportFile(file: File, template: CsvTemplate): Promise<ParsedImportFile> {
  if (!isSpreadsheetFile(file)) {
    const text = await file.text();
    return {
      ...parseCSV(text, template),
      sourceType: 'csv',
    };
  }

  const XLSX = await import('xlsx');
  const workbook = XLSX.read(await file.arrayBuffer(), {
    type: 'array',
    cellDates: false,
    dateNF: 'dd-mm-yyyy hh:mm AM/PM',
  });
  const workbookSheets = workbook.SheetNames;
  let firstResult: ParsedImportFile | null = null;
  const sheetErrors: string[] = [];

  for (const sheetName of workbookSheets) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      blankrows: false,
      raw: false,
      dateNF: 'dd-mm-yyyy hh:mm AM/PM',
    });
    const worksheetRows = getWorksheetRows(rows, template);
    const requiredHeaders = templateHeaders[template];

    if (worksheetRows.rows.length === 0) continue;

    const text = encodeTsv(worksheetRows.rows);
    const result: ParsedImportFile = {
      ...parseCSV(text, template),
      sourceType: 'xlsx',
      sheetName,
      workbookSheets,
    };

    result.logs.setup.unshift(`Workbook sheet: ${sheetName}`);
    result.logs.setup.unshift(`Matched headers: ${worksheetRows.matchedHeaders.join(', ') || 'none'}`);

    if (!firstResult) {
      firstResult = result;
    }

    if (!result.error) {
      return result;
    }

    const missingHeaders = requiredHeaders.filter(header => !worksheetRows.matchedHeaders.includes(header));
    sheetErrors.push(`${sheetName}: matched ${worksheetRows.matchedHeaders.join(', ') || 'none'}; missing ${missingHeaders.join(', ') || 'none'}; header preview: ${worksheetRows.preview}`);
  }

  if (firstResult) {
    return {
      ...firstResult,
      error: `No worksheet matched the ${template} import template. ${sheetErrors.join(' ')}`,
    };
  }

  return {
    ...parseCSV('', template),
    sourceType: 'xlsx',
    workbookSheets,
    error: 'The uploaded workbook does not contain a readable worksheet.',
  };
}
