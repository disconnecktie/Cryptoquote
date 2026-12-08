import { describe, expect, it } from 'vitest';
import { QUOTATIONS, DATASET_VERSION, validateQuotations } from '../../src/data';
import { QUOTATIONS as PREVIEW } from '../../src/data/quotes';
const sample = PREVIEW[0]!;
describe('quotation dataset', () => {
  it('validates the active annual catalog structurally', () => {
    expect(DATASET_VERSION).toBe('annual-review-1');
    expect(QUOTATIONS).toHaveLength(365);
    expect(validateQuotations(QUOTATIONS)).toEqual([]);
  });
  it('rejects duplicate IDs and punctuation-only variants', () => {
    expect(validateQuotations([sample, {...sample}])).toContain(sample.id + ': invalid or duplicate ID');
    expect(validateQuotations([sample, {...sample, id:'duplicate', text:sample.text.toUpperCase()+'!'}])).toContain('duplicate: potential duplicate of '+sample.id);
  });
  it('rejects missing metadata and unsupported rights or URLs', () => {
    const errors = validateQuotations([{...sample, author:'', sourceLocation:'', publicationYear:2000, sourceUrl:'http://example.org'}]);
    expect(errors).toContain(sample.id + ': missing author');
    expect(errors).toContain(sample.id + ': missing sourceLocation');
    expect(errors).toContain(sample.id + ': outside initial reuse policy');
    expect(errors).toContain(sample.id + ': invalid HTTPS source URL');
  });
  it('rejects very short and non-ASCII letter puzzles', () => {
    expect(validateQuotations([{...sample, text:'Hello'}])).toContain(sample.id + ': unsuitable puzzle text');
    expect(validateQuotations([{...sample, text:sample.text+' café'}])).toContain(sample.id + ': unsuitable puzzle text');
  });
  it('flags near duplicates', () => {
    expect(validateQuotations([sample,{...sample,id:'near',text:sample.text.replace('makes','make')}])).toContain('near: potential duplicate of '+sample.id);
  });
});
