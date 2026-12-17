/**
 * Minimal RFC 4180 CSV parser. Supports quoted fields (needed for team names
 * that contain commas), escaped quotes ("") and CRLF line endings.
 * Returns one object per data row, keyed by the header row, plus the
 * 1-based line number of each row for error messages.
 */
export interface CsvRow {
  line: number;
  values: Record<string, string>;
}

export interface CsvTable {
  header: string[];
  rows: CsvRow[];
}

export function parseCsv(text: string): CsvTable {
  const records: { line: number; fields: string[] }[] = [];
  let field = '';
  let fields: string[] = [];
  let inQuotes = false;
  let line = 1;
  let recordLine = 1;
  const src = text.replace(/^\uFEFF/, '');

  const endRecord = () => {
    fields.push(field);
    field = '';
    // Skip completely empty lines.
    if (!(fields.length === 1 && fields[0].trim() === '')) {
      records.push({ line: recordLine, fields });
    }
    fields = [];
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === '\n') line++;
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === '') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(field);
      field = '';
    } else if (ch === '\r') {
      // ignore, handled by \n
    } else if (ch === '\n') {
      endRecord();
      line++;
      recordLine = line;
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new Error(`unclosed quote starting on line ${recordLine}`);
  if (field !== '' || fields.length > 0) endRecord();

  if (records.length === 0) return { header: [], rows: [] };
  const header = records[0].fields.map((h) => h.trim());
  const rows = records.slice(1).map((r) => {
    if (r.fields.length !== header.length) {
      throw new Error(
        `line ${r.line}: expected ${header.length} columns (${header.join(', ')}), found ${r.fields.length}`,
      );
    }
    const values: Record<string, string> = {};
    header.forEach((h, i) => (values[h] = r.fields[i].trim()));
    return { line: r.line, values };
  });
  return { header, rows };
}
