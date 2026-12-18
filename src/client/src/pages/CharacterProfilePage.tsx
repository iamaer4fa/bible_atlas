import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabList, Tab, TabPanels, TabPanel } from '../components/ui/Tabs';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { bibleApi, BiblicalCharacter, CharacterMention, CharacterRelationship, BiblicalEvent } from '../lib/api';

export function CharacterProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const [character, setCharacter] = useState<BiblicalCharacter | null>(null);
  const [mentions, setMentions] = useState<CharacterMention[]>([]);
  const [relationships, setRelationships] = useState<CharacterRelationship[]>([]);
  const [events, setEvents] = useState<BiblicalEvent[]>([]);
  const [genealogy, setGenealogy] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch character data
  useEffect(() => {
    if (!slug) return;

    const loadCharacter = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch character profile
        const charRes = await bibleApi.searchCharacters(slug);
        if (!charRes.data || charRes.data.length === 0) throw new Error('Character not found');
        const characterData = charRes.data[0];
        setCharacter(characterData);

        // Fetch mentions
        const mentionsRes = await bibleApi.getCharacterMentions(characterData.id);
        if (mentionsRes) setMentions(mentionsRes.data || []);

        // Fetch relationships
        const relRes = await bibleApi.getCharacterRelationships(characterData.id);
        if (relRes) setRelationships(relRes.data || []);

        // Fetch events
        const eventsRes = await bibleApi.getCharacterEvents(characterData.id);
        if (eventsRes) setEvents(eventsRes.data || []);

        // Fetch genealogy
        const geneRes = await bibleApi.getCharacterGenealogy(characterData.id);
        if (geneRes) setGenealogy(geneRes.data);
      } catch (err) {
        setError('Failed to load character profile');
      } finally {
        setLoading(false);
      }
    };

    loadCharacter();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !character) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error || 'Character not found'}</p>
        <Link to="/characters">
          <Button variant="outline">Back to Character Directory</Button>
        </Link>
      </div>
    );
  }

  // Transform mentions for display
  const explicitMentions = mentions.map(m => ({
    ref: `${m.verse.book.abbreviation || m.verse.book.name} ${m.verse.chapterNumber}:${m.verse.verseNumber}`,
    text: m.verse.text.substring(0, 100) + (m.verse.text.length > 100 ? '...' : ''),
    type: m.mentionType,
  }));

  // Transform relationships for display
  const displayRelationships = relationships.map(r => {
    const isSource = r.sourceCharacter.id === character.id;
    const otherChar = isSource ? r.targetCharacter : r.sourceCharacter;
    return {
      type: r.relationshipType,
      character: otherChar.canonicalName,
      slug: otherChar.slug,
      description: r.description || '',
      evidence: r.evidences[0]?.verse ? `${r.evidences[0].verse.book.name} ${r.evidences[0].verse.chapterNumber}:${r.evidences[0].verse.verseNumber}` : 'Scripture reference',
    };
  });

  // Transform events for display
  const displayEvents = events.map(e => ({
    name: e.name,
    description: e.description || '',
    ref: `${e.chronologyStart ? e.chronologyStart + ' BC' : 'Unknown date'}`,
  }));

  // Transform genealogy for display
  const descendants = genealogy?.descendants || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <nav className="flex gap-2 text-sm text-stone-500 mb-2" aria-label="Breadcrumb">
            <Link to="/characters" className="hover:text-stone-700">Characters</Link>
            <span>/</span>
            <span className="text-stone-900 font-medium">{character.canonicalName}</span>
          </nav>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-serif font-bold text-stone-900">{character.canonicalName}</h1>
            <Badge variant={character.characterCategory === 'divine' ? 'warning' : character.characterCategory === 'angelic' ? 'success' : 'primary'}>
              {character.characterCategory}
            </Badge>
          </div>
          <p className="text-stone-600 mt-2 max-w-2xl">{character.description || 'No description available.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/relationships/${character.slug}`}>
            <Button variant="outline">Relationship Map</Button>
          </Link>
          <Link to={`/genealogy/${character.slug}`}>
            <Button variant="outline">Genealogy</Button>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={setActiveTab}>
        <TabList>
          <Tab value="overview">Overview</Tab>
          <Tab value="biography">Biblical Biography</Tab>
          <Tab value="mentions">Explicit Mentions ({explicitMentions.length})</Tab>
          <Tab value="relationships">Relationships ({displayRelationships.length})</Tab>
          <Tab value="events">Events ({displayEvents.length})</Tab>
          <Tab value="genealogy">Genealogy</Tab>
        </TabList>

        <TabPanels>
          {/* Overview */}
          <TabPanel value="overview">
            <div className="grid lg:grid-cols-3 gap-6 mt-6">
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-stone-600 whitespace-pre-line">{character.biography || 'No biography available.'}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Key Scripture References</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {explicitMentions.slice(0, 12).map((v: any, i: number) => {
                        // Parse reference like "Genesis 1:26" to navigate to Bible page
                        const match = v.ref.match(/^(.+?)\s+(\d+):(\d+)$/);
                        if (match) {
                          const [, bookName, chapterStr] = match;
                          const chapter = parseInt(chapterStr, 10);
                          // Convert book name to slug
                          const bookSlug = bookName.toLowerCase().replace(/\s+/g, '-');
                          return (
                            <Link
                              key={i}
                              to={`/bible/WEB/${bookSlug}/${chapter}`}
                              className="badge-link"
                            >
                              <Badge variant="outline" className="text-xs cursor-pointer hover:bg-primary-50 hover:text-primary-700">
                                {v.ref}
                              </Badge>
                            </Link>
                          );
                        }
                        return (
                          <Badge key={i} variant="outline" className="text-xs cursor-pointer hover:bg-primary-50 hover:text-primary-700">
                            {v.ref}
                          </Badge>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Link to={`/relationships/${character.slug}`} className="block">
                      <Button variant="outline" className="w-full justify-start">View Relationship Map</Button>
                    </Link>
                    <Link to={`/genealogy/${character.slug}`} className="block">
                      <Button variant="outline" className="w-full justify-start">Explore Genealogy</Button>
                    </Link>
                    <Button variant="secondary" className="w-full justify-start">Compare Translations</Button>
                    <Button variant="secondary" className="w-full justify-start">Export Profile</Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Identity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-stone-500">Canonical Name</span>
                      <span className="font-medium">{character.canonicalName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Category</span>
                      <Badge variant="outline" size="sm">{character.characterCategory}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Mentions</span>
                      <span className="font-medium">{character._count.mentions}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Relationships</span>
                      <span className="font-medium">{character._count.sourceRelationships + character._count.targetRelationships}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabPanel>

          {/* Biography */}
          <TabPanel value="biography">
            <Card className="mt-6">
              <CardContent className="prose prose-stone max-w-none">
                <p className="whitespace-pre-line">{character.biography || 'No biography available.'}</p>
              </CardContent>
            </Card>
          </TabPanel>

          {/* Explicit Mentions */}
          <TabPanel value="mentions">
            <Card className="mt-6">
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-stone-200 text-left text-stone-500">
                        <th className="pb-2 font-medium">Reference</th>
                        <th className="pb-2 font-medium">Verse Text</th>
                        <th className="pb-2 font-medium">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {explicitMentions.map((m: any, i: number) => (
                        <tr key={i} className="border-b border-stone-100 hover:bg-stone-50">
                          <td className="py-2 font-medium text-stone-700">{m.ref}</td>
                          <td className="py-2 text-stone-600 max-w-md truncate">{m.text}</td>
                          <td className="py-2">
                            <Badge variant="outline" size="sm">{m.type.replace('_', ' ')}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabPanel>

          {/* Relationships */}
          <TabPanel value="relationships">
            <Card className="mt-6">
              <CardContent>
                <div className="space-y-4">
                  {displayRelationships.map((r: any, i: number) => (
                    <div key={i} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 bg-stone-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Badge variant="primary">{r.type}</Badge>
                        <Link to={`/characters/${r.slug}`} className="font-medium text-stone-900 hover:text-primary-600">
                          {r.character}
                        </Link>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-stone-600">{r.description}</span>
                        <Badge variant="outline" size="sm">{r.evidence}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabPanel>

          {/* Events */}
          <TabPanel value="events">
            <Card className="mt-6">
              <CardContent>
                <div className="space-y-4">
                  {displayEvents.map((e: any, i: number) => (
                    <div key={i} className="p-4 bg-stone-50 rounded-lg">
                      <h4 className="font-medium text-stone-900">{e.name}</h4>
                      <p className="text-sm text-stone-600 mt-1">{e.description}</p>
                      <Badge variant="outline" size="sm" className="mt-2">{e.ref}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabPanel>

          {/* Genealogy */}
          <TabPanel value="genealogy">
            <Card className="mt-6">
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-medium text-stone-900 mb-3">Spouse</h4>
                  {(() => {
                    const spouseRel = displayRelationships.find(r => r.type === 'spouse');
                    if (spouseRel) {
                      return (
                        <Link to={`/characters/${spouseRel.slug}`} className="inline-block">
                          <Badge variant="primary" className="cursor-pointer hover:bg-primary-600 hover:text-white">
                            {spouseRel.character}
                          </Badge>
                        </Link>
                      );
                    }
                    return <Badge variant="outline">No spouse recorded</Badge>;
                  })()}
                </div>

                <div>
                  <h4 className="font-medium text-stone-900 mb-3">Descendants (Genesis 5 Line)</h4>
                  <div className="space-y-2">
                    {descendants.map((d: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-stone-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" size="sm">Gen {d.generation}</Badge>
                          <Link to={`/characters/${d.slug || d.name.toLowerCase()}`} className="font-medium text-stone-900 hover:text-primary-600">
                            {d.name}
                          </Link>
                        </div>
                        <Badge variant="outline" size="sm">{d.verseRef || ''}</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-200">
                  <Link to={`/genealogy/${character.slug}`}>
                    <Button>Open Full Genealogy Explorer →</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </div>
  );
}