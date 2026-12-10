import type {Quotation} from './quotation';
import {POLISH_BETA_CATALOG} from './polish-beta';

// Fixed release order; do not reorder an active schedule.
export const POLISH_ROTATION_EPOCH='2026-12-12';
const additions:Quotation[]=[
  {
    "id": "pl-boy-marzenie-3574ffe4626c176ffc45",
    "text": "Całe heroiczne okresy miłości były oparte na rozdziale miłości i posiadania.",
    "author": "Tadeusz Boy-Żeleński",
    "sourceTitle": "Marzenie i pysk",
    "sourceUrl": "https://pl.wikisource.org/wiki/Marzenie_i_pysk/ca%C5%82o%C5%9B%C4%87",
    "sourceLocation": "pp. 59–60",
    "publicationYear": 1930,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1930 edition; author died 1941. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-orzeszkowa-milosierdzie-48850784195f881101d2",
    "text": "Na szczęście, prawdy moralne posiadają w sobie przymiot niezmierzonej zda się głębi i nieskończonej rozciągliwości.",
    "author": "Eliza Orzeszkowa",
    "sourceTitle": "O wpływie nauki na rozwój miłosierdzia",
    "sourceUrl": "https://pl.wikisource.org/wiki/O_wp%C5%82ywie_nauki_na_rozw%C3%B3j_mi%C5%82osierdzia",
    "sourceLocation": "p. 14",
    "publicationYear": 1876,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1876 edition; author died 1910. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-boy-marzenie-d086b47640778c0d9a82",
    "text": "Pocztówka, telefon, telegram, zwłaszcza zaś przyspieszone tempo życia zabiły list.",
    "author": "Tadeusz Boy-Żeleński",
    "sourceTitle": "Marzenie i pysk",
    "sourceUrl": "https://pl.wikisource.org/wiki/Marzenie_i_pysk/ca%C5%82o%C5%9B%C4%87",
    "sourceLocation": "pp. 161–162",
    "publicationYear": 1930,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1930 edition; author died 1941. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-zeromski-elegie-c8edc8a998534f4de86c",
    "text": "Pisarz zachodu ujmuje życie ludzkie ze spokojem badacza, z przenikliwością odkrywcy i czułością poety.",
    "author": "Stefan Żeromski",
    "sourceTitle": "Elegie i inne pisma literackie i społeczne",
    "sourceUrl": "https://pl.wikisource.org/wiki/Strona:Stefan_%C5%BBeromski_-_Elegie_i_inne_pisma_literackie_i_spo%C5%82eczne.pdf/187",
    "sourceLocation": "Przemówienie o Henryku Sienkiewiczu, scan leaf 187",
    "publicationYear": 1928,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1928 edition; author died 1925. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-boy-marzenie-d2b623d16d3869816836",
    "text": "Z pewnością szlafrok będzie bliższy prawdy od pomnika i lepiej pozwoli nam zrozumieć żywego człowieka.",
    "author": "Tadeusz Boy-Żeleński",
    "sourceTitle": "Marzenie i pysk",
    "sourceUrl": "https://pl.wikisource.org/wiki/Marzenie_i_pysk/ca%C5%82o%C5%9B%C4%87",
    "sourceLocation": "p. 164",
    "publicationYear": 1930,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1930 edition; author died 1941. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-orzeszkowa-milosierdzie-ab7e0d09c44822c1f044",
    "text": "Tu tkliwy marzyciel bez rozumu, tam biegły rachmistrz bez serca.",
    "author": "Eliza Orzeszkowa",
    "sourceTitle": "O wpływie nauki na rozwój miłosierdzia",
    "sourceUrl": "https://pl.wikisource.org/wiki/O_wp%C5%82ywie_nauki_na_rozw%C3%B3j_mi%C5%82osierdzia",
    "sourceLocation": "p. 12",
    "publicationYear": 1876,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1876 edition; author died 1910. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-boy-marzenie-dc50b313e93bbc168a8b-historical-v1",
    "text": "Małżeństwo po wygaśnięciu miłości ma jakiś sens, jakąś użyteczność, ale czem jest romans po wygaśnięciu miłości?",
    "author": "Tadeusz Boy-Żeleński",
    "sourceTitle": "Marzenie i pysk",
    "sourceUrl": "https://pl.wikisource.org/wiki/Marzenie_i_pysk/ca%C5%82o%C5%9B%C4%87",
    "sourceLocation": "p. 68",
    "publicationYear": 1930,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1930 edition; author died 1941. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-zeromski-elegie-5fa11e82ded7d09ec404",
    "text": "W nasze życie nowoczesne, bogate, nieokiełznane, żywiołowe, musi wejść ścisła nauka, jako regulator i kierownik.",
    "author": "Stefan Żeromski",
    "sourceTitle": "Elegie i inne pisma literackie i społeczne",
    "sourceUrl": "https://pl.wikisource.org/wiki/Sprawa_kasy_im._Mianowskiego",
    "sourceLocation": "Sprawa kasy im. Mianowskiego; 1928 collection scan leaf 236",
    "publicationYear": 1928,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1928 edition; author died 1925. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-boy-marzenie-02c0b21e51bfaa953f57-historical-v1",
    "text": "Każde proste słowo, każdy żart brane są za złe i wykładane opacznie, jakgdyby uśmiech nie był bardzo naturalną formą obcowania duchów.",
    "author": "Tadeusz Boy-Żeleński",
    "sourceTitle": "Marzenie i pysk",
    "sourceUrl": "https://pl.wikisource.org/wiki/Marzenie_i_pysk/ca%C5%82o%C5%9B%C4%87",
    "sourceLocation": "p. 164",
    "publicationYear": 1930,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1930 edition; author died 1941. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-orzeszkowa-milosierdzie-3fdf6130bf5704a84abb",
    "text": "Ale — do słodkiej pieśni miłości, słowa wyraźne i silne dobiera rozum, oderwane nuty jej w potężne akordy wiąże — nauka.",
    "author": "Eliza Orzeszkowa",
    "sourceTitle": "O wpływie nauki na rozwój miłosierdzia",
    "sourceUrl": "https://pl.wikisource.org/wiki/O_wp%C5%82ywie_nauki_na_rozw%C3%B3j_mi%C5%82osierdzia",
    "sourceLocation": "pp. 42–43",
    "publicationYear": 1876,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1876 edition; author died 1910. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  },
  {
    "id": "pl-zeromski-elegie-c710674f522cac88ff82",
    "text": "Jedni nie dojrzeli i nie dorośli do wolności w duchu, inni jej nie dowierzają, inni wcale jej nie potrzebują, a są i tacy, którzy jej wcale nie spostrzegli.",
    "author": "Stefan Żeromski",
    "sourceTitle": "Elegie i inne pisma literackie i społeczne",
    "sourceUrl": "https://pl.wikisource.org/wiki/Strona:Stefan_%C5%BBeromski_-_Elegie_i_inne_pisma_literackie_i_spo%C5%82eczne.pdf/327",
    "sourceLocation": "Nullo i jego towarzysze, scan leaf 327",
    "publicationYear": 1928,
    "reuseBasis": "public-domain-us",
    "reuseNote": "Historical original prose, 1928 edition; author died 1925. Exact wording checked against historical transcription; original text only. US/Polish date-based reuse rationale; owner approval required. See docs/polish-rotation-review.md."
  }
];
export const POLISH_ROTATION_CATALOG:readonly Quotation[]=Object.freeze([...additions.map(q=>Object.freeze(q)),...POLISH_BETA_CATALOG]);
