import { Fragment, useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { bibleApi } from '../lib/api';

const BIBLE_BOOKS = [
  '1 Chronicles', '2 Chronicles', '1 Corinthians', '2 Corinthians', '1 Thessalonians',
  '2 Thessalonians', '1 Timothy', '2 Timothy', '1 Peter', '2 Peter', '1 John', '2 John',
  '3 John', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', 'Song of Solomon', 'Genesis',
  'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', 'Ezra',
  'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Isaiah',
  'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel', 'Amos', 'Obadiah',
  'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
  'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', 'Galatians', 'Ephesians',
  'Philippians', 'Colossians', 'Titus', 'Philemon', 'Hebrews', 'James', 'Jude',
  'Revelation',
];

const BOOK_ALIASES: Record<string, string> = {
  gen: 'Genesis', exod: 'Exodus', lev: 'Leviticus', num: 'Numbers', deut: 'Deuteronomy',
  josh: 'Joshua', judg: 'Judges', '1 sam': '1 Samuel', '2 sam': '2 Samuel',
  '1 kgs': '1 Kings', '2 kgs': '2 Kings', '1 chr': '1 Chronicles', '2 chr': '2 Chronicles',
  neh: 'Nehemiah', esth: 'Esther', ps: 'Psalms', psalm: 'Psalms', prov: 'Proverbs',
  eccl: 'Ecclesiastes', song: 'Song of Solomon', isa: 'Isaiah', jer: 'Jeremiah',
  lam: 'Lamentations', ezek: 'Ezekiel', dan: 'Daniel', hos: 'Hosea', obad: 'Obadiah',
  jon: 'Jonah', mic: 'Micah', nah: 'Nahum', hab: 'Habakkuk', zeph: 'Zephaniah',
  hag: 'Haggai', zech: 'Zechariah', mal: 'Malachi', matt: 'Matthew', rom: 'Romans',
  '1 cor': '1 Corinthians', '2 cor': '2 Corinthians', gal: 'Galatians', eph: 'Ephesians',
  phil: 'Philippians', col: 'Colossians', '1 thess': '1 Thessalonians',
  '2 thess': '2 Thessalonians', '1 tim': '1 Timothy', '2 tim': '2 Timothy',
  phlm: 'Philemon', heb: 'Hebrews', jas: 'James', '1 pet': '1 Peter', '2 pet': '2 Peter',
  rev: 'Revelation',
};

function referencePattern() {
  const books = [...BIBLE_BOOKS, ...Object.keys(BOOK_ALIASES)]
    .sort((a, b) => b.length - a.length)
    .map((book) => book.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'));
  return new RegExp(
    `\\b(?:${books.join('|')})\\.?\\s+\\d+(?:\\s*[-–—]\\s*\\d+)?(?::\\d+(?:\\s*[-–—]\\s*\\d+(?::\\d+)?)?)?`,
    'gi',
  );
}

function parseReference(reference: string) {
  const match = reference.trim().match(/^(.+?)\s+(\d+)(?::(\d+))?/);
  if (!match) return null;
  const bookName = match[1].trim().replace(/\.$/, '');

  return {
    book: BOOK_ALIASES[bookName.toLowerCase()] || bookName,
    chapter: Number(match[2]),
    verse: Number(match[3] || 1),
  };
}

export function extractScriptureReferences(text: string): string[] {
  return [...text.matchAll(referencePattern())].map(([reference]) => reference);
}

interface ScriptureReferenceProps {
  reference: string;
  className?: string;
  showTooltip?: boolean;
}

export function ScriptureReference({ reference, className = '', showTooltip = true }: ScriptureReferenceProps) {
  const tooltipId = useId();
  const parsed = parseReference(reference);
  const [isOpen, setIsOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadPreview = () => {
    if (!showTooltip) return;
    setIsOpen(true);
    if (!parsed || preview || previewError || loading) return;

    setLoading(true);
    bibleApi.getVerseByReference(parsed.book, parsed.chapter, parsed.verse)
      .then(({ data }) => setPreview(data.text))
      .catch(() => setPreviewError(true))
      .finally(() => setLoading(false));
  };

  if (!parsed) {
    return <span className={className}>{reference}</span>;
  }

  const bookSlug = parsed.book.toLowerCase().replace(/\s+/g, '-');

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={loadPreview}
      onMouseLeave={() => setIsOpen(false)}
    >
      <Link
        to={`/bible/WEB/${bookSlug}/${parsed.chapter}#verse-${parsed.verse}`}
        className={`text-primary-700 underline decoration-primary-300 underline-offset-2 hover:text-primary-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600 ${className}`}
        aria-describedby={isOpen ? tooltipId : undefined}
        onFocus={loadPreview}
        onBlur={() => setIsOpen(false)}
      >
        {reference}
      </Link>
      {isOpen && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute left-0 top-full z-50 mt-2 w-72 rounded-lg border border-stone-200 bg-white p-3 text-left text-sm font-normal text-stone-700 shadow-xl"
        >
          <span className="mb-1 block font-semibold text-stone-900">{reference}</span>
          {loading && <span>Loading verse preview…</span>}
          {preview && <span>{preview}</span>}
          {previewError && <span>Verse preview unavailable.</span>}
        </span>
      )}
    </span>
  );
}

interface ScriptureTextProps {
  text: string;
  className?: string;
}

export function ScriptureText({ text, className = '' }: ScriptureTextProps) {
  const pattern = referencePattern();
  const matches = [...text.matchAll(pattern)];
  if (matches.length === 0) return <span className={className}>{text}</span>;

  const output: ReactNode[] = [];
  let cursor = 0;
  for (const [index, match] of matches.entries()) {
    const reference = match[0];
    const start = match.index ?? 0;
    if (start > cursor) {
      output.push(
        <Fragment key={`text-${cursor}`}>
          {text.slice(cursor, start)}
        </Fragment>,
      );
    }
    output.push(
      <ScriptureReference key={`${reference}-${index}`} reference={reference} />,
    );
    cursor = start + reference.length;
  }
  if (cursor < text.length) {
    output.push(<Fragment key={`text-${cursor}`}>{text.slice(cursor)}</Fragment>);
  }

  return <span className={className}>{output}</span>;
}
