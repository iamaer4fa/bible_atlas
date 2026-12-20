import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { authClient } from '../lib/auth-client';
import {
  bibleApi,
  BibleBook,
  ChapterData,
  BibleTranslation,
  StudyAnnotation,
  studyApi,
} from '../lib/api';

const highlightClasses: Record<string, string> = {
  yellow: 'bg-yellow-100',
  green: 'bg-green-100',
  blue: 'bg-blue-100',
  pink: 'bg-pink-100',
  purple: 'bg-purple-100',
};

export function BibleReadingPage() {
  const { translation, bookSlug, chapter } = useParams<{ translation: string; bookSlug: string; chapter?: string }>();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  
  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [selectedTranslation, setSelectedTranslation] = useState(translation || 'WEB');
  const [book, setBook] = useState<BibleBook | null>(null);
  const [chapterData, setChapterData] = useState<ChapterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<StudyAnnotation[]>([]);
  const [selectedRange, setSelectedRange] = useState<[number, number] | null>(null);
  const [highlightColor, setHighlightColor] = useState('yellow');
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [studyBusy, setStudyBusy] = useState(false);
  const [studyError, setStudyError] = useState('');
  const [studyNotice, setStudyNotice] = useState('');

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

  const refreshAnnotations = useCallback(async () => {
    if (!session?.user || !book || !chapter) {
      setAnnotations([]);
      return;
    }
    const result = await studyApi.getAnnotations(book.id, Number(chapter));
    setAnnotations(result.data);
  }, [book, chapter, session?.user]);

  useEffect(() => {
    let active = true;
    setSelectedRange(null);
    setStudyError('');
    setStudyNotice('');
    if (!session?.user || !book || !chapter) {
      setAnnotations([]);
      return () => { active = false; };
    }
    studyApi.getAnnotations(book.id, Number(chapter))
      .then((result) => { if (active) setAnnotations(result.data); })
      .catch((cause: unknown) => {
        if (active) setStudyError(cause instanceof Error ? cause.message : 'Could not load your annotations');
      });
    return () => { active = false; };
  }, [book, chapter, session?.user]);

  const selectVerse = (verseNumber: number) => {
    setSelectedRange((current) => current
      ? [Math.min(current[0], verseNumber), Math.max(current[1], verseNumber)]
      : [verseNumber, verseNumber]);
  };

  const getSelectedVerseIds = () => {
    if (!chapterData || !selectedRange) return null;
    const selectedVerses = chapterData.verses.filter(
      (verse) => verse.verseNumber >= selectedRange[0] && verse.verseNumber <= selectedRange[1],
    );
    if (selectedVerses.length === 0) return null;
    return {
      startVerseId: selectedVerses[0].id,
      endVerseId: selectedVerses[selectedVerses.length - 1].id,
    };
  };

  const saveHighlight = async () => {
    const passage = getSelectedVerseIds();
    if (!passage) return;
    setStudyBusy(true);
    setStudyError('');
    setStudyNotice('');
    try {
      await studyApi.createHighlight(passage, highlightColor);
      await refreshAnnotations();
      setStudyNotice(`Passage highlighted ${highlightColor}.`);
    } catch (cause) {
      setStudyError(cause instanceof Error ? cause.message : 'Could not save highlight');
    } finally {
      setStudyBusy(false);
    }
  };

  const saveBookmark = async () => {
    const passage = getSelectedVerseIds();
    if (!passage) return;
    setStudyBusy(true);
    setStudyError('');
    setStudyNotice('');
    try {
      await studyApi.createBookmark(passage);
      await refreshAnnotations();
      setStudyNotice('Passage bookmarked.');
    } catch (cause) {
      setStudyError(cause instanceof Error ? cause.message : 'Could not save bookmark');
    } finally {
      setStudyBusy(false);
    }
  };

  const saveNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const passage = getSelectedVerseIds();
    if (!passage || !noteContent.trim()) return;
    setStudyBusy(true);
    setStudyError('');
    setStudyNotice('');
    try {
      await studyApi.createNote({
        title: noteTitle.trim() || null,
        content: noteContent,
        passages: [passage],
      });
      setNoteComposerOpen(false);
      setNoteTitle('');
      setNoteContent('');
      await refreshAnnotations();
      setStudyNotice('Private note saved.');
    } catch (cause) {
      setStudyError(cause instanceof Error ? cause.message : 'Could not save note');
    } finally {
      setStudyBusy(false);
    }
  };

  const markChapterRead = async () => {
    if (!book || !chapterData) return;
    setStudyBusy(true);
    setStudyError('');
    setStudyNotice('');
    try {
      const lastVerse = chapterData.verses[chapterData.verses.length - 1];
      await studyApi.saveProgress({
        bibleBookId: book.id,
        chapterNumber: chapterData.chapter,
        lastReadVerseId: lastVerse?.id ?? null,
        completed: true,
      });
      setStudyNotice(`${book.name} ${chapterData.chapter} marked as read.`);
    } catch (cause) {
      setStudyError(cause instanceof Error ? cause.message : 'Could not save reading progress');
    } finally {
      setStudyBusy(false);
    }
  };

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
  const chapterNotes = [...new Map(
    annotations.flatMap(({ passage, notes }) =>
      notes.map((note) => [note.id, { ...note, referenceLabel: passage.referenceLabel }] as const),
    ),
  ).values()];
  const highlightForVerse = (verseNumber: number) => [...annotations].reverse().find(
    ({ passage, highlights }) =>
      verseNumber >= passage.startVerseNumber &&
      verseNumber <= passage.endVerseNumber &&
      highlights.length > 0,
  )?.highlights[0]?.color;
  const verseHasBookmark = (verseNumber: number) => annotations.some(
    ({ passage, bookmarks }) =>
      verseNumber >= passage.startVerseNumber &&
      verseNumber <= passage.endVerseNumber &&
      bookmarks.length > 0,
  );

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
            {session?.user ? (
              <section className="mb-5 rounded-xl border border-primary-100 bg-primary-50/60 p-4" aria-label="Personal study actions">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-stone-900">My Study</h3>
                    <p className="text-sm text-stone-600">
                      {selectedRange
                        ? `${book.name} ${chapterData.chapter}:${selectedRange[0]}${selectedRange[1] > selectedRange[0] ? `–${selectedRange[1]}` : ''} selected`
                        : 'Select a verse number to add a private note, highlight, or bookmark.'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={studyBusy}
                    onClick={() => void markChapterRead()}
                  >
                    Mark chapter read
                  </Button>
                </div>

                {studyError && <p role="alert" className="mt-3 text-sm text-red-700">{studyError}</p>}
                {studyNotice && <p role="status" className="mt-3 text-sm text-green-800">{studyNotice}</p>}

                {selectedRange && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor="study-highlight-color">Highlight color</label>
                    <select
                      id="study-highlight-color"
                      className="input w-auto"
                      value={highlightColor}
                      onChange={(event) => setHighlightColor(event.target.value)}
                    >
                      <option value="yellow">Yellow</option>
                      <option value="green">Green</option>
                      <option value="blue">Blue</option>
                      <option value="pink">Pink</option>
                      <option value="purple">Purple</option>
                    </select>
                    <Button size="sm" disabled={studyBusy} onClick={() => void saveHighlight()}>Highlight</Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={studyBusy}
                      onClick={() => {
                        setNoteTitle('');
                        setNoteContent('');
                        setNoteComposerOpen(true);
                      }}
                    >
                      Add note
                    </Button>
                    <Button size="sm" variant="outline" disabled={studyBusy} onClick={() => void saveBookmark()}>Bookmark</Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={studyBusy}
                      onClick={() => { setSelectedRange(null); setNoteComposerOpen(false); }}
                    >
                      Clear selection
                    </Button>
                  </div>
                )}

                {noteComposerOpen && selectedRange && (
                  <form onSubmit={saveNote} className="mt-4 space-y-3 rounded-lg border border-stone-200 bg-white p-3">
                    <Input
                      label="Title (optional)"
                      maxLength={200}
                      value={noteTitle}
                      onChange={(event) => setNoteTitle(event.target.value)}
                    />
                    <div>
                      <label className="label" htmlFor="reader-note-content">Note</label>
                      <textarea
                        id="reader-note-content"
                        className="input min-h-28 resize-y"
                        required
                        maxLength={50_000}
                        value={noteContent}
                        onChange={(event) => setNoteContent(event.target.value)}
                      />
                      <p className="mt-1 text-xs text-stone-500">Plain text is private to your account.</p>
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" size="sm" loading={studyBusy}>Save note</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => setNoteComposerOpen(false)}>Cancel</Button>
                    </div>
                  </form>
                )}
              </section>
            ) : (
              <p className="mb-5 rounded-lg bg-stone-100 px-4 py-3 text-sm text-stone-600">
                <Link to="/auth" className="font-medium text-primary-700 hover:underline">Sign in</Link> to keep private study notes and highlights.
              </p>
            )}

            <div className="max-w-none">
              {chapterData.verses.map((verse) => (
                <div
                  key={verse.id} 
                  id={`verse-${verse.verseNumber}`}
                  className={`relative py-1.5 border-b border-stone-100 last:border-0 verse-line flex ${
                    highlightClasses[highlightForVerse(verse.verseNumber) ?? ''] ?? ''
                  } ${
                    selectedRange &&
                    verse.verseNumber >= selectedRange[0] &&
                    verse.verseNumber <= selectedRange[1]
                      ? 'ring-1 ring-primary-300'
                      : ''
                  }`}
                  data-verse-id={verse.id}
                >
                  {session?.user ? (
                    <button
                      type="button"
                      className="w-8 shrink-0 text-right text-stone-500 font-serif text-sm pr-3 select-none leading-relaxed hover:text-primary-700"
                      aria-label={`Select verse ${verse.verseNumber}`}
                      aria-pressed={Boolean(
                        selectedRange &&
                        verse.verseNumber >= selectedRange[0] &&
                        verse.verseNumber <= selectedRange[1],
                      )}
                      onClick={() => selectVerse(verse.verseNumber)}
                    >
                      {verse.verseNumber}
                    </button>
                  ) : (
                    <span className="w-8 shrink-0 text-right text-stone-400 font-serif text-sm pr-3 select-none leading-relaxed">
                      {verse.verseNumber}
                    </span>
                  )}
                  <p className="flex-1 text-stone-800 leading-relaxed select-text min-w-0">
                    {verse.text}
                  </p>
                  {verseHasBookmark(verse.verseNumber) && (
                    <span className="ml-2 text-amber-600" aria-label="Bookmarked passage">★</span>
                  )}
                </div>
              ))}
            </div>

            {chapterNotes.length > 0 && (
              <section className="mt-6 space-y-3" aria-label="Notes for this chapter">
                <h3 className="font-semibold text-stone-900">Your notes</h3>
                {chapterNotes.map((note) => (
                  <article key={note.id} className="rounded-lg border border-stone-200 bg-stone-50 p-4">
                    <p className="text-xs font-medium text-primary-700">{note.referenceLabel}</p>
                    {note.title && <h4 className="mt-1 font-semibold text-stone-900">{note.title}</h4>}
                    <p className="mt-2 whitespace-pre-wrap text-sm text-stone-700">{note.content}</p>
                    <Link to="/study" className="mt-2 inline-block text-xs font-medium text-primary-700 hover:underline">Open My Study</Link>
                  </article>
                ))}
              </section>
            )}
            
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