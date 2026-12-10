import {describe,it,expect} from 'vitest';
import {validatePolishQuotations,normalizedPolishText,type ReviewedPolishQuotation} from '../../src/data/polishQuotation';
// Synthetic fixture: review metadata is test-only, not a rights claim.
const base:ReviewedPolishQuotation={id:'pl-test-one',text:'Zażółć gęślą jaźń! Łódź, źródło i ścieżka.',author:'Fixture',sourceTitle:'Fixture',sourceUrl:'https://example.invalid/',sourceLocation:'Test page',publicationYear:1900,authorDeathYear:1910,reuseBasis:'public-domain-us',reuseNote:'Test only',originalLanguage:'pl',edition:'Test edition',rightsEvidence:'Test only',reviewer:'Test reviewer',reviewedOn:'2026-12-09',status:'APPROVED'};
describe('Polish editorial validation',()=>{
 it('accepts structurally eligible reviewed text and retains diacritics',()=>{
  expect(validatePolishQuotations([base])).toEqual([]);
  expect(normalizedPolishText('Łódź, Lódz!')).toBe('ŁÓDŹLÓDZ');
  expect(normalizedPolishText('z\u0307')).toBe('Ż');
 });
 it('rejects unsupported letters, decomposed text, irregular spacing and short excerpts',()=>{
  for(const text of [base.text+' Q',base.text+' V',base.text+' X',base.text+' é',base.text.normalize('NFD'),base.text.replace(' ','  '),'Łódź',base.text+'\n']){
   expect(validatePolishQuotations([{...base,text}]).some(e=>e.includes('unsuitable'))).toBe(true);
  }
 });
 it('rejects insufficient provenance and invalid review dates',()=>{
  for(const change of [{reviewer:''},{edition:''},{rightsEvidence:''},{sourceUrl:'http://example.invalid'},{publicationYear:1931},{authorDeathYear:1956},{reviewedOn:'2026-02-30'}]){
   expect(validatePolishQuotations([{...base,...change}]).length).toBeGreaterThan(0);
  }
 });
 it('detects near duplicates and exact duplicates after punctuation normalization',()=>{
  const records=[base,{...base,id:'pl-test-two',text:base.text.replace('!','?')},{...base,id:'pl-test-three',text:base.text.replace('ścieżka','ścieżki')}];
  expect(validatePolishQuotations(records).filter(e=>e.includes('potential duplicate')).length).toBeGreaterThanOrEqual(2);
 });
 it('requires 365 entries at the release gate',()=>{
  expect(validatePolishQuotations([base],true)).toContain('Annual catalog must contain exactly 365 records');
 });
});
