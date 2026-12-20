import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Tabs, TabList, Tab, TabPanels, TabPanel } from '../components/ui/Tabs';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ScriptureReference, ScriptureText, extractScriptureReferences } from '../components/ScriptureReference';
import {
  bibleApi,
  BiblicalCharacter,
  BiblicalEvent,
  CharacterGenealogy,
  CharacterMention,
  CharacterRelationship,
} from '../lib/api';
import { formatRelationshipType } from '../lib/relationship-labels';

function formatChronology(event: BiblicalEvent): string {
  if (event.chronologyStart === null) return 'No year established';

  const formatYear = (year: number) => `${Math.abs(year)} ${year < 0 ? 'BCE' : 'CE'}`;
  const range = event.chronologyEnd !== null && event.chronologyEnd !== event.chronologyStart
    ? `${formatYear(event.chronologyStart)}–${formatYear(event.chronologyEnd)}`
    : formatYear(event.chronologyStart);

  return event.chronologyType === 'approximate' ? `c. ${range}` : range;
}

export function CharacterProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const [character, setCharacter] = useState<BiblicalCharacter | null>(null);
  const [mentions, setMentions] = useState<CharacterMention[]>([]);
  const [relationships, setRelationships] = useState<CharacterRelationship[]>([]);
  const [events, setEvents] = useState<BiblicalEvent[]>([]);
  const [genealogy, setGenealogy] = useState<CharacterGenealogy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [mentionPage, setMentionPage] = useState(0);

  useEffect(() => {
    if (!slug) return;

    let cancelled = false;
    const loadCharacter = async () => {
      try {
        setLoading(true);
        setError(null);
        setMentionPage(0);
        const characterResponse = await bibleApi.getCharacter(slug);
        const characterData = characterResponse.data;
        if (cancelled) return;
        setCharacter(characterData);

        const [firstMentions, relationshipResponse, eventResponse, ancestorsResponse, descendantsResponse] =
          await Promise.all([
            bibleApi.getCharacterMentions(characterData.id, { limit: 1000 }),
            bibleApi.getCharacterRelationships(characterData.id),
            bibleApi.getCharacterEvents(characterData.id),
            bibleApi.getCharacterGenealogy(characterData.id, 'ancestors'),
            bibleApi.getCharacterGenealogy(characterData.id, 'descendants'),
          ]);

        const allMentions = [...firstMentions.data];
        let offset = firstMentions.meta.offset + firstMentions.data.length;
        while (firstMentions.meta.hasMore && allMentions.length < firstMentions.meta.total) {
          const nextPage = await bibleApi.getCharacterMentions(characterData.id, { limit: 1000, offset });
          allMentions.push(...nextPage.data);
          offset = nextPage.meta.offset + nextPage.data.length;
          if (!nextPage.meta.hasMore) break;
        }

        if (cancelled) return;
        setMentions(allMentions);
        setRelationships(relationshipResponse.data);
        setEvents(eventResponse.data);
        setGenealogy({
          direction: 'descendants',
          sourceType: ancestorsResponse.data.sourceType ?? descendantsResponse.data.sourceType ?? null,
          ancestors: ancestorsResponse.data.ancestors || [],
          descendants: descendantsResponse.data.descendants || [],
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load character profile');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadCharacter();
    return () => {
      cancelled = true;
    };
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

  const explicitMentions = mentions.map((mention) => ({
    id: mention.id,
    ref: `${mention.verse.book.name} ${mention.verse.chapterNumber}:${mention.verse.verseNumber}`,
    text: mention.verse.text,
    type: mention.mentionType,
  }));
  const explicitMentionCount = mentions.filter((mention) => (
    mention.mentionType === 'explicit_name' || mention.mentionType === 'verified_alias'
  )).length;
  const mentionPageSize = 100;
  const mentionPageCount = Math.ceil(explicitMentions.length / mentionPageSize);
  const paginatedMentions = explicitMentions.slice(
    mentionPage * mentionPageSize,
    (mentionPage + 1) * mentionPageSize,
  );
  const displayRelationships = relationships.map((relationship) => {
    const isSource = relationship.sourceCharacter.id === character.id;
    const otherCharacter = isSource ? relationship.targetCharacter : relationship.sourceCharacter;
    const inverseTypes: Record<string, string> = {
      parent: 'child',
      child: 'parent',
      creator: 'created',
      created: 'creator',
      ancestor: 'descendant',
      descendant: 'ancestor',
      reports_to: 'is served by',
    };
    return {
      id: relationship.id,
      type: isSource
        ? relationship.relationshipType
        : inverseTypes[relationship.relationshipType] || relationship.relationshipType,
      character: otherCharacter.canonicalName,
      slug: otherCharacter.slug,
      description: relationship.description || '',
      evidenceRefs: relationship.evidences.map((evidence) => (
        evidence.supportingNote
        || (evidence.verse
          ? `${evidence.verse.book.name} ${evidence.verse.chapterNumber}:${evidence.verse.verseNumber}`
          : '')
      )).filter(Boolean),
    };
  });

  const uniqueEvents = Array.from(
    events.reduce((eventMap, event) => {
      const current = eventMap.get(event.name);
      if (!current || (current.chronologyStart === null && event.chronologyStart !== null)) {
        eventMap.set(event.name, event);
      }
      return eventMap;
    }, new Map<string, BiblicalEvent>()).values(),
  );
  const keyReferences = Array.from(new Set([
    ...explicitMentions.map((mention) => mention.ref),
    ...extractScriptureReferences(character.biography || ''),
  ])).slice(0, 12);
  const ancestors = genealogy?.ancestors || [];
  const descendants = genealogy?.descendants || [];
  const authorityRelationships = displayRelationships.filter((relationship) => relationship.type === 'reports_to');

  return (
    <div className="space-y-6">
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
          {character.description && <p className="text-stone-600 mt-2 max-w-2xl">{character.description}</p>}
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

      <Tabs value={activeTab} onChange={setActiveTab}>
        <TabList>
          <Tab value="overview">Overview</Tab>
          <Tab value="biography">Biblical Biography</Tab>
          <Tab value="mentions">Mentions & Scripture References ({explicitMentionCount})</Tab>
          <Tab value="relationships">Relationships ({displayRelationships.length})</Tab>
          <Tab value="events">Events & Scripture Passages ({uniqueEvents.length})</Tab>
          <Tab value="genealogy">Genealogy</Tab>
        </TabList>

        <TabPanels>
          <TabPanel value="overview">
            <div className="grid lg:grid-cols-3 gap-6 mt-6">
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
                  <CardContent>
                    {character.description
                      ? <ScriptureText text={character.description} className="text-stone-600 whitespace-pre-line" />
                      : <p className="text-stone-500">No summary has been added.</p>}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle>Key Scripture References</CardTitle></CardHeader>
                  <CardContent>
                    {keyReferences.length > 0 ? (
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {keyReferences.map((reference) => (
                          <ScriptureReference key={reference} reference={reference} />
                        ))}
                      </div>
                    ) : (
                      <p className="text-stone-500">No key references have been curated.</p>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-4">
                <Card>
                  <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    <Link to={`/relationships/${character.slug}`} className="block">
                      <Button variant="outline" className="w-full justify-start">View Relationship Map</Button>
                    </Link>
                    <Link to={`/genealogy/${character.slug}`} className="block">
                      <Button variant="outline" className="w-full justify-start">Explore Genealogy</Button>
                    </Link>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle>Identity</CardTitle></CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="text-stone-500">Canonical Name</span>
                      <span className="font-medium text-right">{character.canonicalName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Category</span>
                      <Badge variant="outline" size="sm">{character.characterCategory}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Indexed mentions</span>
                      <span className="font-medium">{explicitMentionCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Relationships</span>
                      <span className="font-medium">{displayRelationships.length}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabPanel>

          <TabPanel value="biography">
            <Card className="mt-6">
              <CardContent className="prose prose-stone max-w-none">
                {character.biography
                  ? <ScriptureText text={character.biography} className="whitespace-pre-line" />
                  : <p className="text-stone-500">No Biblical biography has been added.</p>}
              </CardContent>
            </Card>
          </TabPanel>

          <TabPanel value="mentions">
            <Card className="mt-6">
              <CardContent>
                <p className="mb-4 text-sm text-stone-500">
                  {explicitMentionCount} indexed named mentions and {explicitMentions.length - explicitMentionCount} contextual Scripture references. Named mentions are based on unambiguous WEB text matches and may not be exhaustive.
                </p>
                {explicitMentions.length > 0 ? (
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
                        {paginatedMentions.map((mention) => (
                          <tr key={mention.id} className="border-b border-stone-100 hover:bg-stone-50">
                            <td className="py-2 pr-4 font-medium whitespace-nowrap">
                              <ScriptureReference reference={mention.ref} showTooltip={false} />
                            </td>
                            <td className="py-2 pr-4 text-stone-600 max-w-2xl">{mention.text}</td>
                            <td className="py-2 whitespace-nowrap">
                              <Badge variant="outline" size="sm">{mention.type.replace(/_/g, ' ')}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-stone-600">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={mentionPage === 0}
                        onClick={() => setMentionPage((page) => page - 1)}
                      >
                        Previous
                      </Button>
                      <span>
                        Page {mentionPage + 1} of {mentionPageCount}
                        {' · '}
                        Showing {mentionPage * mentionPageSize + 1}–
                        {Math.min((mentionPage + 1) * mentionPageSize, explicitMentions.length)}
                        {' of '}
                        {explicitMentions.length} references
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={mentionPage + 1 >= mentionPageCount}
                        onClick={() => setMentionPage((page) => page + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-stone-500">No named mentions or contextual Scripture references have been indexed for this character.</p>
                )}
              </CardContent>
            </Card>
          </TabPanel>

          <TabPanel value="relationships">
            <Card className="mt-6">
              <CardContent>
                {displayRelationships.length > 0 ? (
                  <div className="space-y-4">
                    {displayRelationships.map((relationship) => (
                      <div key={relationship.id} className="p-4 bg-stone-50 rounded-lg">
                        <div className="flex flex-wrap items-center gap-3">
                          <Badge variant="primary">{formatRelationshipType(relationship.type)}</Badge>
                          <Link to={`/characters/${relationship.slug}`} className="font-medium text-stone-900 hover:text-primary-600">
                            {relationship.character}
                          </Link>
                        </div>
                        {relationship.description && <p className="mt-2 text-sm text-stone-600">{relationship.description}</p>}
                        {relationship.evidenceRefs.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                            {relationship.evidenceRefs.map((reference, index) => (
                              <ScriptureText key={`${relationship.id}-${index}`} text={reference} />
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-stone-500">No verse evidence has been attached.</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-stone-500">No verified relationships are recorded for this character.</p>
                )}
              </CardContent>
            </Card>
          </TabPanel>

          <TabPanel value="events">
            <Card className="mt-6">
              <CardContent>
                {uniqueEvents.length > 0 ? (
                  <div className="space-y-4">
                    {uniqueEvents.map((event) => (
                      <div key={event.id} className="p-4 bg-stone-50 rounded-lg">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h4 className="font-medium text-stone-900">{event.name}</h4>
                          <Badge variant="outline" size="sm">{formatChronology(event)}</Badge>
                        </div>
                        {event.description && <p className="text-sm text-stone-600 mt-1">{event.description}</p>}
                        {event.notes && <p className="text-xs text-stone-500 mt-1">{event.notes}</p>}
                        {event.evidenceReference ? (
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                            <ScriptureText text={event.evidenceReference} />
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-stone-500">No verse reference has been attached.</p>
                        )}
                        {event.role && <p className="mt-2 text-xs text-stone-500">Role: {event.role.replace(/_/g, ' ')}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-stone-500">No events are recorded for this character.</p>
                )}
              </CardContent>
            </Card>
          </TabPanel>

          <TabPanel value="genealogy">
            <Card className="mt-6">
              <CardContent className="space-y-6">
                {genealogy?.sourceType && (
                  <p className="text-sm text-stone-500">
                    Showing verified relationships from {genealogy.sourceType.replace(/_/g, ' ')}.
                  </p>
                )}
                {authorityRelationships.length > 0 && (
                  <section>
                    <h4 className="font-medium text-stone-900 mb-3">Heavenly authority and service</h4>
                    <p className="mb-3 text-sm text-stone-500">
                      This records service or authority, not biological ancestry.
                    </p>
                    {authorityRelationships.map((relationship) => (
                      <div key={relationship.id} className="p-3 bg-stone-50 rounded-lg">
                        <Link to={`/characters/${relationship.slug}`} className="font-medium text-stone-900 hover:text-primary-600">
                          {relationship.character}
                        </Link>
                        {relationship.evidenceRefs.map((reference, index) => (
                          <span key={`${relationship.id}-${index}`} className="ml-3 text-sm">
                            <ScriptureText text={reference} />
                          </span>
                        ))}
                      </div>
                    ))}
                  </section>
                )}

                <section>
                  <h4 className="font-medium text-stone-900 mb-3">Spouse</h4>
                  {(() => {
                    const spouse = displayRelationships.find((relationship) => relationship.type === 'spouse');
                    return spouse
                      ? <Link to={`/characters/${spouse.slug}`} className="font-medium text-primary-700 hover:underline">{spouse.character}</Link>
                      : <span className="text-sm text-stone-500">No spouse recorded.</span>;
                  })()}
                </section>

                <section>
                  <h4 className="font-medium text-stone-900 mb-3">Ancestors</h4>
                  {ancestors.length > 0 ? (
                    <div className="space-y-2">
                      {ancestors.map((ancestor) => (
                        <div key={`${ancestor.id}-${ancestor.generation}`} className="flex flex-wrap items-center gap-3 p-3 bg-stone-50 rounded-lg">
                          <Badge variant="outline" size="sm">Generation {Math.abs(ancestor.generation)}</Badge>
                          <Link to={`/characters/${ancestor.slug}`} className="font-medium text-stone-900 hover:text-primary-600">
                            {ancestor.name}
                          </Link>
                          {ancestor.verseRef && <ScriptureReference reference={ancestor.verseRef} />}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-stone-500">No verified ancestors are recorded in this source.</p>
                  )}
                </section>

                <section>
                  <h4 className="font-medium text-stone-900 mb-3">Descendants</h4>
                  {descendants.length > 0 ? (
                    <div className="space-y-2">
                      {descendants.map((descendant) => (
                        <div key={`${descendant.id}-${descendant.generation}`} className="flex flex-wrap items-center gap-3 p-3 bg-stone-50 rounded-lg">
                          <Badge variant="outline" size="sm">Generation {descendant.generation}</Badge>
                          <Link to={`/characters/${descendant.slug}`} className="font-medium text-stone-900 hover:text-primary-600">
                            {descendant.name}
                          </Link>
                          {descendant.verseRef && <ScriptureReference reference={descendant.verseRef} />}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-stone-500">No descendants are recorded.</p>
                  )}
                </section>

                <div className="pt-4 border-t border-stone-200">
                  <Link to={`/genealogy/${character.slug}`}>
                    <Button>Open Full Genealogy Explorer</Button>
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
