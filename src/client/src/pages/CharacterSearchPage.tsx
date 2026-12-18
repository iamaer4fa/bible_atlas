import { useEffect, useState, useMemo } from 'react';
import { Card, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Link } from 'react-router-dom';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { bibleApi, BiblicalCharacter } from '../lib/api';

export function CharacterSearchPage() {
  const [query, setQuery] = useState('');
  const [allCharacters, setAllCharacters] = useState<BiblicalCharacter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load all characters on mount
  useEffect(() => {
    const loadAllCharacters = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const pageSize = 100;
        const characters: BiblicalCharacter[] = [];
        let offset = 0;
        let hasMore = true;

        while (hasMore) {
          const response = await bibleApi.getCharacters({ limit: pageSize, offset });
          if (response.meta.hasMore && response.data.length === 0) {
            throw new Error('Character pagination returned no results before completion');
          }
          characters.push(...response.data);
          offset += response.data.length;
          hasMore = response.meta.hasMore;
        }

        setAllCharacters(characters);
      } catch (err) {
        setError('Failed to load characters');
        setAllCharacters([]);
      } finally {
        setLoading(false);
      }
    };

    loadAllCharacters();
  }, []);

  // Filter characters based on search query
  const filteredCharacters = useMemo(() => {
    if (!query.trim()) {
      return allCharacters;
    }
    return allCharacters.filter((character) =>
      character.canonicalName.toLowerCase().includes(query.toLowerCase()) ||
      character.description?.toLowerCase().includes(query.toLowerCase()) ||
      character.slug.toLowerCase().includes(query.toLowerCase())
    );
  }, [query, allCharacters]);

  const categoryColors: Record<string, 'primary' | 'success' | 'warning' | 'danger'> = {
    human: 'primary',
    divine: 'warning',
    angelic: 'success',
    group: 'primary',
    symbolic: 'primary',
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold text-stone-900">Character Directory</h1>
        <p className="text-stone-600 mt-1">Search and explore all identifiable biblical characters ({allCharacters.length} total)</p>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <Input
              type="search"
              placeholder="Search characters by name, description, or slug..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10 w-full"
            />
          </div>
        </CardContent>
      </Card>

      {loading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {error && (
        <div className="text-center py-12 text-red-600">
          <p>{error}</p>
        </div>
      )}

      {/* Character Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredCharacters.map((character) => (
          <Link key={character.id} to={`/characters/${character.slug}`}>
            <Card hover padding="md" className="h-full transition-all hover:shadow-lg">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold text-stone-900">{character.canonicalName}</h3>
                <Badge variant={categoryColors[character.characterCategory] || 'primary'}>
                  {character.characterCategory}
                </Badge>
              </div>
              <p className="text-sm text-stone-600 mb-3 line-clamp-2">{character.description || 'No description available.'}</p>
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>{character._count?.mentions || 0} mentions</span>
                <span className="text-primary-600 font-medium">View Profile →</span>
              </div>
            </Card>
          </Link>
        ))}

        {filteredCharacters.length === 0 && !loading && (
          <div className="col-span-full text-center py-12 text-stone-500">
            <p>No characters found matching your search.</p>
          </div>
        )}
      </div>

      <div className="text-center text-sm text-stone-500 border-t border-stone-200 pt-6">
        <p>
          {filteredCharacters.length} of {allCharacters.length} characters shown
        </p>
        <p className="mt-1">
          Type in the search box above to filter the list.
        </p>
      </div>
    </div>
  );
}