/** Ordered, single-code-unit uppercase Latin alphabets; order is a cipher contract. */
export const ENGLISH_ALPHABET = Object.freeze({ id: 'en', letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', normalization: 'none' } as const);
export const POLISH_ALPHABET = Object.freeze({ id: 'pl', letters: 'AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ', normalization: 'NFC' } as const);
export type AlphabetProfile = typeof ENGLISH_ALPHABET | typeof POLISH_ALPHABET;

// NFC composes Polish diacritics without changing the legacy English seed/text contract.
export function normalizeText(text: string, profile: AlphabetProfile): string {
  return profile.normalization === 'NFC' ? text.normalize('NFC') : text;
}

/** Match exact upper/lower symbols only, not unrelated Unicode case-fold aliases. */
export function foldLetter(letter: string, profile: AlphabetProfile): string | undefined {
  if (letter.length !== 1) return undefined;
  const upper = letter.toUpperCase();
  return upper.length === 1 && profile.letters.includes(upper) &&
    (letter === upper || letter === upper.toLowerCase()) ? upper : undefined;
}
