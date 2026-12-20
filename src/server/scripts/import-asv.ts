import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';

const prisma = new PrismaClient();

const ASV_DOWNLOAD_URL = 'https://ebible.org/Scriptures/eng-asv_usfx.zip';
const DOWNLOAD_DIR = '/tmp/bible-atlas/downloads';
const EXTRACT_DIR = path.join(DOWNLOAD_DIR, 'eng-asv_usfx');
// Local path where ASV USFX files are already extracted on this machine
const LOCAL_ASV_USFX_FILE = '/home/allanregistos/apps/eng-asv_usfx/eng-asv_usfx.xml';
const USFX_FILE = fs.existsSync(path.join(EXTRACT_DIR, 'eng-asv_usfx.xml'))
  ? path.join(EXTRACT_DIR, 'eng-asv_usfx.xml')
  : fs.existsSync(LOCAL_ASV_USFX_FILE)
    ? LOCAL_ASV_USFX_FILE
    : path.join(EXTRACT_DIR, 'eng-asv_usfx.xml');

const PROTESTANT_ORDER = [
  'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA',
  '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO',
  'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO',
  'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
  'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH',
  'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS',
  '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
];

const PROTESTANT_BOOK_IDS_SET = new Set(PROTESTANT_ORDER);

const BOOK_NAMES: Record<string, string> = {
  GEN: 'Genesis', EXO: 'Exodus', LEV: 'Leviticus', NUM: 'Numbers', DEU: 'Deuteronomy',
  JOS: 'Joshua', JDG: 'Judges', RUT: 'Ruth', '1SA': '1 Samuel', '2SA': '2 Samuel',
  '1KI': '1 Kings', '2KI': '2 Kings', '1CH': '1 Chronicles', '2CH': '2 Chronicles',
  EZR: 'Ezra', NEH: 'Nehemiah', EST: 'Esther', JOB: 'Job', PSA: 'Psalms',
  PRO: 'Proverbs', ECC: 'Ecclesiastes', SNG: 'Song of Solomon', ISA: 'Isaiah',
  JER: 'Jeremiah', LAM: 'Lamentations', EZK: 'Ezekiel', DAN: 'Daniel', HOS: 'Hosea',
  JOL: 'Joel', AMO: 'Amos', OBA: 'Obadiah', JON: 'Jonah', MIC: 'Micah', NAM: 'Nahum',
  HAB: 'Habakkuk', ZEP: 'Zephaniah', HAG: 'Haggai', ZEC: 'Zechariah', MAL: 'Malachi',
  MAT: 'Matthew', MRK: 'Mark', LUK: 'Luke', JHN: 'John', ACT: 'Acts', ROM: 'Romans',
  '1CO': '1 Corinthians', '2CO': '2 Corinthians', GAL: 'Galatians', EPH: 'Ephesians',
  PHP: 'Philippians', COL: 'Colossians', '1TH': '1 Thessalonians', '2TH': '2 Thessalonians',
  '1TI': '1 Timothy', '2TI': '2 Timothy', TIT: 'Titus', PHM: 'Philemon', HEB: 'Hebrews',
  JAS: 'James', '1PE': '1 Peter', '2PE': '2 Peter', '1JN': '1 John', '2JN': '2 John',
  '3JN': '3 John', JUD: 'Jude', REV: 'Revelation',
};

async function downloadFile(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download: ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
      file.on('error', reject);
    }).on('error', reject);
  });
}

async function extractZip(zipPath: string, destDir: string): Promise<void> {
  const AdmZip = (await import('adm-zip')).default;
  const zip = new AdmZip(zipPath);
  zip.extractAllTo(destDir, true);
}

function getTestament(bookId: string): 'OT' | 'NT' {
  const otBooks = [
    'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA',
    '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO',
    'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO',
    'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
  ];
  return otBooks.includes(bookId.toUpperCase()) ? 'OT' : 'NT';
}

/**
 * Parse USFX XML format from eBible.org
 * Structure:
 * <book id="GEN">
 *   <c id="1" />
 *   <p>
 *     <v id="1" bcv="GEN.1.1" />
 *     <w>In</w>
 *     <w>the</w>
 *     <w>beginning</w>
 *     ...
 *   </p>
 *   <v id="2" bcv="GEN.1.2" />
 *   <w>And</w>
 *   <w>the</w>
 *   <w>earth</w>
 *   ...
 * </book>
 */
async function parseBook(bookId: string, xmlContent: string): Promise<{ number: number; verses: { number: number; text: string; formatted: string }[] }[] | null> {
  if (!PROTESTANT_BOOK_IDS_SET.has(bookId)) return null;

  // Find the book's content range
  const bookStartTag = `<book id="${bookId}">`;
  const bookStartPos = xmlContent.indexOf(bookStartTag);
  if (bookStartPos === -1) return null;

  const nextBookStart = xmlContent.indexOf('<book id="', bookStartPos + 1);
  const bookEndPos = nextBookStart === -1 ? xmlContent.length : nextBookStart;
  const bookContent = xmlContent.slice(bookStartPos, bookEndPos);

  // Find all chapter markers and their positions
  const chapterMatches = [...bookContent.matchAll(/<c id="([0-9]+)" \/>/g)];
  if (chapterMatches.length === 0) return null;

  const chapters: { number: number; verses: { number: number; text: string; formatted: string }[] }[] = [];

  for (let i = 0; i < chapterMatches.length; i++) {
    const chapterNum = parseInt(chapterMatches[i][1], 10);
    const chapterStart = chapterMatches[i].index!;
    const chapterEnd = i + 1 < chapterMatches.length ? chapterMatches[i + 1].index! : bookContent.length;
    const chapterContent = bookContent.slice(chapterStart, chapterEnd);

    // Find all verse markers in this chapter
    // Verse format: <v id="1" bcv="GEN.1.1" />
    const verseMatches = [...chapterContent.matchAll(/<v id="([0-9]+)" bcv="[^"]+" \/>/g)];
    
    const verses: { number: number; text: string; formatted: string }[] = [];

    for (let j = 0; j < verseMatches.length; j++) {
      const verseNum = parseInt(verseMatches[j][1], 10);
      const verseStart = verseMatches[j].index!;
      const verseEnd = j + 1 < verseMatches.length ? verseMatches[j + 1].index! : chapterContent.length;
      const verseContent = chapterContent.slice(verseStart, verseEnd);

      // Find the actual verse end marker <ve />
      const veMatch = verseContent.match(/<ve \/>/);
      const verseContentToParse = veMatch ? verseContent.slice(0, veMatch.index!) : verseContent;

      // Extract ALL text content by removing XML tags
      // First, remove footnote tags <f>...</f> completely
      let cleanContent = verseContentToParse.replace(/<f[^>]*>[\s\S]*?<\/f>/g, '');
      // Remove reference tags <ref>...</ref>
      cleanContent = cleanContent.replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '');
      // Remove all other XML tags, keeping their text content
      cleanContent = cleanContent.replace(/<[^>]+>/g, ' ');
      // Decode HTML entities
      cleanContent = cleanContent
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&apos;/g, "'")
        .replace(/&#8220;/g, '"')
        .replace(/&#8221;/g, '"')
        .replace(/&#8216;/g, "'")
        .replace(/&#8217;/g, "'")
        .replace(/&#8211;/g, '–')
        .replace(/&#8212;/g, '—')
        .replace(/&#8230;/g, '…');
      // Normalize whitespace and fix punctuation spacing
      let text = cleanContent.replace(/\s+/g, ' ').trim();
      // Fix spacing around punctuation
      text = text.replace(/\s+([.,;:!?)}\]])/g, '$1');
      text = text.replace(/([(\[{"'])\s+/g, '$1');
      text = text.replace(/“\s+/g, '“');
      text = text.replace(/\s+”/g, '”');
      text = text.replace(/'\s+/g, "'");
      text = text.replace(/\s+'/g, "'");
      
      if (text) {
        verses.push({ number: verseNum, text, formatted: text });
      }
    }

    if (verses.length > 0) {
      chapters.push({ number: chapterNum, verses });
    }
  }

  return chapters.length > 0 ? chapters : null;
}

async function importBible() {
  console.log('📥 Starting Bible import...');

  // Determine if we're using the local pre-extracted file
  const usingLocalFile = USFX_FILE === LOCAL_ASV_USFX_FILE;

  // Ensure download directory exists
  if (!fs.existsSync(DOWNLOAD_DIR)) {
    fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
  }

  const zipPath = path.join(DOWNLOAD_DIR, 'engasv_usfx.zip');

  // Download if not exists and not using local file
  if (!usingLocalFile && !fs.existsSync(zipPath)) {
    console.log('Downloading American Standard Version (USFX)...');
    await downloadFile(ASV_DOWNLOAD_URL, zipPath);
    console.log('✅ Download complete');
  } else if (!usingLocalFile) {
    console.log('✅ Using cached download');
  }

  // Extract if not exists and not using local file
  if (!usingLocalFile && !fs.existsSync(EXTRACT_DIR)) {
    console.log('Extracting USFX files...');
    await extractZip(zipPath, EXTRACT_DIR);
    console.log('✅ Extraction complete');
  } else if (!usingLocalFile) {
    console.log('✅ Using extracted files');
  } else {
    console.log('✅ Using local ASV USFX files');
  }

  // Get or create translation
  const translation = await prisma.bibleTranslation.upsert({
    where: { abbreviation: 'ASV' },
    update: { importVersion: new Date().toISOString() },
    create: {
      name: 'American Standard Version',
      abbreviation: 'ASV',
      language: 'en',
      license: 'Public Domain',
      copyrightNotice: 'The American Standard Version is Public Domain.',
      sourceUri: 'https://www.biblesupersearch.com/wp-json/bss/download-unbound/asv.zip',
      importVersion: new Date().toISOString(),
    },
  });

  console.log(`📖 Translation: ${translation.name} (${translation.id})`);

  // Parse the USFX XML
  console.log('Parsing USFX XML...');
  const xmlContent = fs.readFileSync(USFX_FILE, 'utf-8');
  
  // Find all book IDs in the XML
  const bookIdRegex = /<book id="([A-Z0-9]+)"\>/g;
  const bookIds: string[] = [];
  let match;
  while ((match = bookIdRegex.exec(xmlContent)) !== null) {
    bookIds.push(match[1]);
  }
  
  console.log(`📚 Found ${bookIds.length} books in XML`);

  // Filter to Protestant canon books
  const protestantBookIds = bookIds.filter(id => PROTESTANT_BOOK_IDS_SET.has(id));
  console.log(`📚 Filtered to ${protestantBookIds.length} Protestant canon books`);

  let totalVerses = 0;
  let totalBooks = 0;

  for (const bookId of protestantBookIds) {
    const chapters = await parseBook(bookId, xmlContent);

    if (!chapters || chapters.length === 0) {
      console.log(`⚠️  Skipping ${bookId}: no valid content`);
      continue;
    }

    // Upsert book - use correct canonical order from PROTESTANT_ORDER
    const canonicalOrder = PROTESTANT_ORDER.indexOf(bookId) + 1;
    const book = await prisma.bibleBook.upsert({
      where: {
        translationId_name: {
          translationId: translation.id,
          name: BOOK_NAMES[bookId] || bookId,
        },
      },
      update: {
        chapterCount: chapters.length,
        canonicalOrder,
      },
      create: {
        translationId: translation.id,
        canonicalOrder,
        name: BOOK_NAMES[bookId] || bookId,
        testament: getTestament(bookId),
        chapterCount: chapters.length,
        canonProfile: 'protestant',
        abbreviation: bookId,
      },
    });

    // Import verses
    let bookVerseCount = 0;
    for (const chapter of chapters) {
      for (const verse of chapter.verses) {
        await prisma.bibleVerse.upsert({
          where: {
            translationId_bookId_chapterNumber_verseNumber: {
              translationId: translation.id,
              bookId: book.id,
              chapterNumber: chapter.number,
              verseNumber: verse.number,
            },
          },
          update: {
            text: verse.text,
            formattedHtml: verse.formatted,
          },
          create: {
            translationId: translation.id,
            bookId: book.id,
            chapterNumber: chapter.number,
            verseNumber: verse.number,
            text: verse.text,
            formattedHtml: verse.formatted,
          },
        });
        totalVerses++;
        bookVerseCount++;
      }
    }

    totalBooks++;
    console.log(`  ✅ ${BOOK_NAMES[bookId] || bookId}: ${chapters.length} chapters, ${bookVerseCount} verses`);
  }

  // Update canonical order
  for (let i = 0; i < PROTESTANT_ORDER.length; i++) {
    const bookId = PROTESTANT_ORDER[i];
    await prisma.bibleBook.updateMany({
      where: { translationId: translation.id, abbreviation: bookId },
      data: { canonicalOrder: i + 1 },
    });
  }

  if (totalBooks !== PROTESTANT_ORDER.length || totalVerses < 31_000) {
    throw new Error(
      `Incomplete ASV import: expected ${PROTESTANT_ORDER.length} books and at least 31,000 verses, imported ${totalBooks} books and ${totalVerses} verses`,
    );
  }

  console.log(`\n🎉 ASV import complete!`);
  console.log(`   Books: ${totalBooks}`);
  console.log(`   Verses: ${totalVerses}`);
  console.log(`   Translation: ${translation.abbreviation} (${translation.id})`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  importBible()
    .catch((e) => {
      console.error('❌ ASV import failed:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}