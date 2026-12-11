export interface Quotation {
  readonly id: string;
  readonly text: string;
  readonly author: string;
  readonly displayAttribution?: string;
  readonly sourceTitle: string;
  readonly sourceUrl: string;
  readonly sourceLocation: string;
  readonly publicationYear: number;
  readonly reuseBasis: 'public-domain-us';
  readonly reuseNote: string;
}

/** English editorial duplicate heuristic; not suitable for Polish diacritics. */
export function normalizedText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function similar(a: string, b: string): boolean {
  if (a === b) return true;
  const grams = (s: string) => new Set(Array.from({length: Math.max(0, s.length - 3)}, (_, i) => s.slice(i, i + 4)));
  const x = grams(a), y = grams(b);
  const common = [...x].filter(v => y.has(v)).length;
  return common / (x.size + y.size - common || 1) >= 0.8;
}

/** Structural and heuristic checks only; provenance requires human review. */
export function validateQuotations(records: readonly Quotation[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const seen: {id: string; normalized: string}[] = [];
  for (const [index, q] of records.entries()) {
    const label = q.id || 'record-' + index;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(q.id) || ids.has(q.id)) errors.push(label + ': invalid or duplicate ID');
    ids.add(q.id);
    for (const key of ['text','author','sourceTitle','sourceLocation','reuseNote'] as const) {
      if (typeof q[key] !== 'string' || !q[key].trim()) errors.push(label + ': missing ' + key);
    }
    try { const url = new URL(q.sourceUrl); if (url.protocol !== 'https:' || url.username || url.password) throw Error(); }
    catch { errors.push(label + ': invalid HTTPS source URL'); }
    if (!Number.isInteger(q.publicationYear) || q.publicationYear < 1 || q.publicationYear > 1930 || q.reuseBasis !== 'public-domain-us') errors.push(label + ': outside initial reuse policy');
    if (typeof q.text !== 'string') continue;
    const letters = q.text.match(/[A-Za-z]/g) ?? [];
    if (letters.length < 25 || letters.length > 180 || new Set(letters.map(c => c.toUpperCase())).size < 10 ||
        /[^\x20-\x7E\u2018\u2019\u201C\u201D\u2013\u2014]/u.test(q.text)) errors.push(label + ': unsuitable puzzle text');
    const normalized = normalizedText(q.text);
    for (const previous of seen) if (similar(normalized, previous.normalized)) errors.push(label + ': potential duplicate of ' + previous.id);
    seen.push({id: label, normalized});
  }
  return errors;
}
