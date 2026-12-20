const API_BASE = (import.meta as any).env?.VITE_API_URL || '';

export async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string; message?: string } | null;
    throw new Error(body?.error || body?.message || `API error: ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export interface BibleTranslation {
  id: string;
  name: string;
  abbreviation: string;
  language: string;
  license: string;
  copyrightNotice: string | null;
  sourceUri: string | null;
  importVersion: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BibleBook {
  id: string;
  translationId: string;
  canonicalOrder: number;
  name: string;
  testament: 'OT' | 'NT';
  chapterCount: number;
  canonProfile: string;
  abbreviation: string | null;
  createdAt: string;
  translation?: BibleTranslation;
}

export interface BibleVerse {
  id: string;
  translationId: string;
  bookId: string;
  chapterNumber: number;
  verseNumber: number;
  text: string;
  formattedHtml: string | null;
  sourceMetadata: any | null;
  createdAt: string;
  book?: BibleBook;
  book_name?: string;
  testament?: string;
  translation_abbreviation?: string;
}

export interface ChapterData {
  book: BibleBook;
  chapter: number;
  verses: BibleVerse[];
  navigation: {
    prevChapter: number | null;
    nextChapter: number | null;
    prevBook?: { id: string; name: string; abbreviation: string; chapterCount: number; slug: string } | null;
    nextBook?: { id: string; name: string; abbreviation: string; chapterCount: number; slug: string } | null;
  };
}

export type StudyResolutionStatus = 'RESOLVED' | 'PENDING' | 'AMBIGUOUS' | 'UNMAPPED';

export interface StudyPassage {
  id: string;
  referenceLabel: string;
  resolutionStatus: StudyResolutionStatus;
  canonProfileId?: string | null;
  canonicalBookId?: string | null;
  versificationSchemeId?: string | null;
  canonicalStartVerseId?: string | null;
  canonicalEndVerseId?: string | null;
  sourceTranslationId?: string;
  sourceBibleBookId: string;
  sourceStartVerseId: string;
  sourceEndVerseId: string;
  chapterNumber: number;
  startVerseNumber: number;
  endVerseNumber: number;
}

export interface StudyNote {
  id: string;
  title: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  notebook: { id: string; name: string } | null;
  tags: { tag: { id: string; name: string } }[];
  passages: { passage: StudyPassage }[];
}

export interface StudyPassageSelection {
  startVerseId: string;
  endVerseId?: string;
}

export interface StudyAnnotation {
  passage: StudyPassage;
  highlights: { id: string; color: string }[];
  bookmarks: { id: string; label: string | null }[];
  notes: Pick<StudyNote, 'id' | 'title' | 'content' | 'updatedAt'>[];
}

export interface StudyHighlight {
  id: string;
  color: string;
  createdAt: string;
  updatedAt: string;
  passage: Pick<StudyPassage, 'id' | 'referenceLabel' | 'resolutionStatus' | 'sourceBibleBookId' | 'sourceStartVerseId' | 'sourceEndVerseId' | 'chapterNumber' | 'startVerseNumber' | 'endVerseNumber'>;
}

export interface StudyBookmark {
  id: string;
  label: string | null;
  createdAt: string;
  passage: StudyHighlight['passage'];
}

export interface StudyNotebook {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  _count?: { notes: number };
}

export interface StudyTag {
  id: string;
  name: string;
  createdAt: string;
}

export interface ReadingProgress {
  id: string;
  sourceTranslationId: string;
  sourceBibleBookId: string;
  lastReadVerseId: string | null;
  canonProfileId: string | null;
  canonicalBookId: string | null;
  versificationSchemeId: string | null;
  chapterNumber: number;
  lastVerseNumber: number | null;
  completedAt: string | null;
  updatedAt: string;
  sourceTranslation?: Pick<BibleTranslation, 'id' | 'abbreviation' | 'name'>;
  sourceBibleBook?: Pick<BibleBook, 'id' | 'name' | 'abbreviation'>;
}

export type PassageMappingStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'DISPUTED' | 'UNMAPPED';

export interface PassageMappingReference {
  id: string;
  name: string;
}

export interface PassageBookMapping {
  id: string;
  status: PassageMappingStatus;
  canonProfileId: string;
  canonicalBookId: string;
  versificationSchemeId: string;
  source: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  canonProfile: PassageMappingReference;
  canonicalBook: PassageMappingReference;
  versificationScheme: PassageMappingReference;
  reviewer: { name: string } | null;
}

export interface PassageMappingBook {
  id: string;
  name: string;
  abbreviation: string | null;
  canonicalOrder: number;
  chapterCount: number;
  translation: Pick<BibleTranslation, 'id' | 'name' | 'abbreviation'>;
  passageMapping: PassageBookMapping | null;
}

export interface PassageMappingProfile {
  id: string;
  name: string;
  books: { canonicalBook: PassageMappingReference }[];
  versificationSchemes: PassageMappingReference[];
}

export interface PassageVerseAlignment {
  id: string;
  status: PassageMappingStatus;
  alignmentType: 'EXACT' | 'COMBINED' | 'PARTIAL';
  source: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  canonicalVerse: { id: string; chapterNumber: number; verseNumber: number };
  reviewer: { name: string } | null;
}

export interface SearchResult {
  data: BibleVerse[];
  meta: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface BiblicalCharacter {
  id: string;
  canonicalName: string;
  slug: string;
  description: string | null;
  characterCategory: string;
  biography: string | null;
  dataStatus: string;
  primaryTranslationId: string | null;
  createdAt: string;
  updatedAt: string;
  aliases: any[];
  primaryTranslation: BibleTranslation | null;
  _count: {
    mentions: number;
    sourceRelationships: number;
    targetRelationships: number;
    eventParticipants: number;
    genealogyParent: number;
    genealogyChild: number;
  };
}

export interface CharacterMention {
  id: string;
  verseId: string;
  surfaceForm: string;
  mentionType: string;
  confidence: number;
  extractionMethod: string;
  reviewStatus: string;
  notes: string | null;
  verse: {
    id: string;
    chapterNumber: number;
    verseNumber: number;
    text: string;
    book: {
      id: string;
      name: string;
      abbreviation: string | null;
    };
  };
}

export interface CharacterRelationship {
  id: string;
  relationshipType: string;
  relationshipDirection: string;
  evidenceStatus: string;
  reviewStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'DISPUTED';
  description: string | null;
  confidence: number;
  sourceCharacter: { id: string; canonicalName: string; slug: string; characterCategory: string };
  targetCharacter: { id: string; canonicalName: string; slug: string; characterCategory: string };
  evidences: {
    id: string;
    supportingNote: string | null;
    verse: {
      id: string;
      chapterNumber: number;
      verseNumber: number;
      book: { id: string; name: string; abbreviation: string | null };
    } | null;
  }[];
}

export interface RelationshipGraphData {
  center: { id: string; canonicalName: string; slug: string; characterCategory: string };
  nodes: { id: string; label: string; type: string; slug: string; central?: boolean }[];
  edges: {
    id: string;
    source: string;
    target: string;
    type: string;
    direction: 'incoming' | 'outgoing';
    evidence: { ref: string; text: string } | null;
  }[];
  stats: { nodeCount: number; edgeCount: number; maxDepth: number };
}

export interface GenealogyTreeData {
  root: { id: string; canonicalName: string; slug: string; characterCategory: string };
  nodes: {
    id: string;
    name: string;
    slug: string;
    type: string;
    generation: number;
    root?: boolean;
  }[];
  edges: {
    id: string;
    source: string;
    target: string;
    type: 'parent' | 'child';
    sourceType: string;
    generation: number;
    verseRef: string | null;
    reviewStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'DISPUTED';
    spouse: { id: string; name: string } | null;
  }[];
  stats: { nodeCount: number; edgeCount: number };
}

export interface BiblicalEvent {
  id: string;
  name: string;
  description: string | null;
  chronologyStart: number | null;
  chronologyEnd: number | null;
  chronologyType: string | null;
  notes: string | null;
  confidence: number;
  role: string;
  evidenceReference: string | null;
}

export interface CharacterGenealogy {
  direction: 'ancestors' | 'descendants';
  sourceType?: string | null;
  ancestors?: { id: string; name: string; slug: string; generation: number; verseRef: string | null }[];
  descendants?: { id: string; name: string; slug: string; generation: number; verseRef: string | null }[];
}

export const bibleApi = {
  // Translations
  getTranslations: () => fetchApi<{ data: BibleTranslation[] }>('/api/translations'),
  getTranslation: (id: string) => fetchApi<{ data: BibleTranslation }>(`/api/translations/${id}`),

  // Books
  getBooks: (params?: { translation?: string; testament?: 'OT' | 'NT' }) => {
    const search = new URLSearchParams();
    if (params?.translation) search.set('translation', params.translation);
    if (params?.testament) search.set('testament', params.testament);
    return fetchApi<{ data: BibleBook[] }>(`/api/books?${search.toString()}`);
  },
  getBook: (id: string) => fetchApi<{ data: BibleBook }>(`/api/books/${id}`),
  getBookBySlug: (translation: string, slug: string) => {
    const search = new URLSearchParams();
    search.set('translation', translation);
    return fetchApi<{ data: BibleBook }>(`/api/books/by-slug/${slug}?${search.toString()}`);
  },

  // Chapters
  getChapter: (bookId: string, chapter: number, translation?: string) => {
    const search = new URLSearchParams();
    if (translation) search.set('translation', translation);
    return fetchApi<{ data: ChapterData }>(`/api/books/${bookId}/chapters/${chapter}?${search.toString()}`);
  },

  // Verses
  getVerse: (id: string, context?: number) => {
    const search = new URLSearchParams();
    if (context) search.set('context', context.toString());
    return fetchApi<{ data: { verse: BibleVerse; context: { before: BibleVerse[]; after: BibleVerse[] } } }>(`/api/verses/${id}?${search.toString()}`);
  },
  getVerseByReference: (book: string, chapter: number, verse: number) => {
    const bookSlug = book.toLowerCase().trim().replace(/[\s.]+/g, '-');
    return fetchApi<{ data: BibleVerse & { book: BibleBook } }>(
      `/api/verses/by-reference/${encodeURIComponent(bookSlug)}/${chapter}/${verse}?translation=WEB`,
    );
  },

  // Search
  searchVerses: (params: { q: string; translation?: string; testament?: 'OT' | 'NT'; book?: string; chapter?: number; limit?: number; offset?: number }) => {
    const search = new URLSearchParams();
    search.set('q', params.q);
    if (params.translation) search.set('translation', params.translation);
    if (params.testament) search.set('testament', params.testament);
    if (params.book) search.set('book', params.book);
    if (params.chapter) search.set('chapter', params.chapter.toString());
    if (params.limit) search.set('limit', params.limit.toString());
    if (params.offset) search.set('offset', params.offset.toString());
    return fetchApi<SearchResult>(`/api/search/verses?${search.toString()}`);
  },

  // Book chapters list
  getBookChapters: (bookId: string) => fetchApi<{ data: { book: BibleBook; chapters: { number: number; verseCount: number }[] } }>(`/api/books/${bookId}/chapters`),

  // Characters
  getCharacters: (params: { limit: number; offset: number }) => {
    const search = new URLSearchParams({
      limit: params.limit.toString(),
      offset: params.offset.toString(),
    });
    return fetchApi<{
      data: BiblicalCharacter[];
      meta: { total: number; limit: number; offset: number; hasMore: boolean };
    }>(`/api/characters?${search.toString()}`);
  },
  getCharacter: (identifier: string) =>
    fetchApi<{ data: BiblicalCharacter }>(`/api/characters/${encodeURIComponent(identifier)}`),
  searchCharacters: (q: string) => fetchApi<{ data: BiblicalCharacter[] }>(`/api/characters/search?q=${encodeURIComponent(q)}`),
  getCharacterMentions: (id: string, params: { limit?: number; offset?: number } = {}) => {
    const search = new URLSearchParams({
      limit: (params.limit ?? 100).toString(),
      offset: (params.offset ?? 0).toString(),
    });
    return fetchApi<{
      data: CharacterMention[];
      meta: { total: number; limit: number; offset: number; hasMore: boolean };
    }>(`/api/characters/${id}/mentions?${search.toString()}`);
  },
  getCharacterRelationships: (id: string) => fetchApi<{ data: CharacterRelationship[] }>(`/api/characters/${id}/relationships`),
  getCharacterEvents: (id: string) => fetchApi<{ data: BiblicalEvent[] }>(`/api/characters/${id}/events`),
  getCharacterGenealogy: (id: string, direction: 'ancestors' | 'descendants' = 'descendants') =>
    fetchApi<{ data: CharacterGenealogy }>(`/api/characters/${id}/genealogy?direction=${direction}`),
  getRelationshipGraph: (params: { center: string; depth: number; types?: string[] }) => {
    const search = new URLSearchParams({
      center: params.center,
      depth: params.depth.toString(),
    });
    if (params.types?.length) search.set('types', params.types.join(','));
    return fetchApi<{ data: RelationshipGraphData }>(`/api/relationships/graph?${search.toString()}`);
  },
  getGenealogySources: (
    characterId: string,
    status: 'verified' | 'unverified' | 'rejected' | 'all' = 'verified',
  ) =>
    fetchApi<{ data: { sourceType: string; edgeCount: number }[] }>(
      `/api/genealogy/sources?characterId=${encodeURIComponent(characterId)}&status=${status}`,
    ),
  getGenealogyTree: (params: {
    root: string;
    source?: string;
    direction: 'ancestors' | 'descendants' | 'both';
    depth: number;
    status?: 'verified' | 'unverified' | 'rejected' | 'all';
  }) => {
    const search = new URLSearchParams({
      root: params.root,
      direction: params.direction,
      depth: params.depth.toString(),
      status: params.status ?? 'verified',
    });
    if (params.source) search.set('source', params.source);
    return fetchApi<{ data: GenealogyTreeData }>(`/api/genealogy/tree?${search.toString()}`);
  },
};

export const authApi = {
  getStatus: () => fetchApi<{ emailDeliveryAvailable: boolean }>('/api/auth/status'),
};

export const userApi = {
  getPreferences: () => fetchApi<{ data: { id: string; preferredTranslationId: string | null; preferredTranslation: { id: string; abbreviation: string; name: string } | null } }>('/api/user/preferences'),
  updatePreferences: (input: { preferredTranslationId: string | null }) =>
    fetchApi<{ data: { id: string; preferredTranslationId: string | null; preferredTranslation: { id: string; abbreviation: string; name: string } | null } }>('/api/user/preferences', {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
};

export const studyApi = {
  exportUrl: () => `${API_BASE}/api/study/export`,
  getAnnotations: (bibleBookId: string, chapterNumber: number) => {
    const search = new URLSearchParams({
      bibleBookId,
      chapterNumber: chapterNumber.toString(),
    });
    return fetchApi<{ data: StudyAnnotation[] }>(`/api/study/annotations?${search}`);
  },
  listNotes: (params: { q?: string; notebookId?: string } = {}) => {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.notebookId) search.set('notebookId', params.notebookId);
    return fetchApi<{ data: StudyNote[] }>(`/api/study/notes?${search}`);
  },
  createNote: (input: {
    title?: string | null;
    content: string;
    notebookId?: string | null;
    tagIds?: string[];
    passages?: StudyPassageSelection[];
  }) => fetchApi<{ data: StudyNote }>('/api/study/notes', {
    method: 'POST',
    body: JSON.stringify(input),
  }),
  updateNote: (id: string, input: Partial<{
    title: string | null;
    content: string;
    notebookId: string | null;
    tagIds: string[];
    passages: StudyPassageSelection[];
  }>) => fetchApi<{ data: StudyNote }>(`/api/study/notes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  }),
  deleteNote: (id: string) => fetchApi<void>(`/api/study/notes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
  listHighlights: () => fetchApi<{ data: StudyHighlight[] }>('/api/study/highlights'),
  createHighlight: (passage: StudyPassageSelection, color: string) =>
    fetchApi<{ data: { id: string; passageId: string; color: string } }>('/api/study/highlights', {
      method: 'POST',
      body: JSON.stringify({ passage, color }),
    }),
  deleteHighlight: (id: string) => fetchApi<void>(`/api/study/highlights/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
  listBookmarks: () => fetchApi<{ data: StudyBookmark[] }>('/api/study/bookmarks'),
  createBookmark: (passage: StudyPassageSelection, label?: string | null) =>
    fetchApi<{ data: { id: string; passageId: string; label: string | null } }>('/api/study/bookmarks', {
      method: 'POST',
      body: JSON.stringify({ passage, label }),
    }),
  deleteBookmark: (id: string) => fetchApi<void>(`/api/study/bookmarks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
  listNotebooks: () => fetchApi<{ data: StudyNotebook[] }>('/api/study/notebooks'),
  createNotebook: (name: string) => fetchApi<{ data: StudyNotebook }>('/api/study/notebooks', {
    method: 'POST',
    body: JSON.stringify({ name }),
  }),
  renameNotebook: (id: string, name: string) =>
    fetchApi<{ data: StudyNotebook }>(`/api/study/notebooks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  deleteNotebook: (id: string) => fetchApi<void>(`/api/study/notebooks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
  listTags: () => fetchApi<{ data: StudyTag[] }>('/api/study/tags'),
  createTag: (name: string) => fetchApi<{ data: StudyTag }>('/api/study/tags', {
    method: 'POST',
    body: JSON.stringify({ name }),
  }),
  deleteTag: (id: string) => fetchApi<void>(`/api/study/tags/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
  getProgress: () => fetchApi<{ data: ReadingProgress[] }>('/api/study/progress'),
  saveProgress: (input: {
    bibleBookId: string;
    chapterNumber: number;
    lastReadVerseId?: string | null;
    completed: boolean;
  }) => fetchApi<{ data: ReadingProgress }>('/api/study/progress', {
    method: 'PUT',
    body: JSON.stringify(input),
  }),
  deleteAccount: (password: string) => fetchApi<void>('/api/auth/account', {
    method: 'DELETE',
    body: JSON.stringify({ confirmation: 'DELETE MY ACCOUNT', password }),
  }),
};

export const passageMappingApi = {
  listBooks: () => fetchApi<{
    data: PassageMappingBook[];
    references: { profiles: PassageMappingProfile[] };
  }>('/api/admin/passage-mappings'),
  updateBook: (bibleBookId: string, input: {
    canonProfileId: string;
    canonicalBookId: string;
    versificationSchemeId: string;
    status: PassageMappingStatus;
    source: string | null;
    reviewNote: string | null;
  }) => fetchApi<{ data: PassageBookMapping }>(
    `/api/admin/passage-mappings/${encodeURIComponent(bibleBookId)}`,
    { method: 'PUT', body: JSON.stringify(input) },
  ),
  listVerses: (bibleBookId: string, chapterNumber: number, canonicalChapterNumber?: number) => {
    const search = new URLSearchParams({
      bibleBookId,
      chapterNumber: chapterNumber.toString(),
    });
    if (canonicalChapterNumber !== undefined) {
      search.set('canonicalChapterNumber', canonicalChapterNumber.toString());
    }
    return fetchApi<{
      data: {
        id: string;
        chapterNumber: number;
        verseNumber: number;
        alignments: PassageVerseAlignment[];
      }[];
      bookMapping: Pick<PassageBookMapping, 'id' | 'status' | 'canonProfileId' | 'canonicalBookId'> | null;
      canonicalChapters: number[];
      canonicalVerses: { id: string; chapterNumber: number; verseNumber: number }[];
    }>(`/api/admin/passage-mappings/verses?${search}`);
  },
  updateVerse: (bibleVerseId: string, input: {
    canonicalVerseId: string;
    status: PassageMappingStatus;
    alignmentType: 'EXACT' | 'COMBINED' | 'PARTIAL';
    source: string | null;
    reviewNote: string | null;
  }) => fetchApi<{ data: PassageVerseAlignment }>(
    `/api/admin/passage-mappings/verses/${encodeURIComponent(bibleVerseId)}`,
    { method: 'PUT', body: JSON.stringify(input) },
  ),
  updateAlignment: (alignmentId: string, input: {
    canonicalVerseId: string;
    status: PassageMappingStatus;
    alignmentType: 'EXACT' | 'COMBINED' | 'PARTIAL';
    source: string | null;
    reviewNote: string | null;
  }) => fetchApi<{ data: PassageVerseAlignment }>(
    `/api/admin/passage-mappings/alignments/${encodeURIComponent(alignmentId)}`,
    { method: 'PUT', body: JSON.stringify(input) },
  ),
};