"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.importBible = importBible;
const client_1 = require("@prisma/client");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const https = __importStar(require("https"));
const prisma = new client_1.PrismaClient();
const WEB_DOWNLOAD_URL = 'https://ebible.org/Scriptures/web_usfx.zip';
const DOWNLOAD_DIR = path.join(process.cwd(), 'downloads');
const EXTRACT_DIR = path.join(DOWNLOAD_DIR, 'web_usfx');
async function downloadFile(url, dest) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download: ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => file.close(resolve));
            file.on('error', reject);
        }).on('error', reject);
    });
}
async function extractZip(zipPath, destDir) {
    const AdmZip = (await import('adm-zip')).default;
    const zip = new AdmZip(zipPath);
    zip.extractAllTo(destDir, true);
}
function parseUSFX(content) {
    const lines = content.split('\n');
    let currentBook = { id: '', name: '', chapters: [] };
    let currentChapter = null;
    let currentVerse = null;
    let verseBuffer = [];
    for (const line of lines) {
        const trimmed = line.trim();
        // Book ID
        if (trimmed.startsWith('\\id ')) {
            const parts = trimmed.split(' ');
            currentBook.id = parts[1].toUpperCase();
        }
        // Book name
        else if (trimmed.startsWith('\\h ')) {
            currentBook.name = trimmed.substring(3).trim();
        }
        // Chapter
        else if (trimmed.startsWith('\\c ')) {
            if (currentChapter) {
                if (currentVerse) {
                    currentVerse.text = verseBuffer.join(' ').trim();
                    currentVerse.formatted = verseBuffer.join(' ').trim();
                    currentChapter.verses.push(currentVerse);
                }
                currentBook.chapters.push(currentChapter);
            }
            currentChapter = {
                number: parseInt(trimmed.substring(3).trim(), 10),
                verses: [],
            };
            verseBuffer = [];
        }
        // Verse
        else if (trimmed.startsWith('\\v ')) {
            if (currentVerse) {
                currentVerse.text = verseBuffer.join(' ').trim();
                currentVerse.formatted = verseBuffer.join(' ').trim();
                currentChapter.verses.push(currentVerse);
            }
            const parts = trimmed.substring(3).trim().split(' ', 2);
            currentVerse = {
                number: parseInt(parts[0], 10),
                text: '',
                formatted: '',
            };
            verseBuffer = parts[1] ? [parts[1]] : [];
        }
        // Paragraph, poetry, etc. - add to verse buffer
        else if (trimmed && currentVerse && !trimmed.startsWith('\\')) {
            verseBuffer.push(trimmed);
        }
    }
    // Don't forget the last verse and chapter
    if (currentVerse && currentChapter) {
        currentVerse.text = verseBuffer.join(' ').trim();
        currentVerse.formatted = verseBuffer.join(' ').trim();
        currentChapter.verses.push(currentVerse);
    }
    if (currentChapter) {
        currentBook.chapters.push(currentChapter);
    }
    return currentBook;
}
async function importBible() {
    console.log('📥 Starting Bible import...');
    // Ensure download directory exists
    if (!fs.existsSync(DOWNLOAD_DIR)) {
        fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
    }
    const zipPath = path.join(DOWNLOAD_DIR, 'web_usfx.zip');
    // Download if not exists
    if (!fs.existsSync(zipPath)) {
        console.log('Downloading World English Bible (USFX)...');
        await downloadFile(WEB_DOWNLOAD_URL, zipPath);
        console.log('✅ Download complete');
    }
    else {
        console.log('✅ Using cached download');
    }
    // Extract
    if (!fs.existsSync(EXTRACT_DIR)) {
        console.log('Extracting USFX files...');
        await extractZip(zipPath, EXTRACT_DIR);
        console.log('✅ Extraction complete');
    }
    // Get or create translation
    const translation = await prisma.bibleTranslation.upsert({
        where: { abbreviation: 'WEB' },
        update: { importVersion: new Date().toISOString() },
        create: {
            name: 'World English Bible',
            abbreviation: 'WEB',
            language: 'en',
            license: 'Public Domain',
            copyrightNotice: 'The World English Bible is Public Domain.',
            sourceUri: WEB_DOWNLOAD_URL,
            importVersion: new Date().toISOString(),
        },
    });
    console.log(`📖 Translation: ${translation.name} (${translation.id})`);
    // Parse and import each book
    const files = fs.readdirSync(EXTRACT_DIR).filter(f => f.endsWith('.usfx') || f.endsWith('.USFX'));
    console.log(`📚 Found ${files.length} book files`);
    let totalVerses = 0;
    let totalBooks = 0;
    for (const file of files.sort()) {
        const filePath = path.join(EXTRACT_DIR, file);
        const content = fs.readFileSync(filePath, 'utf-8');
        const bookData = parseUSFX(content);
        if (!bookData.name || bookData.chapters.length === 0) {
            console.log(`⚠️  Skipping ${file}: no valid content`);
            continue;
        }
        // Upsert book
        const book = await prisma.bibleBook.upsert({
            where: {
                translationId_name: {
                    translationId: translation.id,
                    name: bookData.name,
                },
            },
            update: {
                chapterCount: bookData.chapters.length,
            },
            create: {
                translationId: translation.id,
                canonicalOrder: 0, // Will be updated after all books imported
                name: bookData.name,
                testament: getTestament(bookData.id),
                chapterCount: bookData.chapters.length,
                canonProfile: 'protestant',
                abbreviation: bookData.id,
            },
        });
        // Import verses
        let bookVerseCount = 0;
        for (const chapter of bookData.chapters) {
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
                bookVerseCount++;
                totalVerses++;
            }
        }
        totalBooks++;
        console.log(`  ✅ ${bookData.name}: ${bookData.chapters.length} chapters, ${bookVerseCount} verses`);
    }
    // Update canonical order based on standard Protestant order
    const protestantOrder = [
        'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA',
        '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO',
        'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO',
        'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
        'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH',
        'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS',
        '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
    ];
    for (let i = 0; i < protestantOrder.length; i++) {
        const bookId = protestantOrder[i];
        await prisma.bibleBook.updateMany({
            where: { translationId: translation.id, abbreviation: bookId },
            data: { canonicalOrder: i + 1 },
        });
    }
    console.log(`\n🎉 Import complete!`);
    console.log(`   Books: ${totalBooks}`);
    console.log(`   Verses: ${totalVerses}`);
    console.log(`   Translation: ${translation.abbreviation} (${translation.id})`);
}
function getTestament(bookId) {
    const otBooks = [
        'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA',
        '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO',
        'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO',
        'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
    ];
    return otBooks.includes(bookId.toUpperCase()) ? 'OT' : 'NT';
}
// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
    importBible()
        .catch((e) => {
        console.error('❌ Import failed:', e);
        process.exit(1);
    })
        .finally(async () => {
        await prisma.$disconnect();
    });
}
//# sourceMappingURL=import-bible.js.map