export const importKinds = ['holdings_snapshot', 'transaction_history'] as const;
export type ImportKind = (typeof importKinds)[number];

export const importFileTypes = ['csv', 'xlsx'] as const;
export type ImportFileType = (typeof importFileTypes)[number];

export const validationStatuses = ['valid', 'warning', 'error', 'skipped'] as const;
export type ValidationStatus = (typeof validationStatuses)[number];

export type ImportValidationError = {
  code: string;
  message: string;
  field?: string;
};

export type ImportFieldDefinition = {
  key: string;
  label: string;
  required: boolean;
  description: string;
};

export const holdingImportFields: ImportFieldDefinition[] = [
  {
    key: 'security_symbol',
    label: 'Security symbol',
    required: true,
    description: 'The exchange ticker or ISIN-like identifier from the source file.',
  },
  {
    key: 'exchange',
    label: 'Exchange',
    required: false,
    description: 'The trading venue used to build a quoteable symbol when present.',
  },
  {
    key: 'display_name',
    label: 'Display name',
    required: false,
    description: 'The human-readable security name from the source file.',
  },
  {
    key: 'quantity',
    label: 'Quantity',
    required: true,
    description: 'The current units held in the snapshot.',
  },
  {
    key: 'average_cost',
    label: 'Average cost',
    required: false,
    description: 'The average acquisition price per unit, when supplied by the source.',
  },
  {
    key: 'current_price',
    label: 'Current price',
    required: false,
    description: 'The market price from the source file, if available.',
  },
  {
    key: 'asset_class',
    label: 'Asset class',
    required: true,
    description: 'The normalized asset class used by InvestView.',
  },
  {
    key: 'as_of_date',
    label: 'As-of date',
    required: false,
    description: 'The date the holdings snapshot represents.',
  },
];

export const transactionImportFields: ImportFieldDefinition[] = [
  {
    key: 'security_symbol',
    label: 'Security symbol',
    required: true,
    description: 'The exchange ticker or ISIN-like identifier from the source file.',
  },
  {
    key: 'exchange',
    label: 'Exchange',
    required: false,
    description: 'The trading venue used to build a quoteable symbol when present.',
  },
  {
    key: 'display_name',
    label: 'Display name',
    required: false,
    description: 'The human-readable security name from the source file.',
  },
  {
    key: 'side',
    label: 'Side',
    required: true,
    description: 'The normalized transaction side: BUY or SELL.',
  },
  {
    key: 'quantity',
    label: 'Quantity',
    required: true,
    description: 'The units bought or sold.',
  },
  {
    key: 'unit_price',
    label: 'Unit price',
    required: true,
    description: 'The transaction price per unit.',
  },
  {
    key: 'executed_at',
    label: 'Execution date',
    required: true,
    description: 'The date or timestamp when the trade executed.',
  },
  {
    key: 'asset_class',
    label: 'Asset class',
    required: true,
    description: 'The normalized asset class used by InvestView.',
  },
];

export type ImportMappingTemplate = {
  id?: string;
  workspaceId?: string;
  name: string;
  importKind: ImportKind;
  sourceType: ImportFileType;
  brokerKey?: string;
  currency: 'USD' | 'INR';
  fieldMap: Record<string, string>;
};

export type ParsedImportRow = {
  rowNumber: number;
  importKind: ImportKind;
  originalRow: Record<string, string>;
  normalizedPayload?: Record<string, unknown>;
  validationStatus: ValidationStatus;
  errors: ImportValidationError[];
};
