import * as XLSX from 'xlsx';
import { DataInputFormat, FileDelimiter, Transaction } from '../types/apriori';

export interface ParseOptions {
  delimiter: FileDelimiter;
  format: DataInputFormat;
}

export interface ParseResult {
  transactions: Transaction[];
  fileName: string;
  warnings: string[];
}

function cleanToken(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  return String(raw)
    .replace(/^\uFEFF/, '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

function splitDelimitedLine(line: string, delimiter: FileDelimiter): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map(cleanToken).filter(Boolean);
  }
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      result.push(cleanToken(current));
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(cleanToken(current));
  return result.filter(Boolean);
}

function isLikelyHeaderPair(col1: string, col2: string): boolean {
  const c1 = col1.toLowerCase();
  const c2 = col2.toLowerCase();
  const idHeaders = ['id', 'tx', 'tx_id', 'transaction', 'transaction_id', 'transaccion', 'ticket', 'factura', 'orden', 'pedido'];
  const itemHeaders = ['item', 'items', 'product', 'producto', 'productos', 'articulo', 'sku', 'nombre', 'descripcion'];
  return (
    idHeaders.some((h) => c1 === h || c1.includes(h)) &&
    itemHeaders.some((h) => c2 === h || c2.includes(h))
  );
}

function rowsToTransactions(
  rows: string[][],
  format: DataInputFormat,
  warnings: string[]
): Transaction[] {
  const nonEmptyRows = rows.filter((r) => r.length > 0 && r.some((cell) => cell.length > 0));
  if (nonEmptyRows.length === 0) {
    throw new Error('El archivo no contiene filas válidas para procesar.');
  }

  if (format === 'basket_row') {
    const transactions: Transaction[] = [];
    nonEmptyRows.forEach((cells, idx) => {
      // If a single cell contains comma-separated items inside an Excel cell
      let items = cells;
      if (cells.length === 1 && (cells[0].includes(',') || cells[0].includes(';'))) {
        const sep = cells[0].includes(';') ? ';' : ',';
        items = cells[0].split(sep).map(cleanToken).filter(Boolean);
      }
      const uniqueItems = Array.from(new Set(items.filter(Boolean)));
      if (uniqueItems.length > 0) {
        transactions.push({
          id: `TX-${String(transactions.length + 1).padStart(4, '0')}`,
          items: uniqueItems,
        });
      } else if (idx === 0) {
        warnings.push('Se omitió una fila vacía al inicio del archivo.');
      }
    });
    return transactions;
  }

  // format === 'tx_item_pair'
  const grouped = new Map<string, Set<string>>();
  let startIndex = 0;
  if (nonEmptyRows[0].length >= 2 && isLikelyHeaderPair(nonEmptyRows[0][0], nonEmptyRows[0][1])) {
    startIndex = 1;
  }

  let skippedRows = 0;
  for (let i = startIndex; i < nonEmptyRows.length; i++) {
    const row = nonEmptyRows[i];
    if (row.length < 2) {
      skippedRows++;
      continue;
    }
    const txId = cleanToken(row[0]);
    const item = cleanToken(row[1]);
    if (!txId || !item) {
      skippedRows++;
      continue;
    }
    let set = grouped.get(txId);
    if (!set) {
      set = new Set<string>();
      grouped.set(txId, set);
    }
    set.add(item);
  }

  if (skippedRows > 0) {
    warnings.push(`Se omitieron ${skippedRows} filas sin par (ID + Ítem) completo.`);
  }

  return Array.from(grouped.entries()).map(([id, itemSet]) => ({
    id,
    items: Array.from(itemSet),
  }));
}

function parseJsonContent(text: string, format: DataInputFormat, warnings: string[]): Transaction[] {
  const parsed = JSON.parse(text);

  if (!Array.isArray(parsed)) {
    throw new Error('El archivo JSON debe contener un arreglo raíz de transacciones o registros.');
  }
  if (parsed.length === 0) {
    throw new Error('El arreglo JSON está vacío.');
  }

  const first = parsed[0];

  // Case 1: Array of string arrays [["Leche", "Pan"], ["Pan", "Huevos"]]
  if (Array.isArray(first)) {
    return parsed
      .map((arr, idx) => ({
        id: `TX-${String(idx + 1).padStart(4, '0')}`,
        items: Array.from(new Set((arr as unknown[]).map(cleanToken).filter(Boolean))),
      }))
      .filter((tx) => tx.items.length > 0);
  }

  // Case 2: Array of objects
  if (typeof first === 'object' && first !== null) {
    const keys = Object.keys(first);
    const hasItemsArray =
      'items' in first || 'productos' in first || 'products' in first || 'cesta' in first;

    if (hasItemsArray) {
      return parsed
        .map((obj: Record<string, unknown>, idx) => {
          const rawList =
            obj.items ?? obj.productos ?? obj.products ?? obj.cesta ?? [];
          const rawId = obj.id ?? obj.transaction_id ?? obj.tx_id ?? `TX-${String(idx + 1).padStart(4, '0')}`;
          const list = Array.isArray(rawList)
            ? rawList.map(cleanToken).filter(Boolean)
            : cleanToken(rawList).split(',').map(cleanToken).filter(Boolean);
          return {
            id: cleanToken(rawId),
            items: Array.from(new Set(list)),
          };
        })
        .filter((tx) => tx.items.length > 0);
    }

    // Case 3: Array of { txId, item } objects
    if (keys.length >= 2 || format === 'tx_item_pair') {
      const idKey =
        keys.find((k) => /id|tx|trans|ticket|orden|pedido/i.test(k)) ?? keys[0];
      const itemKey =
        keys.find((k) => k !== idKey && /item|prod|art|sku|name|nombre/i.test(k)) ?? keys[1];

      if (!idKey || !itemKey) {
        throw new Error('No se pudieron identificar las propiedades de ID de transacción e ítem en el JSON.');
      }

      const rows = parsed.map((obj: Record<string, unknown>) => [
        cleanToken(obj[idKey]),
        cleanToken(obj[itemKey]),
      ]);
      return rowsToTransactions(rows, 'tx_item_pair', warnings);
    }
  }

  throw new Error('Formato JSON no reconocido. Usa arreglos de ítems o pares { id, item }.');
}

export async function parseTransactionFile(
  file: File,
  options: ParseOptions
): Promise<ParseResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const warnings: string[] = [];

  if (ext === 'json') {
    const text = await file.text();
    const transactions = parseJsonContent(text, options.format, warnings);
    if (transactions.length === 0) {
      throw new Error('No se encontraron transacciones válidas en el JSON.');
    }
    return { transactions, fileName: file.name, warnings };
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('El libro de Excel no contiene hojas.');
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
    });

    const rows = rawRows.map((row) =>
      row.map(cleanToken).filter((cell) => cell.length > 0)
    );
    const transactions = rowsToTransactions(rows, options.format, warnings);
    if (transactions.length === 0) {
      throw new Error('No se encontraron transacciones válidas en la hoja de Excel.');
    }
    return { transactions, fileName: file.name, warnings };
  }

  if (ext === 'csv' || ext === 'txt') {
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    const rows = lines.map((line) => splitDelimitedLine(line, options.delimiter));
    const transactions = rowsToTransactions(rows, options.format, warnings);
    if (transactions.length === 0) {
      throw new Error('No se encontraron transacciones válidas en el archivo de texto/CSV.');
    }
    return { transactions, fileName: file.name, warnings };
  }

  throw new Error('Formato de archivo no soportado. Utiliza archivos .csv, .txt, .xlsx o .json.');
}
