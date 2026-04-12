'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { Json } from '@/lib/supabase/database.types';
import type { Asset, Portfolio, Transaction } from '@/types';
import type { ImportKind } from '@/types/import-model';

const assetInputSchema = z.object({
  asset: z.string().min(1),
  displayName: z.string().min(1),
  quantity: z.number(),
  purchasePrice: z.number(),
  currentPrice: z.number(),
  assetType: z.enum(['Stock', 'Cryptocurrency', 'Commodity']),
  sourceRowNumbers: z.array(z.number().int()).optional(),
});

const transactionInputSchema = z.object({
  asset: z.string().min(1),
  quantity: z.number(),
  price: z.number(),
  type: z.enum(['BUY', 'SELL']),
  date: z.string().min(1),
  assetType: z.enum(['Stock', 'Cryptocurrency', 'Commodity']),
  sourceRowNumber: z.number().int().optional(),
  originalRow: z.record(z.string()).optional(),
  importKind: z.enum(['holdings_snapshot', 'transaction_history']).optional(),
});

const sourceRowInputSchema = z.object({
  rowNumber: z.number().int(),
  importKind: z.enum(['holdings_snapshot', 'transaction_history']),
  originalRow: z.record(z.string()),
  normalizedPayload: z.record(z.unknown()).optional(),
  validationStatus: z.enum(['valid', 'warning', 'error', 'skipped']),
  errors: z.array(
    z.object({
      code: z.string(),
      message: z.string(),
      field: z.string().optional(),
    })
  ),
});

const savePortfolioImportSchema = z.object({
  fileName: z.string().min(1),
  fileSize: z.number().int().nonnegative().optional(),
  mimeType: z.string().optional(),
  template: z.enum(['default', 'groww']),
  sourceType: z.enum(['csv', 'xlsx']).default('csv'),
  sheetName: z.string().optional(),
  workbookSheets: z.array(z.string()).optional(),
  currency: z.enum(['USD', 'INR']),
  realizedProfit: z.number().optional(),
  assets: z.array(assetInputSchema),
  transactions: z.array(transactionInputSchema),
  sourceRows: z.array(sourceRowInputSchema),
});

type SavePortfolioImportInput = z.infer<typeof savePortfolioImportSchema>;

type WorkspaceRow = {
  id: string;
  name: string;
  base_currency: 'USD' | 'INR';
};

type DashboardWorkspace = {
  id: string;
  name: string;
  baseCurrency: 'USD' | 'INR';
};

export type DashboardBootstrap = {
  workspace: DashboardWorkspace;
  portfolio: Portfolio | null;
  fileName: string | null;
  lastImportId: string | null;
};

const defaultMappingFieldMap = {
  security_symbol: 'Symbol',
  exchange: 'Exchange',
  quantity: 'Quantity',
  average_cost: 'PurchasePrice',
  asset_class: 'AssetType',
  as_of_date: 'Date',
};

const growwMappingFieldMap = {
  display_name: 'Stock name',
  security_symbol: 'Symbol',
  exchange: 'Exchange',
  side: 'Type',
  quantity: 'Quantity',
  unit_price: 'Price',
  executed_at: 'Execution date and time',
  status: 'Order status',
};

function toJson(value: unknown): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}

function getImportKind(template: SavePortfolioImportInput['template']): ImportKind {
  return template === 'groww' ? 'transaction_history' : 'holdings_snapshot';
}

function getMappingDefinition(template: SavePortfolioImportInput['template'], currency: 'USD' | 'INR') {
  if (template === 'groww') {
    return {
      name: 'Groww transaction history',
      brokerKey: 'groww',
      templateKey: 'groww',
      importKind: 'transaction_history' as const,
      currency,
      fieldMap: growwMappingFieldMap,
    };
  }

  return {
    name: 'Default holdings snapshot',
    brokerKey: 'default',
    templateKey: 'default',
    importKind: 'holdings_snapshot' as const,
    currency,
    fieldMap: defaultMappingFieldMap,
  };
}

function splitQuerySymbol(querySymbol: string) {
  const [symbol, ...rest] = querySymbol.split('.');

  return {
    symbol,
    exchange: rest.length > 0 ? rest.join('.') : null,
  };
}

function coerceAssetClass(assetClass: string): Asset['assetType'] {
  if (assetClass === 'Cryptocurrency' || assetClass === 'Commodity') {
    return assetClass;
  }

  return 'Stock';
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return 'An unknown error occurred.';
}

function getValidationMessage(error: z.ZodError) {
  return error.errors.map(issue => `${issue.path.join('.') || 'input'}: ${issue.message}`).join('; ');
}

function chunkArray<T>(items: T[], size: number) {
  const chunks: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}

async function getAuthenticatedContext() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error('You need to sign in before using this workspace.');
  }

  return { supabase, user };
}

async function ensureDefaultWorkspace(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ownerId: string,
  email?: string | null
): Promise<WorkspaceRow> {
  const { data: existingWorkspace, error: readError } = await supabase
    .from('workspaces')
    .select('id, name, base_currency')
    .eq('owner_id', ownerId)
    .maybeSingle();

  if (readError) {
    throw readError;
  }

  if (existingWorkspace) {
    return existingWorkspace as WorkspaceRow;
  }

  const fallbackName = email ? `${email.split('@')[0]}'s Portfolio` : 'My Portfolio';
  const { data: createdWorkspace, error: createError } = await supabase
    .from('workspaces')
    .insert({
      owner_id: ownerId,
      name: fallbackName,
      base_currency: 'INR',
    })
    .select('id, name, base_currency')
    .single();

  if (createError) {
    throw createError;
  }

  return createdWorkspace as WorkspaceRow;
}

async function ensureMappingTemplate(
  supabase: Awaited<ReturnType<typeof createClient>>,
  workspaceId: string,
  template: SavePortfolioImportInput['template'],
  sourceType: SavePortfolioImportInput['sourceType'],
  currency: 'USD' | 'INR'
) {
  const mapping = getMappingDefinition(template, currency);

  const { data, error } = await supabase
    .from('mapping_templates')
    .upsert(
      {
        workspace_id: workspaceId,
        name: mapping.name,
        import_kind: mapping.importKind,
        source_type: sourceType,
        broker_key: mapping.brokerKey,
        template_key: mapping.templateKey,
        currency: mapping.currency,
        field_map: toJson(mapping.fieldMap),
      },
      { onConflict: 'workspace_id,template_key,import_kind,source_type' }
    )
    .select('id')
    .single();

  if (error) {
    throw error;
  }

  return data.id as string;
}

async function loadPortfolio(
  supabase: Awaited<ReturnType<typeof createClient>>,
  workspaceId: string
): Promise<{ portfolio: Portfolio | null; fileName: string | null; lastImportId: string | null }> {
  const { data: latestJob, error: latestJobError } = await supabase
    .from('import_jobs')
    .select('id, import_file_id, currency, summary')
    .eq('workspace_id', workspaceId)
    .eq('status', 'imported')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestJobError) {
    throw latestJobError;
  }

  if (!latestJob) {
    return { portfolio: null, fileName: null, lastImportId: null };
  }

  const [{ data: holdings, error: holdingsError }, { data: transactions, error: transactionsError }] =
    await Promise.all([
      supabase
        .from('portfolio_holdings')
        .select('security_id, quantity, average_cost, current_price, currency, source_row_numbers')
        .eq('workspace_id', workspaceId),
      supabase
        .from('portfolio_transactions')
        .select('security_id, side, quantity, unit_price, currency, executed_at, source_row_number')
        .eq('workspace_id', workspaceId)
        .order('executed_at', { ascending: false }),
    ]);

  if (holdingsError) {
    throw holdingsError;
  }

  if (transactionsError) {
    throw transactionsError;
  }

  const securityIds = Array.from(
    new Set([
      ...(holdings ?? []).map(holding => holding.security_id),
      ...(transactions ?? []).map(transaction => transaction.security_id),
    ])
  );

  const { data: securities, error: securitiesError } = securityIds.length
    ? await supabase
        .from('securities')
        .select('id, query_symbol, display_name, asset_class')
        .in('id', securityIds)
    : { data: [], error: null };

  if (securitiesError) {
    throw securitiesError;
  }

  const { data: importFile, error: importFileError } = await supabase
    .from('import_files')
    .select('file_name')
    .eq('id', latestJob.import_file_id)
    .maybeSingle();

  if (importFileError) {
    throw importFileError;
  }

  const securitiesById = new Map((securities ?? []).map(security => [security.id, security]));
  const currency = latestJob.currency as 'USD' | 'INR';
  const assets: Asset[] = (holdings ?? []).map(holding => {
    const security = securitiesById.get(holding.security_id);
    const assetType = coerceAssetClass(security?.asset_class ?? 'Stock');

    return {
      asset: security?.query_symbol ?? holding.security_id,
      displayName: security?.display_name ?? security?.query_symbol ?? holding.security_id,
      quantity: Number(holding.quantity),
      purchasePrice: Number(holding.average_cost),
      currentPrice: Number(holding.current_price),
      assetType,
      sourceRowNumbers: holding.source_row_numbers ?? [],
    };
  });

  const portfolioTransactions: Transaction[] = (transactions ?? []).map(transaction => {
    const security = securitiesById.get(transaction.security_id);

    return {
      asset: security?.query_symbol ?? transaction.security_id,
      quantity: Number(transaction.quantity),
      price: Number(transaction.unit_price),
      type: transaction.side as 'BUY' | 'SELL',
      date: new Date(transaction.executed_at),
      assetType: coerceAssetClass(security?.asset_class ?? 'Stock'),
      sourceRowNumber: transaction.source_row_number ?? undefined,
    };
  });

  const totalCost = assets.reduce((sum, asset) => sum + asset.quantity * asset.purchasePrice, 0);
  const summary = latestJob.summary as { realizedProfit?: number } | null;

  return {
    portfolio: {
      assets,
      transactions: portfolioTransactions,
      totalCost,
      currency,
      realizedProfit: typeof summary?.realizedProfit === 'number' ? summary.realizedProfit : 0,
    },
    fileName: importFile?.file_name ?? null,
    lastImportId: latestJob.id,
  };
}

export async function getDashboardBootstrap(): Promise<DashboardBootstrap> {
  const { supabase, user } = await getAuthenticatedContext();
  const workspace = await ensureDefaultWorkspace(supabase, user.id, user.email);
  const portfolioState = await loadPortfolio(supabase, workspace.id);

  return {
    workspace: {
      id: workspace.id,
      name: workspace.name,
      baseCurrency: workspace.base_currency,
    },
    ...portfolioState,
  };
}

export async function savePortfolioImport(input: SavePortfolioImportInput) {
  const parsed = savePortfolioImportSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false as const, error: getValidationMessage(parsed.error) };
  }

  const parsedInput = parsed.data;
  const importKind = getImportKind(parsedInput.template);
  const validRows = parsedInput.sourceRows.filter(row => row.validationStatus === 'valid' || row.validationStatus === 'warning').length;
  const errorRows = parsedInput.sourceRows.filter(row => row.validationStatus === 'error').length;
  let supabase: Awaited<ReturnType<typeof createClient>> | null = null;
  let importJobId: string | null = null;

  try {
    const context = await getAuthenticatedContext();
    supabase = context.supabase;
    const workspace = await ensureDefaultWorkspace(supabase, context.user.id, context.user.email);

    if (workspace.base_currency !== parsedInput.currency) {
      const { error: workspaceError } = await supabase
        .from('workspaces')
        .update({ base_currency: parsedInput.currency })
        .eq('id', workspace.id);

      if (workspaceError) {
        throw workspaceError;
      }
    }

    const mappingTemplateId = await ensureMappingTemplate(
      supabase,
      workspace.id,
      parsedInput.template,
      parsedInput.sourceType,
      parsedInput.currency
    );

    const { data: importFile, error: importFileError } = await supabase
      .from('import_files')
      .insert({
        workspace_id: workspace.id,
        file_name: parsedInput.fileName,
        source_type: parsedInput.sourceType,
        mime_type:
          parsedInput.mimeType ??
          (parsedInput.sourceType === 'xlsx'
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'text/csv'),
        file_size_bytes: parsedInput.fileSize ?? null,
        row_count: parsedInput.sourceRows.length || parsedInput.transactions.length,
      })
      .select('id')
      .single();

    if (importFileError) {
      throw importFileError;
    }

    const summary = {
      realizedProfit: parsedInput.realizedProfit ?? 0,
      assetCount: parsedInput.assets.length,
      transactionCount: parsedInput.transactions.length,
      sourceTemplate: parsedInput.template,
      sourceType: parsedInput.sourceType,
      sheetName: parsedInput.sheetName ?? null,
      workbookSheets: parsedInput.workbookSheets ?? [],
    };

    const { data: importJob, error: importJobError } = await supabase
      .from('import_jobs')
      .insert({
        workspace_id: workspace.id,
        import_file_id: importFile.id,
        mapping_template_id: mappingTemplateId,
        import_kind: importKind,
        status: 'processing',
        template_key: parsedInput.template,
        currency: parsedInput.currency,
        total_rows: parsedInput.sourceRows.length || parsedInput.transactions.length,
        valid_rows: validRows,
        error_rows: errorRows,
        summary: toJson(summary),
      })
      .select('id')
      .single();

    if (importJobError) {
      throw importJobError;
    }

    importJobId = importJob.id;

    const importedRows: { id: string; source_row_number: number }[] = [];
    const importRowInputs = parsedInput.sourceRows.map(row => ({
      workspace_id: workspace.id,
      import_job_id: importJob.id,
      import_file_id: importFile.id,
      source_row_number: row.rowNumber,
      import_kind: row.importKind,
      original_row: toJson(row.originalRow),
      normalized_payload: row.normalizedPayload ? toJson(row.normalizedPayload) : null,
      validation_status: row.validationStatus,
      errors: toJson(row.errors),
    }));

    for (const importRowChunk of chunkArray(importRowInputs, 500)) {
      const { data, error } = await supabase
        .from('import_rows')
        .insert(importRowChunk)
        .select('id, source_row_number');

      if (error) {
        throw error;
      }

      importedRows.push(...(data ?? []));
    }

    const importRowIdByRowNumber = new Map(
      importedRows.map(row => [row.source_row_number, row.id])
    );

    const assetByQuerySymbol = new Map(parsedInput.assets.map(asset => [asset.asset, asset]));
    const securityInputs = new Map<
      string,
      {
        workspace_id: string;
        symbol: string;
        exchange: string | null;
        query_symbol: string;
        display_name: string;
        asset_class: string;
      }
    >();

    [...parsedInput.assets, ...parsedInput.transactions].forEach(item => {
      const querySymbol = item.asset;
      const asset = assetByQuerySymbol.get(querySymbol);
      const { symbol, exchange } = splitQuerySymbol(querySymbol);

      if (!securityInputs.has(querySymbol)) {
        securityInputs.set(querySymbol, {
          workspace_id: workspace.id,
          symbol,
          exchange,
          query_symbol: querySymbol,
          display_name: asset?.displayName ?? symbol,
          asset_class: item.assetType,
        });
      }
    });

    const { data: securities, error: securitiesError } = securityInputs.size
      ? await supabase
          .from('securities')
          .upsert(Array.from(securityInputs.values()), { onConflict: 'workspace_id,query_symbol' })
          .select('id, query_symbol')
      : { data: [], error: null };

    if (securitiesError) {
      throw securitiesError;
    }

    const securityIdByQuerySymbol = new Map((securities ?? []).map(security => [security.query_symbol, security.id]));

    const { error: deleteTransactionsError } = await supabase
      .from('portfolio_transactions')
      .delete()
      .eq('workspace_id', workspace.id);

    if (deleteTransactionsError) {
      throw deleteTransactionsError;
    }

    const { error: deleteHoldingsError } = await supabase
      .from('portfolio_holdings')
      .delete()
      .eq('workspace_id', workspace.id);

    if (deleteHoldingsError) {
      throw deleteHoldingsError;
    }

    if (parsedInput.assets.length > 0) {
      const { error: holdingsError } = await supabase.from('portfolio_holdings').insert(
        parsedInput.assets.map(asset => {
          const securityId = securityIdByQuerySymbol.get(asset.asset);

          if (!securityId) {
            throw new Error(`Missing security record for ${asset.asset}.`);
          }

          return {
            workspace_id: workspace.id,
            import_job_id: importJob.id,
            import_file_id: importFile.id,
            security_id: securityId,
            quantity: asset.quantity,
            average_cost: asset.purchasePrice,
            current_price: asset.currentPrice,
            currency: parsedInput.currency,
            source_row_numbers:
              asset.sourceRowNumbers ??
              parsedInput.transactions
                .filter(transaction => transaction.asset === asset.asset && transaction.sourceRowNumber)
                .map(transaction => transaction.sourceRowNumber as number),
          };
        })
      );

      if (holdingsError) {
        throw holdingsError;
      }
    }

    if (parsedInput.transactions.length > 0) {
      const transactionInputs = parsedInput.transactions.map(transaction => {
          const securityId = securityIdByQuerySymbol.get(transaction.asset);

          if (!securityId) {
            throw new Error(`Missing security record for ${transaction.asset}.`);
          }

          return {
            workspace_id: workspace.id,
            import_job_id: importJob.id,
            import_file_id: importFile.id,
            import_row_id: transaction.sourceRowNumber
              ? importRowIdByRowNumber.get(transaction.sourceRowNumber) ?? null
              : null,
            security_id: securityId,
            side: transaction.type,
            quantity: transaction.quantity,
            unit_price: transaction.price,
            currency: parsedInput.currency,
            executed_at: new Date(transaction.date).toISOString(),
            source_row_number: transaction.sourceRowNumber ?? null,
          };
        });

      for (const transactionChunk of chunkArray(transactionInputs, 500)) {
        const { error: transactionsError } = await supabase.from('portfolio_transactions').insert(transactionChunk);

        if (transactionsError) {
          throw transactionsError;
        }
      }
    }

    const { error: completeJobError } = await supabase
      .from('import_jobs')
      .update({
        status: 'imported',
        finished_at: new Date().toISOString(),
      })
      .eq('id', importJob.id);

    if (completeJobError) {
      throw completeJobError;
    }

    revalidatePath('/dashboard');
    return { ok: true as const, importJobId: importJob.id };
  } catch (error) {
    if (supabase && importJobId) {
      await supabase
        .from('import_jobs')
        .update({
          status: 'failed',
          finished_at: new Date().toISOString(),
          summary: toJson({ error: getErrorMessage(error) }),
        })
        .eq('id', importJobId);
    }

    return { ok: false as const, error: getErrorMessage(error) };
  }
}
