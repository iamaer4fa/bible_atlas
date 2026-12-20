import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Select } from '../components/ui/Select';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { bibleApi, BibleBook, BibleTranslation } from '../lib/api';
import { authClient } from '../lib/auth-client';

const TESTAMENT_ORDER = [
  { key: 'OT', label: 'Old Testament' },
  { key: 'NT', label: 'New Testament' },
];

export function BibleExplorerPage() {
  const { data: session } = authClient.useSession();
  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [books, setBooks] = useState<BibleBook[]>([]);
  const [selectedTranslation, setSelectedTranslation] = useState('');
  const [activeTestament, setActiveTestament] = useState<'OT' | 'NT'>('OT');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load translations on mount, then set default:
  // - Logged in: user's preferred translation
  // - Public: first translation sorted ascending by name
  useEffect(() => {
    bibleApi.getTranslations()
      .then(res => {
        setTranslations(res.data);
        const defaultTranslation = res.data.length > 0 ? res.data[0].abbreviation : '';
        setSelectedTranslation(defaultTranslation);
      })
      .catch(err => {
        console.error('Failed to load translations:', err);
      });
  }, []);

  // Load user preferences when session is available
  useEffect(() => {
    if (!session?.user) return;

    // We need to call the API directly since userApi isn't imported yet in this scope
    // Use fetch with credentials
    fetch(`${(import.meta as any).env?.VITE_API_URL || ''}/api/user/preferences`, {
      credentials: 'include',
    })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.data?.preferredTranslationId) {
          const translation = translations.find(t => t.id === data.data.preferredTranslationId);
          if (translation) {
            setSelectedTranslation(translation.abbreviation);
          }
        }
      })
      .catch(() => {});
  }, [session?.user, translations]);

  // Load books when translation changes
  useEffect(() => {
    if (!selectedTranslation) return;

    const loadBooks = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await bibleApi.getBooks({ translation: selectedTranslation });
        setBooks(data.data);
      } catch (err) {
        setError('Failed to load books');
      } finally {
        setLoading(false);
      }
    };

    loadBooks();
  }, [selectedTranslation]);

  // Filter books by testament and search query
  const filteredBooks = books.filter(book => {
    const matchesTestament = book.testament === activeTestament;
    const matchesSearch = searchQuery === '' || 
      book.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.abbreviation?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTestament && matchesSearch;
  });



  if (loading) {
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
          <Button variant="outline" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-stone-900">Bible Explorer</h1>
          <p className="text-stone-600 mt-1">
            Browse {translations.find(t => t.abbreviation === selectedTranslation)?.name || 'Bible'} — {books.length} books
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Translation Selector */}
          <Select
            value={selectedTranslation}
            onValueChange={setSelectedTranslation}
            options={translations.map(t => ({ value: t.abbreviation, label: `${t.abbreviation} - ${t.name}` }))}
            className="w-64 sm:w-72"
            placeholder="Translation"
          />
        </div>
      </div>

      {/* Testament Tabs */}
      <div className="flex gap-2" role="tablist">
        {TESTAMENT_ORDER.map(({ key, label }) => {
          const count = books.filter(b => b.testament === key).length;
          return (
            <Button
              key={key}
              role="tab"
              aria-selected={activeTestament === key}
              variant={activeTestament === key ? 'primary' : 'outline'}
              onClick={() => setActiveTestament(key as 'OT' | 'NT')}
              className="whitespace-nowrap"
            >
              {label} ({count})
            </Button>
          );
        })}
      </div>

      {/* Search */}
      <div className="max-w-xl">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <Input
            type="search"
            placeholder="Search books by name or abbreviation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10"
          />
        </div>
      </div>

      {/* Books Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredBooks.map((book) => (
          <Link
            key={book.id}
            to={`/bible/${selectedTranslation}/${book.abbreviation?.toLowerCase() || book.name.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <Card
              hover
              className="cursor-pointer transition-all h-full flex flex-col"
            >
              <CardContent className="p-4 flex-1 flex flex-col">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-stone-900">{book.name}</h3>
                    <p className="text-sm text-stone-500">
                      {book.abbreviation} • {book.chapterCount} chapters
                    </p>
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">
                    {book.testament === 'OT' ? 'OT' : 'NT'}
                  </Badge>
                </div>
                <div className="mt-auto pt-2 border-t border-stone-100">
                  <span className="text-xs text-stone-400">Click to read →</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {filteredBooks.length === 0 && (
        <div className="text-center py-12 text-stone-500">
          <p>No books found matching your search.</p>
        </div>
      )}

      {/* Info footer */}
      <div className="text-center text-sm text-stone-500 border-t border-stone-200 pt-6">
        <p>
          {filteredBooks.length} of {books.filter(b => b.testament === activeTestament).length} {activeTestament === 'OT' ? 'Old Testament' : 'New Testament'} books shown
        </p>
        <p className="mt-1">
          Click any book to start reading. Select a translation above to switch editions.
        </p>
      </div>
    </div>
  );
}