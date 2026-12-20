import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { authClient } from '../lib/auth-client';
import {
  passageMappingApi,
  PassageMappingBook,
  PassageMappingProfile,
  PassageMappingStatus,
  PassageVerseAlignment,
} from '../lib/api';

type VerseRow = {
  id: string;
  chapterNumber: number;
  verseNumber: number;
  alignments: PassageVerseAlignment[];
};

type CanonicalVerse = { id: string; chapterNumber: number; verseNumber: number };
type AlignmentType = 'EXACT' | 'COMBINED' | 'PARTIAL';

const statusOptions: PassageMappingStatus[] = ['PENDING', 'VERIFIED', 'REJECTED', 'DISPUTED', 'UNMAPPED'];

function inputClass() {
  return 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100';
}

function VerseAlignmentEditor({
  bibleVerseId,
  sourceReference,
  candidates,
  alignment,
  isAdmin,
  onSaved,
}: {
  bibleVerseId: string;
  sourceReference: string;
  candidates: CanonicalVerse[];
  alignment?: PassageVerseAlignment;
  isAdmin: boolean;
  onSaved: (wasCreated: boolean) => Promise<void>;
}) {
  const [canonicalVerseId, setCanonicalVerseId] = useState(alignment?.canonicalVerse.id ?? '');
  const [status, setStatus] = useState<PassageMappingStatus>(alignment?.status ?? 'PENDING');
  const [alignmentType, setAlignmentType] = useState<AlignmentType>(alignment?.alignmentType ?? 'EXACT');
  const [source, setSource] = useState(alignment?.source ?? '');
  const [reviewNote, setReviewNote] = useState(alignment?.reviewNote ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCanonicalVerseId(alignment?.canonicalVerse.id ?? '');
    setStatus(alignment?.status ?? 'PENDING');
    setAlignmentType(alignment?.alignmentType ?? 'EXACT');
    setSource(alignment?.source ?? '');
    setReviewNote(alignment?.reviewNote ?? '');
  }, [alignment?.id, alignment?.canonicalVerse.id, alignment?.status, alignment?.alignmentType, alignment?.source, alignment?.reviewNote]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canonicalVerseId) {
      setError('Select a canonical verse explicitly; equal verse numbers are not assumed to match.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const input = {
        canonicalVerseId,
        status,
        alignmentType,
        source: source.trim() || null,
        reviewNote: reviewNote.trim() || null,
      };
      if (alignment) await passageMappingApi.updateAlignment(alignment.id, input);
      else await passageMappingApi.updateVerse(bibleVerseId, input);
      await onSaved(!alignment);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this alignment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-stone-200 bg-white p-3">
      <p className="text-sm font-medium text-stone-800">
        Source {sourceReference}
        {alignment && (
          <span className="ml-2 text-xs font-normal text-stone-500">
            Current: {alignment.canonicalVerse.chapterNumber}:{alignment.canonicalVerse.verseNumber} · {alignment.status.toLowerCase()}
            {alignment.reviewedAt
              ? ` · reviewed ${new Date(alignment.reviewedAt).toLocaleDateString()}${alignment.reviewer?.name ? ` by ${alignment.reviewer.name}` : ''}`
              : ''}
          </span>
        )}
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-xs font-medium text-stone-600">
          Canonical verse
          <select className={`${inputClass()} mt-1`} value={canonicalVerseId} onChange={(event) => setCanonicalVerseId(event.target.value)} required>
            <option value="">Choose canonical reference</option>
            {candidates.map((verse) => (
              <option key={verse.id} value={verse.id}>{verse.chapterNumber}:{verse.verseNumber}</option>
            ))}
            {alignment && !candidates.some((verse) => verse.id === alignment.canonicalVerse.id) && (
              <option value={alignment.canonicalVerse.id}>
                {alignment.canonicalVerse.chapterNumber}:{alignment.canonicalVerse.verseNumber} (existing)
              </option>
            )}
          </select>
        </label>
        <label className="text-xs font-medium text-stone-600">
          Review status
          <select className={`${inputClass()} mt-1`} value={status} onChange={(event) => setStatus(event.target.value as PassageMappingStatus)}>
            {statusOptions.map((option) => (
              <option key={option} value={option} disabled={option === 'VERIFIED' && !isAdmin}>
                {option.toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-stone-600">
          Alignment type
          <select className={`${inputClass()} mt-1`} value={alignmentType} onChange={(event) => setAlignmentType(event.target.value as AlignmentType)}>
            <option value="EXACT">Exact</option>
            <option value="COMBINED">Combined</option>
            <option value="PARTIAL">Partial</option>
          </select>
        </label>
        <label className="text-xs font-medium text-stone-600">
          Source / evidence
          <input className={`${inputClass()} mt-1`} value={source} maxLength={1000} onChange={(event) => setSource(event.target.value)} placeholder="Reference dataset or source URI" />
        </label>
      </div>
      <label className="block text-xs font-medium text-stone-600">
        Review explanation
        <textarea className={`${inputClass()} mt-1 min-h-16`} value={reviewNote} maxLength={4000} onChange={(event) => setReviewNote(event.target.value)} />
      </label>
      {status === 'VERIFIED' && (
        <p className="text-xs text-amber-800">Verification requires a source and an explanation. Non-exact alignments remain unresolved for automatic equivalence.</p>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={saving} className="rounded-lg bg-primary-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">
        {saving ? 'Saving…' : alignment ? 'Save alignment review' : 'Save alignment candidate'}
      </button>
    </form>
  );
}

export function PassageMappingReview() {
  const { data: session } = authClient.useSession();
  const isAdmin = typeof session?.user === 'object' &&
    session.user !== null &&
    'role' in session.user &&
    session.user.role === 'ADMIN';
  const [books, setBooks] = useState<PassageMappingBook[]>([]);
  const [profiles, setProfiles] = useState<PassageMappingProfile[]>([]);
  const [bookId, setBookId] = useState('');
  const [profileId, setProfileId] = useState('');
  const [canonicalBookId, setCanonicalBookId] = useState('');
  const [schemeId, setSchemeId] = useState('');
  const [status, setStatus] = useState<PassageMappingStatus>('PENDING');
  const [source, setSource] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [sourceChapter, setSourceChapter] = useState('1');
  const [canonicalChapter, setCanonicalChapter] = useState('');
  const [verses, setVerses] = useState<VerseRow[]>([]);
  const [canonicalChapters, setCanonicalChapters] = useState<number[]>([]);
  const [canonicalVerses, setCanonicalVerses] = useState<CanonicalVerse[]>([]);
  const [creatingFor, setCreatingFor] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const selectedBook = books.find((book) => book.id === bookId) ?? null;
  const selectedProfile = profiles.find((profile) => profile.id === profileId) ?? null;
  const selectedCanonicalBook = useMemo(
    () => selectedProfile?.books.find(({ canonicalBook }) => canonicalBook.id === canonicalBookId)?.canonicalBook,
    [selectedProfile, canonicalBookId],
  );

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await passageMappingApi.listBooks();
      setBooks(result.data);
      setProfiles(result.references.profiles);
      setBookId((current) => current || result.data[0]?.id || '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load passage mappings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadBooks(); }, [loadBooks]);

  useEffect(() => {
    const mapping = selectedBook?.passageMapping;
    setProfileId(mapping?.canonProfileId ?? '');
    setCanonicalBookId(mapping?.canonicalBookId ?? '');
    setSchemeId(mapping?.versificationSchemeId ?? '');
    setStatus(mapping?.status ?? 'PENDING');
    setSource(mapping?.source ?? '');
    setReviewNote(mapping?.reviewNote ?? '');
    setSourceChapter('1');
    setCanonicalChapter('');
    setCreatingFor(new Set());
  }, [selectedBook]);

  useEffect(() => {
    if (!bookId || !sourceChapter) {
      setVerses([]);
      setCanonicalChapters([]);
      setCanonicalVerses([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    passageMappingApi.listVerses(
      bookId,
      Number(sourceChapter),
      canonicalChapter ? Number(canonicalChapter) : undefined,
    ).then((result) => {
      if (!active) return;
      setVerses(result.data);
      setCanonicalChapters(result.canonicalChapters);
      setCanonicalVerses(result.canonicalVerses);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not load verse mappings');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [bookId, sourceChapter, canonicalChapter, selectedBook?.passageMapping?.id]);

  const saveBookMapping = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!bookId || !profileId || !canonicalBookId || !schemeId) {
      setError('Select a canon profile, canonical book, and versification scheme.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const result = await passageMappingApi.updateBook(bookId, {
        canonProfileId: profileId,
        canonicalBookId,
        versificationSchemeId: schemeId,
        status,
        source: source.trim() || null,
        reviewNote: reviewNote.trim() || null,
      });
      setBooks((current) => current.map((book) =>
        book.id === bookId ? { ...book, passageMapping: result.data } : book,
      ));
      setNotice('Book mapping saved. Verse equivalences remain unresolved until individually reviewed.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the book mapping');
    } finally {
      setSaving(false);
    }
  };

  const refreshVerseMappings = async (created: boolean, verseId: string) => {
    setError('');
    if (created) {
      setCreatingFor((current) => {
        const next = new Set(current);
        next.delete(verseId);
        return next;
      });
    }
    const result = await passageMappingApi.listVerses(
      bookId,
      Number(sourceChapter),
      canonicalChapter ? Number(canonicalChapter) : undefined,
    );
    setVerses(result.data);
    setCanonicalChapters(result.canonicalChapters);
    setCanonicalVerses(result.canonicalVerses);
    setNotice('Verse alignment saved. A source reference and explanation are retained with the review.');
  };

  const booksByTranslation = useMemo(() => {
    const grouped = new Map<string, PassageMappingBook[]>();
    for (const book of books) {
      const group = grouped.get(book.translation.abbreviation) ?? [];
      group.push(book);
      grouped.set(book.translation.abbreviation, group);
    }
    return [...grouped.entries()];
  }, [books]);

  return (
    <section className="space-y-5">
      <header>
        <h2 className="text-xl font-semibold text-stone-900">Cross-translation passage mapping</h2>
        <p className="mt-1 max-w-4xl text-sm leading-relaxed text-stone-600">
          Map source Bible books and verse references to a canon profile explicitly. No book-order or equal-verse-number matches are assumed. Only administrators can verify; every verified mapping requires a recorded source and review explanation.
        </p>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-800">{notice}</p>}

      <label className="block max-w-2xl text-sm font-medium text-stone-700">
        Source Bible book
        <select className={`${inputClass()} mt-1`} value={bookId} onChange={(event) => setBookId(event.target.value)}>
          <option value="">Select a book</option>
          {booksByTranslation.map(([translation, translationBooks]) => (
            <optgroup key={translation} label={translation}>
              {translationBooks.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.canonicalOrder}. {book.name} — {book.passageMapping?.status.toLowerCase() ?? 'unmapped'}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      {selectedBook && (
        <>
          <form onSubmit={saveBookMapping} className="grid gap-4 rounded-xl border border-stone-200 bg-white p-5 md:grid-cols-2">
            <h3 className="md:col-span-2 text-lg font-semibold text-stone-900">
              {selectedBook.translation.abbreviation} · {selectedBook.name}
            </h3>
            <p className="md:col-span-2 text-xs text-stone-500">
              {selectedBook.passageMapping?.reviewedAt
                ? `Last status review ${new Date(selectedBook.passageMapping.reviewedAt).toLocaleDateString()}${selectedBook.passageMapping.reviewer?.name ? ` by ${selectedBook.passageMapping.reviewer.name}` : ''}.`
                : 'No review decision has been recorded for this book mapping.'}
            </p>
            <label className="text-sm font-medium text-stone-700">
              Canon profile
              <select className={`${inputClass()} mt-1`} value={profileId} onChange={(event) => {
                setProfileId(event.target.value);
                setCanonicalBookId('');
                setSchemeId('');
              }} required>
                <option value="">Select profile</option>
                {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-stone-700">
              Canonical book
              <select className={`${inputClass()} mt-1`} value={canonicalBookId} onChange={(event) => setCanonicalBookId(event.target.value)} required disabled={!selectedProfile}>
                <option value="">Select canonical book</option>
                {selectedProfile?.books.map(({ canonicalBook }) => (
                  <option key={canonicalBook.id} value={canonicalBook.id}>{canonicalBook.name}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-stone-700">
              Versification scheme
              <select className={`${inputClass()} mt-1`} value={schemeId} onChange={(event) => setSchemeId(event.target.value)} required disabled={!selectedProfile}>
                <option value="">Select scheme</option>
                {selectedProfile?.versificationSchemes.map((scheme) => <option key={scheme.id} value={scheme.id}>{scheme.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-stone-700">
              Mapping status
              <select className={`${inputClass()} mt-1`} value={status} onChange={(event) => setStatus(event.target.value as PassageMappingStatus)}>
                {statusOptions.map((option) => (
                  <option key={option} value={option} disabled={option === 'VERIFIED' && !isAdmin}>
                    {option.toLowerCase()}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-stone-700">
              Source / evidence
              <input className={`${inputClass()} mt-1`} value={source} maxLength={1000} onChange={(event) => setSource(event.target.value)} placeholder="Reference dataset or source URI" />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Review explanation
              <textarea className={`${inputClass()} mt-1 min-h-20`} value={reviewNote} maxLength={4000} onChange={(event) => setReviewNote(event.target.value)} />
            </label>
            {status === 'VERIFIED' && (
              <p className="md:col-span-2 text-xs text-amber-800">
                Book verification alone does not establish verse equivalence. Review source verses separately below.
              </p>
            )}
            <div className="md:col-span-2">
              <button type="submit" disabled={saving || loading} className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
                {saving ? 'Saving…' : 'Save book mapping'}
              </button>
            </div>
          </form>

          <section className="space-y-4 rounded-xl border border-stone-200 bg-stone-50 p-5">
            <div>
              <h3 className="text-lg font-semibold text-stone-900">Verse alignments</h3>
              <p className="mt-1 text-sm text-stone-600">
                Each source verse needs an explicit target and review. Exact alignment is the only type used for automatic passage equivalence; combined or partial assertions remain unresolved.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-stone-700">
                Source chapter
                <select className={`${inputClass()} mt-1`} value={sourceChapter} onChange={(event) => setSourceChapter(event.target.value)}>
                  {Array.from({ length: selectedBook.chapterCount }, (_, index) => index + 1).map((chapter) => (
                    <option key={chapter} value={chapter}>{chapter}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-stone-700">
                Canonical chapter for candidates
                <select className={`${inputClass()} mt-1`} value={canonicalChapter} onChange={(event) => setCanonicalChapter(event.target.value)} disabled={!selectedCanonicalBook}>
                  <option value="">Choose chapter (no automatic match)</option>
                  {canonicalChapters.map((chapter) => <option key={chapter} value={chapter}>{chapter}</option>)}
                </select>
              </label>
            </div>

            {selectedBook.passageMapping?.status !== 'VERIFIED' && (
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                Verify the book mapping before verifying any verse alignments. Verse assertions may be drafted while the book mapping is pending.
              </p>
            )}
            {canonicalChapter && canonicalVerses.length === 0 && (
              <p className="text-sm text-stone-600">No canonical verses are available in this chapter. Check the selected canon profile and source data.</p>
            )}
            {loading ? <p className="py-4 text-sm text-stone-500">Loading verse references…</p> : verses.length === 0 ? (
              <p className="py-4 text-sm text-stone-500">No source verses were found for this chapter.</p>
            ) : (
              <div className="space-y-4">
                {verses.map((verse) => (
                  <article key={verse.id} className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
                    {verse.alignments.length > 1 && (
                      <p className="rounded bg-amber-50 p-2 text-xs text-amber-900">
                        This verse has {verse.alignments.length} alignment assertions; the passage resolver will treat it as ambiguous until reviewed.
                      </p>
                    )}
                    {verse.alignments.map((alignment) => (
                      <VerseAlignmentEditor
                        key={alignment.id}
                        bibleVerseId={verse.id}
                        sourceReference={`${selectedBook.abbreviation || selectedBook.name} ${verse.chapterNumber}:${verse.verseNumber}`}
                        candidates={canonicalVerses}
                        alignment={alignment}
                        isAdmin={isAdmin}
                        onSaved={() => refreshVerseMappings(false, verse.id)}
                      />
                    ))}
                    {creatingFor.has(verse.id) ? (
                      <VerseAlignmentEditor
                        key={`new-${verse.id}`}
                        bibleVerseId={verse.id}
                        sourceReference={`${selectedBook.abbreviation || selectedBook.name} ${verse.chapterNumber}:${verse.verseNumber}`}
                        candidates={canonicalVerses}
                        isAdmin={isAdmin}
                        onSaved={(created) => refreshVerseMappings(created, verse.id)}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCreatingFor((current) => new Set(current).add(verse.id))}
                        className="text-sm font-medium text-primary-700 hover:underline"
                      >
                        Add alignment candidate
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
