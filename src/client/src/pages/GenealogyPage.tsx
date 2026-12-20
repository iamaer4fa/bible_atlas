import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { bibleApi, BiblicalCharacter, GenealogyTreeData } from '../lib/api';

type GenealogyNode = GenealogyTreeData['nodes'][number];
type GenealogyEdge = GenealogyTreeData['edges'][number];
type TreeDirection = 'ancestors' | 'descendants';
type GenealogyView = 'tree' | 'lineage';

function characterLinkClass(slug: string): string {
  if (slug === 'god') {
    return 'inline-flex rounded-full border-2 border-amber-500 bg-amber-50 px-3 py-1 font-semibold text-amber-950 shadow-sm';
  }
  if (slug === 'jesus') {
    return 'inline-flex rounded-full border-2 border-violet-600 bg-violet-50 px-3 py-1 font-semibold text-violet-950 shadow-sm';
  }
  return 'font-medium text-stone-900 hover:text-primary-700';
}

interface TreeBranchProps {
  nodeId: string;
  direction: TreeDirection;
  nodesById: Map<string, GenealogyNode>;
  edges: GenealogyEdge[];
  path: Set<string>;
}

function TreeBranch({ nodeId, direction, nodesById, edges, path }: TreeBranchProps) {
  const branches = direction === 'descendants'
    ? edges.filter((edge) => edge.source === nodeId)
    : edges.filter((edge) => edge.target === nodeId);

  if (branches.length === 0) return null;

  return (
    <ul className="ml-4 mt-2 space-y-3 border-l border-stone-200 pl-4">
      {branches.map((edge) => {
        const relatedId = direction === 'descendants' ? edge.target : edge.source;
        const relatedNode = nodesById.get(relatedId);
        if (!relatedNode) return null;
        const createsCycle = path.has(relatedId);
        const nextPath = new Set(path);
        nextPath.add(relatedId);

        return (
          <li key={edge.id}>
            <div className="rounded-lg bg-stone-50 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/characters/${relatedNode.slug}`}
                  className={characterLinkClass(relatedNode.slug)}
                >
                  {relatedNode.name}
                </Link>
                <Badge variant={edge.reviewStatus === 'VERIFIED' ? 'success' : 'warning'} size="sm">
                  {edge.reviewStatus.toLowerCase()}
                </Badge>
                <Badge variant="outline" size="sm">{edge.sourceType.replace(/_/g, ' ')}</Badge>
                {edge.verseRef && <Badge variant="outline" size="sm">{edge.verseRef}</Badge>}
              </div>
              <p className="mt-1 text-xs text-stone-500">
                {direction === 'descendants' ? 'Child' : 'Parent'} relationship
                {edge.spouse && ` · recorded spouse: ${edge.spouse.name}`}
              </p>
            </div>
            {!createsCycle && (
              <TreeBranch
                nodeId={relatedId}
                direction={direction}
                nodesById={nodesById}
                edges={edges}
                path={nextPath}
              />
            )}
            {createsCycle && <p className="ml-4 mt-1 text-xs text-amber-800">Cycle stopped to keep the tree finite.</p>}
          </li>
        );
      })}
    </ul>
  );
}

export function GenealogyPage() {
  const { slug } = useParams<{ slug: string }>();
  const [character, setCharacter] = useState<BiblicalCharacter | null>(null);
  const [sources, setSources] = useState<{ sourceType: string; edgeCount: number }[]>([]);
  const [tree, setTree] = useState<GenealogyTreeData | null>(null);
  const [selectedSource, setSelectedSource] = useState('');
  const [view, setView] = useState<GenealogyView>('tree');
  const [direction, setDirection] = useState<'ancestors' | 'descendants' | 'both'>('descendants');
  const [depth, setDepth] = useState(5);
  const [status, setStatus] = useState<'verified' | 'unverified' | 'rejected' | 'all'>('verified');
  const [selectedParents, setSelectedParents] = useState<Record<string, string>>({});
  const [characterLoading, setCharacterLoading] = useState(true);
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [treeLoading, setTreeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    async function loadCharacter() {
      try {
        setCharacterLoading(true);
        setError(null);
        setCharacter(null);
        setTree(null);
        const response = await bibleApi.getCharacter(slug!);
        if (!cancelled) setCharacter(response.data);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load character');
        }
      } finally {
        if (!cancelled) setCharacterLoading(false);
      }
    }

    void loadCharacter();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!character) return;
    let cancelled = false;

    async function loadSources() {
      try {
        setSourcesLoading(true);
        setError(null);
        const response = await bibleApi.getGenealogySources(character!.id, status);
        if (cancelled) return;

        setSources(response.data);
        setSelectedSource((current) =>
          response.data.some((source) => source.sourceType === current)
            ? current
            : response.data[0]?.sourceType ?? '',
        );
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load genealogy sources');
        }
      } finally {
        if (!cancelled) setSourcesLoading(false);
      }
    }

    void loadSources();
    return () => {
      cancelled = true;
    };
  }, [character, status]);

  useEffect(() => {
    if (!character || sourcesLoading) return;
    let cancelled = false;

    async function loadTree() {
      try {
        setTreeLoading(true);
        setError(null);
        setTree(null);
        setSelectedParents({});
        const response = await bibleApi.getGenealogyTree({
          root: character!.id,
          source: selectedSource || undefined,
          direction: view === 'lineage' ? 'ancestors' : direction,
          depth,
          status,
        });
        if (!cancelled) setTree(response.data);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load genealogy');
          setTree(null);
        }
      } finally {
        if (!cancelled) setTreeLoading(false);
      }
    }

    void loadTree();
    return () => {
      cancelled = true;
    };
  }, [character, depth, direction, selectedSource, sourcesLoading, status, view]);

  if (characterLoading) {
    return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;
  }

  if (error && !character) {
    return (
      <div className="space-y-4 py-8 text-center">
        <p className="text-red-700" role="alert">{error}</p>
        {slug && <Link to={`/characters/${slug}`}><Button variant="outline">Back to Profile</Button></Link>}
      </div>
    );
  }

  if (!character) return null;

  const nodesById = new Map(tree?.nodes.map((node) => [node.id, node]) ?? []);
  const rootNode = nodesById.get(character.id);
  const hasAncestorEdges = tree?.edges.some((edge) => edge.target === character.id) ?? false;
  const hasDescendantEdges = tree?.edges.some((edge) => edge.source === character.id) ?? false;
  const lineageSteps: { edge: GenealogyEdge; parent: GenealogyNode; child: GenealogyNode }[] = [];
  let unresolvedParents: { child: GenealogyNode; options: GenealogyNode[] } | null = null;
  if (tree && rootNode && view === 'lineage') {
    let currentNode = rootNode;
    const visited = new Set([rootNode.id]);
    while (lineageSteps.length < depth) {
      const parentEdges = tree.edges.filter((edge) => edge.target === currentNode.id);
      if (parentEdges.length === 0) break;

      const selectedEdge = parentEdges.length === 1
        ? parentEdges[0]
        : parentEdges.find((edge) => edge.source === selectedParents[currentNode.id]);
      if (!selectedEdge) {
        unresolvedParents = {
          child: currentNode,
          options: parentEdges
            .map((edge) => nodesById.get(edge.source))
            .filter((node): node is GenealogyNode => node !== undefined),
        };
        break;
      }

      const parent = nodesById.get(selectedEdge.source);
      if (!parent || visited.has(parent.id)) break;
      lineageSteps.push({ edge: selectedEdge, parent, child: currentNode });
      visited.add(parent.id);
      currentNode = parent;
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <nav className="mb-2 flex gap-2 text-sm text-stone-500" aria-label="Breadcrumb">
          <Link to="/characters" className="hover:text-stone-700">Characters</Link>
          <span>/</span>
          <Link to={`/characters/${character.slug}`} className="hover:text-stone-700">{character.canonicalName}</Link>
          <span>/</span>
          <span className="font-medium text-stone-900">Genealogy</span>
        </nav>
        <h1 className="text-3xl font-serif font-bold text-stone-900">Genealogy</h1>
        <p className="mt-1 text-stone-600">
          Parent-child lineage for {character.canonicalName}. Each source is kept distinct.
        </p>
      </header>

      {character.slug === 'jesus' && (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 py-4">
            <span className={characterLinkClass(character.slug)}>{character.canonicalName}</span>
            <span className="text-sm text-stone-700">
              Scripture identifies Jesus as a descendant of David (Matthew 1:1; Luke 3:23–31).
              This lineage is not a direct parent-child link, so David is not shown as Jesus’s parent.
            </span>
            <Link to="/characters/david" className="font-medium text-primary-700 hover:text-primary-900">
              View David
            </Link>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="flex gap-2">
            <Button
              variant={view === 'tree' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setView('tree')}
            >
              Genealogy tree
            </Button>
            <Button
              variant={view === 'lineage' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                setView('lineage');
                setDirection('ancestors');
              }}
            >
              Selected ancestral line
            </Button>
          </div>
          <label className="text-sm text-stone-700">
            Source
            <select
              className="input mt-1 block"
              value={selectedSource}
              onChange={(event) => setSelectedSource(event.target.value)}
            >
              {sources.length > 1 && <option value="">All listed sources</option>}
              {sources.map((source) => (
                <option key={source.sourceType} value={source.sourceType}>
                  {source.sourceType.replace(/_/g, ' ')} ({source.edgeCount})
                </option>
              ))}
            </select>
          </label>
          {view === 'tree' ? (
            <label className="text-sm text-stone-700">
              Direction
              <select
                className="input mt-1 block"
                value={direction}
                onChange={(event) => setDirection(event.target.value as typeof direction)}
              >
                <option value="descendants">Descendants</option>
                <option value="ancestors">Ancestors</option>
                <option value="both">Ancestors and descendants</option>
              </select>
            </label>
          ) : (
            <p className="text-sm text-stone-600">Tracing parentage upward in the selected source.</p>
          )}
          <label className="text-sm text-stone-700">
            Generations
            <select
              className="input mt-1 block"
              value={depth}
              onChange={(event) => setDepth(Number(event.target.value))}
            >
              {[1, 2, 3, 5, 10].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="text-sm text-stone-700">
            Review status
            <select
              className="input mt-1 block"
              value={status}
              onChange={(event) => setStatus(event.target.value as typeof status)}
            >
              <option value="verified">Verified only</option>
              <option value="unverified">Pending or disputed</option>
              <option value="rejected">Rejected</option>
              <option value="all">All statuses</option>
            </select>
          </label>
        </CardContent>
      </Card>

      {error && <p className="text-red-700" role="alert">{error}</p>}

      {treeLoading || sourcesLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
      ) : tree && rootNode && view === 'lineage' ? (
        <Card>
          <CardHeader>
            <CardTitle>{character.canonicalName} — selected ancestral line</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {lineageSteps.length > 0 ? (
              <ol className="space-y-3">
                {[...lineageSteps].reverse().map(({ edge, parent, child }) => (
                  <li key={edge.id} className="rounded-lg bg-stone-50 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/characters/${parent.slug}`} className={characterLinkClass(parent.slug)}>
                        {parent.name}
                      </Link>
                      <span aria-label="parent of">→</span>
                      <Link to={`/characters/${child.slug}`} className={characterLinkClass(child.slug)}>
                        {child.name}
                      </Link>
                      <Badge variant={edge.reviewStatus === 'VERIFIED' ? 'success' : 'warning'} size="sm">
                        {edge.reviewStatus.toLowerCase()}
                      </Badge>
                      <Badge variant="outline" size="sm">{edge.sourceType.replace(/_/g, ' ')}</Badge>
                      {edge.verseRef && <Badge variant="outline" size="sm">{edge.verseRef}</Badge>}
                    </div>
                  </li>
                ))}
              </ol>
            ) : !unresolvedParents ? (
              <p className="text-sm text-stone-600">No ancestral relationships match this source and review status.</p>
            ) : null}
            {unresolvedParents && (
              <label className="block text-sm font-medium text-stone-700">
                Choose a parent for {unresolvedParents.child.name} to continue the lineage
                <select
                  className="input mt-1 block"
                  value={selectedParents[unresolvedParents.child.id] ?? ''}
                  onChange={(event) => setSelectedParents((current) => ({
                    ...current,
                    [unresolvedParents!.child.id]: event.target.value,
                  }))}
                >
                  <option value="" disabled>Select the parent supported by your chosen source</option>
                  {unresolvedParents.options.map((parent) => (
                    <option key={parent.id} value={parent.id}>{parent.name}</option>
                  ))}
                </select>
              </label>
            )}
            {status !== 'verified' && (
              <p className="text-sm text-amber-800">
                This line includes non-verified assertions. Review status is shown on every connection.
              </p>
            )}
          </CardContent>
        </Card>
      ) : tree && rootNode ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{character.canonicalName} — {tree.stats.edgeCount} parent-child relationships</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {direction !== 'ancestors' && (
                <section>
                  <h2 className="font-semibold text-stone-800">Descendants</h2>
                  {hasDescendantEdges ? (
                    <TreeBranch
                      nodeId={rootNode.id}
                      direction="descendants"
                      nodesById={nodesById}
                      edges={tree.edges}
                      path={new Set([rootNode.id])}
                    />
                  ) : <p className="mt-2 text-sm text-stone-500">No descendant relationships for this selection.</p>}
                </section>
              )}
              {direction !== 'descendants' && (
                <section>
                  <h2 className="font-semibold text-stone-800">Ancestors</h2>
                  {hasAncestorEdges ? (
                    <TreeBranch
                      nodeId={rootNode.id}
                      direction="ancestors"
                      nodesById={nodesById}
                      edges={tree.edges}
                      path={new Set([rootNode.id])}
                    />
                  ) : <p className="mt-2 text-sm text-stone-500">No ancestor relationships for this selection.</p>}
                </section>
              )}
            </CardContent>
          </Card>
          {status !== 'verified' && (
            <p className="text-sm text-amber-800">
              Non-verified relationship assertions are shown with their review status; they are not treated as established genealogy.
            </p>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-stone-600">
            No genealogy relationships match this character, source, and review status.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
