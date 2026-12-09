/** Minimal CSV/TSV parsing for card import (no dependency). */

/** Split one line, honoring double-quoted fields (CSV style). */
function splitLine(line: string, sep: string): string[] {
  if (sep !== ",") return line.split(sep);
  const out: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === sep) {
      out.push(field);
      field = "";
    } else {
      field += ch;
    }
  }
  out.push(field);
  return out;
}

export interface CsvCard {
  prompt: string;
  answer: string;
}

/**
 * Parse one card per line. Accepts TSV (Anki exports), comma, or semicolon
 * separated rows; only the first two columns are used. Blank lines and rows
 * without both halves are skipped.
 */
export function parseCardLines(text: string): CsvCard[] {
  const cards: CsvCard[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const sep = line.includes("\t") ? "\t" : line.includes(";") ? ";" : ",";
    const fields = splitLine(line, sep);
    if (fields.length < 2) continue;
    const prompt = fields[0].trim();
    const answer = fields[1].trim();
    if (prompt && answer) cards.push({ prompt, answer });
  }
  return cards;
}
