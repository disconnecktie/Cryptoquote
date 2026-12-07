import type { Quotation } from './quotation';

/** Preview collection; not a launch-ready annual catalog. */
export const DATASET_VERSION = 'preview-1';
export const QUOTATIONS: readonly Quotation[] = [
  {
    "id": "franklin-001",
    "text": "Early to bed, and early to rise, makes a man healthy, wealthy, and wise",
    "author": "Benjamin Franklin",
    "sourceTitle": "The Way to Wealth",
    "sourceUrl": "https://www.gutenberg.org/files/43855/43855-h/43855-h.htm",
    "sourceLocation": "Father Abraham's speech",
    "publicationYear": 1758,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical English text published before 1931; no modern translation or editorial text included."
  },
  {
    "id": "lincoln-001",
    "text": "government of the people, by the people, for the people, shall not perish from the earth",
    "author": "Abraham Lincoln",
    "sourceTitle": "Gettysburg Address",
    "sourceUrl": "https://www.loc.gov/exhibits/gettysburg-address/ext/trans-nicolay-inscribed.html",
    "sourceLocation": "Closing clause, Lincoln Memorial text",
    "publicationYear": 1863,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical English text published before 1931; no modern translation or editorial text included."
  },
  {
    "id": "congress-001",
    "text": "We hold these truths to be self-evident, that all men are created equal",
    "author": "Continental Congress",
    "sourceTitle": "Declaration of Independence",
    "sourceUrl": "https://www.archives.gov/founding-docs/declaration-transcript",
    "sourceLocation": "Second paragraph, opening clause",
    "publicationYear": 1776,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical English text published before 1931; no modern translation or editorial text included."
  },
  {
    "id": "shakespeare-001",
    "text": "This above all- to thine own self be true",
    "author": "William Shakespeare",
    "sourceTitle": "Hamlet",
    "sourceUrl": "https://www.gutenberg.org/cache/epub/1787/pg1787-images.html",
    "sourceLocation": "Act I, scene III, Polonius",
    "publicationYear": 1603,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical English text published before 1931; no modern translation or editorial text included."
  },
  {
    "id": "thoreau-001",
    "text": "A man is rich in proportion to the number of things which he can afford to let alone.",
    "author": "Henry David Thoreau",
    "sourceTitle": "Walden",
    "sourceUrl": "https://www.gutenberg.org/files/72636/72636-h/72636-h.htm",
    "sourceLocation": "Quoted in Charles Horton Cooley, Social Organization (1909), p. 115",
    "publicationYear": 1854,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical English text published before 1931; no modern translation or editorial text included."
  }
];
