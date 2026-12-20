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