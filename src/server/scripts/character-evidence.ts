export interface CharacterNameSource {
  id: string;
  canonicalName: string;
  aliases: { alias: string }[];
}

export interface CharacterNameMatch {
  id: string;
  term: string;
  surfaceForm: string;
}

export interface CharacterVerseSource {
  id: string;
  text: string;
  chapterNumber: number;
  verseNumber: number;
  book: { name: string };
}

export interface CharacterOccurrence {
  characterId: string;
  term: string;
  surfaceForm: string;
  verse: CharacterVerseSource;
}

export interface BibleCitation {
  book: string;
  chapter: number;
  verse: number;
}

const BIBLE_BOOK_ALIASES: Record<string, string> = {
  '1 chr': '1 Chronicles', '2 chr': '2 Chronicles', '1 cor': '1 Corinthians',
  '2 cor': '2 Corinthians', '1 kgs': '1 Kings', '2 kgs': '2 Kings',
  '1 pet': '1 Peter', '2 pet': '2 Peter', '1 sam': '1 Samuel', '2 sam': '2 Samuel',
  '1 thess': '1 Thessalonians', '2 thess': '2 Thessalonians', '1 tim': '1 Timothy',
  '2 tim': '2 Timothy', '1 john': '1 John', '2 john': '2 John', '3 john': '3 John',
  '1 pet.': '1 Peter', '2 pet.': '2 Peter', '1 sam.': '1 Samuel', '2 sam.': '2 Samuel',
  gen: 'Genesis', exod: 'Exodus', lev: 'Leviticus', num: 'Numbers', deut: 'Deuteronomy',
  josh: 'Joshua', judg: 'Judges', ruth: 'Ruth', ezra: 'Ezra', neh: 'Nehemiah',
  esth: 'Esther', ps: 'Psalms', psalm: 'Psalms', prov: 'Proverbs', eccl: 'Ecclesiastes',
  song: 'Song of Solomon', isa: 'Isaiah', jer: 'Jeremiah', lam: 'Lamentations',
  ezek: 'Ezekiel', dan: 'Daniel', hos: 'Hosea', obad: 'Obadiah', jon: 'Jonah',
  mic: 'Micah', nah: 'Nahum', hab: 'Habakkuk', zeph: 'Zephaniah', hag: 'Haggai',
  zech: 'Zechariah', mal: 'Malachi', matt: 'Matthew', mark: 'Mark', luke: 'Luke',
  john: 'John', acts: 'Acts', rom: 'Romans', gal: 'Galatians', eph: 'Ephesians',
  phil: 'Philippians', col: 'Colossians', phlm: 'Philemon', heb: 'Hebrews',
  jas: 'James', rev: 'Revelation',
};

const CANONICAL_BOOK_NAMES = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth',
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra',
  'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon',
  'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos',
  'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah',
  'Malachi', 'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians',
  '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians',
  '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon',
  'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude',
  'Revelation',
];
const SINGLE_CHAPTER_BOOKS = new Set(['Obadiah', 'Philemon', '2 John', '3 John', 'Jude']);
const CANONICAL_BOOK_NAME_BY_LOWER = new Map(
  CANONICAL_BOOK_NAMES.map((name) => [name.toLowerCase(), name]),
);

function normalizeName(name: string): string {
  return name.replace(/\s*\([^)]*\)\s*/g, ' ').trim().toLocaleLowerCase();
}

const ambiguousCommonWords = new Set(['on']);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildUniqueCharacterMatchers(characters: CharacterNameSource[]): CharacterNameMatch[] {
  const ownersByTerm = new Map<string, { owners: Set<string>; terms: Set<string> }>();

  for (const character of characters) {
    const terms = [character.canonicalName, ...character.aliases.map(({ alias }) => alias)];
    for (const candidate of terms) {
      const term = normalizeName(candidate);
      if (term.length < 2 || ambiguousCommonWords.has(term)) continue;
      const entry = ownersByTerm.get(term) ?? { owners: new Set<string>(), terms: new Set<string>() };
      entry.owners.add(character.id);
      entry.terms.add(candidate.replace(/\s*\([^)]*\)\s*/g, ' ').trim());
      ownersByTerm.set(term, entry);
    }
  }

  return [...ownersByTerm.entries()]
    .filter(([, entry]) => entry.owners.size === 1)
    .map(([, entry]) => ({
      id: [...entry.owners][0],
      term: [...entry.terms].sort((left, right) => right.length - left.length)[0],
      surfaceForm: '',
    }))
    .sort((left, right) => right.term.length - left.term.length);
}

export function findCharacterOccurrences(
  verse: CharacterVerseSource,
  matchers: CharacterNameMatch[],
): CharacterOccurrence[] {
  const matches = new Map<string, CharacterOccurrence>();

  for (const matcher of matchers) {
    const expression = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(matcher.term)}(?![\\p{L}\\p{N}])`,
      'u',
    );
    const found = expression.exec(verse.text);
    if (!found) continue;

    const current = matches.get(matcher.id);
    if (!current || matcher.term.length > current.term.length) {
      matches.set(matcher.id, {
        characterId: matcher.id,
        term: matcher.term,
        surfaceForm: found[0],
        verse,
      });
    }
  }

  return [...matches.values()];
}

export function extractBibleCitations(text: string): BibleCitation[] {
  const books = [...CANONICAL_BOOK_NAMES, ...Object.keys(BIBLE_BOOK_ALIASES)]
    .sort((left, right) => right.length - left.length)
    .map(escapeRegExp);
  const pattern = new RegExp(
    `\\b(${books.join('|')})\\.?\\s+(\\d+)(?::(\\d+)(?:\\s*[-–—]\\s*(?:(\\d+):)?(\\d+))?|\\s*[-–—]\\s*(\\d+))?`,
    'gi',
  );
  const citations = new Map<string, BibleCitation>();

  for (const match of text.matchAll(pattern)) {
    const [, rawBook, startChapter, startVerse, endChapter, endVerse, chapterEnd] = match;
    const book = BIBLE_BOOK_ALIASES[rawBook.toLowerCase()]
      || CANONICAL_BOOK_NAME_BY_LOWER.get(rawBook.toLowerCase())
      || rawBook;
    if (SINGLE_CHAPTER_BOOKS.has(book) && !startVerse) {
      const start = { book, chapter: 1, verse: Number(startChapter) };
      citations.set(`${start.book}|${start.chapter}|${start.verse}`, start);
      const lastVerse = endVerse || chapterEnd;
      if (lastVerse) {
        const end = { book, chapter: 1, verse: Number(lastVerse) };
        citations.set(`${end.book}|${end.chapter}|${end.verse}`, end);
      }
      continue;
    }

    const start = {
      book,
      chapter: Number(startChapter),
      verse: Number(startVerse || 1),
    };
    citations.set(`${start.book}|${start.chapter}|${start.verse}`, start);

    if (endVerse) {
      const end = {
        book,
        chapter: Number(endChapter || startChapter),
        verse: Number(endVerse),
      };
      citations.set(`${end.book}|${end.chapter}|${end.verse}`, end);
    } else if (chapterEnd) {
      const end = { book, chapter: Number(chapterEnd), verse: 1 };
      citations.set(`${end.book}|${end.chapter}|${end.verse}`, end);
    }
  }

  return [...citations.values()];
}
