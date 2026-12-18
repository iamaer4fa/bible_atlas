import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Badge } from '../components/ui/Badge';
import { bibleApi, BibleBook, ChapterData, BibleTranslation } from '../lib/api';

export function BibleReadingPage() {
  const { translation, bookSlug, chapter } = useParams<{ translation: string; bookSlug: string; chapter?: string }>();
  const navigate = useNavigate();
  
  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [selectedTranslation, setSelectedTranslation] = useState(translation || 'WEB');
  const [book, setBook] = useState<BibleBook | null>(null);
  const [chapterData, setChapterData] = useState<ChapterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load translations on mount
  useEffect(() => {
    bibleApi.getTranslations()
      .then(res => setTranslations(res.data))
      .catch(() => {});
  }, []);

  // Load book info when translation or bookSlug changes
  useEffect(() => {
    if (!translation || !bookSlug) return;
    
    const loadBook = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Find book by slug (abbreviation)
        const books = await bibleApi.getBooks({ translation });
        const foundBook = books.data.find(b => 
          b.abbreviation?.toLowerCase() === bookSlug.toLowerCase() ||
          b.name.toLowerCase().replace(/\s+/g, '-') === bookSlug.toLowerCase()
        );
        
        if (!foundBook) {
          setError(`Book "${bookSlug}" not found in ${translation}`);
          return;
        }
        
        setBook(foundBook);
        setSelectedTranslation(translation);
      } catch (err) {
        setError('Failed to load book');
      } finally {
        setLoading(false);
      }
    };
    
    loadBook();
  }, [translation, bookSlug]);

  // Load chapter data when book and chapter change
  useEffect(() => {
    if (!book || !chapter) {
      setChapterData(null);
      return;
    }
    
    const loadChapter = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const chapterNum = parseInt(chapter, 10);
        const data = await bibleApi.getChapter(book.id, chapterNum, selectedTranslation);
        setChapterData(data.data);
      } catch (err) {
        setError('Failed to load chapter');
      } finally {
        setLoading(false);
      }
    };
    
    loadChapter();
  }, [book, chapter, selectedTranslation]);

  useEffect(() => {
    if (!chapterData || !window.location.hash) return;
    const verseElement = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    verseElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [chapterData]);

  // Handle translation change
  const handleTranslationChange = (newTranslation: string) => {
    setSelectedTranslation(newTranslation);
    if (book) {
      navigate(`/bible/${newTranslation}/${bookSlug}${chapter ? `/${chapter}` : ''}`);
    }
  };

  // Handle chapter navigation
  const goToChapter = (ch: number) => {
    if (book) {
      navigate(`/bible/${selectedTranslation}/${bookSlug}/${ch}`);
    }
  };

  const goToPrevChapter = () => {
    if (chapterData?.navigation.prevChapter) {
      goToChapter(chapterData.navigation.prevChapter);
    }
  };

  const goToNextChapter = () => {
    if (chapterData?.navigation.nextChapter) {
      goToChapter(chapterData.navigation.nextChapter);
    }
  };

  // Get list of chapter numbers
  const chapterNumbers = book ? Array.from({ length: book.chapterCount }, (_, i) => i + 1) : [];

  if (loading && !book) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="max-w-3xl mx-auto">
        <CardContent className="py-12 text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button variant="outline" onClick={() => navigate('/bible')}>
            Back to Bible Explorer
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!book) {
    return (
      <Card className="max-w-3xl mx-auto">
        <CardContent className="py-12 text-center">
          <p className="text-stone-500 mb-4">Select a book to start reading</p>
          <Button variant="outline" onClick={() => navigate('/bible')}>
            Back to Bible Explorer
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header with translation selector and navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link 
            to={`/bible/${selectedTranslation}`}
            className="text-stone-500 hover:text-stone-700 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </Link>
          <div>
            <h1 className="text-2xl font-serif font-bold text-stone-900">{book.name}</h1>
            <p className="text-sm text-stone-500">
              {book.testament === 'OT' ? 'Old Testament' : 'New Testament'} • {book.chapterCount} chapters
            </p>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Translation Selector */}
          <Select
            value={selectedTranslation}
            onValueChange={handleTranslationChange}
            options={translations.map(t => ({ value: t.abbreviation, label: `${t.abbreviation} - ${t.name}` }))}
            className="w-full sm:w-56"
            placeholder="Translation"
          />
          
          {/* Chapter Selector */}
          {chapterNumbers.length > 0 && (
            <Select
              value={chapter || ''}
              onValueChange={(ch) => goToChapter(parseInt(ch, 10))}
              options={chapterNumbers.map(n => ({ value: n.toString(), label: n.toString() }))}
              className="w-full sm:w-28"
              placeholder="Chapter"
            />
          )}
        </div>
      </div>

      {/* Book navigation (prev/next book) */}
      <div className="flex items-center justify-between text-sm text-stone-600">
        {chapterData?.navigation.prevBook && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate(`/bible/${selectedTranslation}/${chapterData.navigation.prevBook!.slug}`)}
            className="text-stone-600 hover:text-stone-900"
          >
            ← {chapterData.navigation.prevBook.name}
          </Button>
        )}
        <span className="font-medium text-stone-900">
          {book.name} {chapter ? `Chapter ${chapter}` : ''}
        </span>
        {chapterData?.navigation.nextBook && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate(`/bible/${selectedTranslation}/${chapterData.navigation.nextBook!.slug}`)}
            className="text-stone-600 hover:text-stone-900"
          >
            {chapterData.navigation.nextBook.name} →
          </Button>
        )}
      </div>

      {/* Chapter Content */}
      {chapter && chapterData ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-stone-200 pb-4">
            <div className="flex items-center gap-3">
              {chapterData.navigation.prevBook && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/bible/${selectedTranslation}/${chapterData.navigation.prevBook!.slug}`)}
                  className="text-stone-600 hover:text-stone-900"
                >
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  {chapterData.navigation.prevBook.name}
                </Button>
              )}
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-serif font-bold text-stone-900">
                  {book.name} {chapterData.chapter}
                </h2>
                <Badge variant="outline" className="text-xs">
                  {book.testament === 'OT' ? 'OT' : 'NT'}
                </Badge>
              </div>
              {chapterData.navigation.nextBook && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/bible/${selectedTranslation}/${chapterData.navigation.nextBook!.slug}`)}
                  className="text-stone-600 hover:text-stone-900"
                >
                  {chapterData.navigation.nextBook.name}
                  <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPrevChapter}
                disabled={!chapterData.navigation.prevChapter}
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={goToNextChapter}
                disabled={!chapterData.navigation.nextChapter}
              >
                Next
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Button>
            </div>
          </CardHeader>
          
          <CardContent>
            <div className="max-w-none">
              {chapterData.verses.map((verse) => (
                <div 
                  key={verse.id} 
                  id={`verse-${verse.verseNumber}`}
                  className="relative py-1.5 border-b border-stone-100 last:border-0 verse-line flex"
                  data-verse-id={verse.id}
                >
                  <span className="w-8 shrink-0 text-right text-stone-400 font-serif text-sm pr-3 select-none leading-relaxed">
                    {verse.verseNumber}
                  </span>
                  <p className="flex-1 text-stone-800 leading-relaxed select-text min-w-0">
                    {verse.text}
                  </p>
                </div>
              ))}
            </div>
            
            {/* Chapter actions */}
            <div className="mt-6 pt-4 border-t border-stone-200 flex flex-wrap gap-3">
              <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(
                chapterData.verses.map(v => `${v.verseNumber} ${v.text}`).join('\n')
              )}>
                Copy Chapter
              </Button>
              <Button variant="outline" size="sm" onClick={() => {
                const ref = `${book.name} ${chapterData.chapter}`;
                navigator.clipboard.writeText(ref);
              }}>
                Copy Reference
              </Button>
              <Button variant="outline" size="sm" onClick={() => {
                if (navigator.share) {
                  navigator.share({
                    title: `${book.name} ${chapterData.chapter}`,
                    text: chapterData.verses.map(v => `${v.verseNumber} ${v.text}`).join('\n'),
                  });
                }
              }}>
                Share
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : chapter ? (
        <Card>
          <CardContent className="py-12 text-center">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-stone-500">Loading chapter {chapter}...</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Chapter selection grid when no chapter selected */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Select a Chapter</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2">
                {chapterNumbers.map((ch) => (
                  <Button
                    key={ch}
                    variant="outline"
                    size="sm"
                    onClick={() => goToChapter(ch)}
                    className="h-11 w-11 min-w-[44px] min-h-[44px] p-0 text-sm"
                  >
                    {ch}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Book navigation at bottom */}
          <div className="flex items-center justify-between pt-4 border-t border-stone-200">
            <Button variant="ghost" size="sm" onClick={() => navigate(`/bible/${selectedTranslation}`)}>
              ← Back to Books
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={goToPrevChapter} disabled={!chapterData?.navigation.prevChapter}>
                Previous Chapter
              </Button>
              <Button variant="outline" size="sm" onClick={goToNextChapter} disabled={!chapterData?.navigation.nextChapter}>
                Next Chapter
              </Button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}