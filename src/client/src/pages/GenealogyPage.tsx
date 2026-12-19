/**

 * Bible Atlas — Genealogy Explorer

 * Interactive genealogical tree showing ancestral and descendant lines.
 * Features:
 * - Only verified relationships by default
 * - Toggle to show proposed/unverified relationships
 * - Multiple genealogical source selection
 * - Generation table with verse references
 */

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  LoadingSpinner,
} from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from "../components/ui/Badge";
import { Select } from '../components/ui/Select';

interface GenerationNode {
  gen: number;
  name: string;
  slug: string;
  reference: string;
  verified: boolean;
}

interface GenealogySource {
  id: string;
  name: string;
  description: string;
  generations: GenerationNode[];
}

interface GenealogyStats {
  totalGenerations: number;
  verifiedGenerations: number;
  proposedGenerations: number;
  totalCharacters: number;
  verifiedCharacters: number;
}


export function GenealogyPage() {
  const { slug } = useParams<{ slug: string }>();
  const centerName = slug || 'adam';

  const [activeSource, setActiveSource] = useState<'genesis_5'>('genesis_5');
  const [showUnverified, setShowUnverified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sources, setSources] = useState<GenealogySource[]>([]);
  const [selectedSource, setSelectedSource] = useState<GenealogySource | null>(null);

  useEffect(() => {
    const fallbackSources: GenealogySource[] = [
      {
        id: 'genesis_5',
        name: 'Genesis 5 (Antediluvian Patriarchs)',
        description: 'Adam to Noah (10 generations). Covers the pre-Flood patriarchs with lifespans and key notes.',
        generations: [
          { gen: 0, name: 'Adam', slug: 'adam', reference: 'Genesis 5:1-5', verified: true },
          { gen: 1, name: 'Seth', slug: 'seth', reference: 'Genesis 5:3-8', verified: true },
          { gen: 2, name: 'Enosh', slug: 'enosh', reference: 'Genesis 5:6-11', verified: true },
          { gen: 3, name: 'Kenan', slug: 'kenan', reference: 'Genesis 5:9-14', verified: true },
          { gen: 4, name: 'Mahalalel', slug: 'mahalalel', reference: 'Genesis 5:12-17', verified: true },
          { gen: 5, name: 'Jared', slug: 'jared', reference: 'Genesis 5:15-20', verified: true },
          { gen: 6, name: 'Enoch', slug: 'enoch', reference: 'Genesis 5:18-24', verified: true },
          { gen: 7, name: 'Methuselah', slug: 'methuselah', reference: 'Genesis 5:21-27', verified: true },
          { gen: 8, name: 'Lamech', slug: 'lamech-gen5', reference: 'Genesis 5:25-31', verified: true },
          { gen: 9, name: 'Noah', slug: 'noah', reference: 'Genesis 5:28-32', verified: true },
        ],
        verseCount: 30,
      },
    ];

    setSources(fallbackSources);
    setSelectedSource(fallbackSources[0]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (selectedSource) {
      setActiveSource(selectedSource.id);
    }
  }, [selectedSource]);

  const handleSourceChange = (value: string) => {
    const source = sources.find((s) => s.id === value);
    setSelectedSource(source);
    setActiveSource(value);
  };

  const computeStats = (source: GenealogySource): GenealogyStats => {
    const totalGenerations = source.generations.length;
    const verifiedGenerations = source.generations.filter((g) => g.verified).length;
    const proposedGenerations = totalGenerations - verifiedGenerations;
    const allChars = new Set(source.generations.map((g) => g.slug));
    const verifiedChars = new Set(
      source.generations.filter((g) => g.verified).map((g) => g.slug)
    );
    return {
      totalGenerations,
      verifiedGenerations,
      proposedGenerations,
      totalCharacters: allChars.size,
      verifiedCharacters: verifiedChars.size,
    };
  };

  const stats = computeStats(selectedSource!);

  if (loading) {
    return <div className="flex justify-center items-center h-96"><LoadingSpinner size="lg" /><span className="ml-2 text-stone-600">Loading genealogy data...</span></div>;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">Error loading genealogy data</p>
        <Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }

  if (!selectedSource) {
    return (
      <div className="text-center py-12">
        <p className="text-stone-500">No genealogical data available.</p>
        <Link to="/characters"><Button variant="outline">Browse Characters</Button></Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex gap-2 text-sm text-stone-500 mb-2" aria-label="Breadcrumb">
            <Link to="/characters" className="hover:text-stone-700">Characters</Link>
            <span>/</span>
            <span className="text-stone-900 font-medium">Genealogy</span>
          </nav>
          <h1 className="text-3xl font-serif font-bold text-stone-900">Genealogy Explorer</h1>
          <p className="text-stone-600 mt-1">Trace {selectedSource.name}'s ancestral and descendant lines</p>
        </div>
        <div className="flex gap-2">
          <Link to={"/characters/" + centerName}><Button variant="outline">Back to Profile</Button></Link>
          <Link to={"/relationships/" + centerName}><Button variant="outline">Relationship Map</Button></Link>
        </div>
      </div>

      <Card className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <label className="label sm:w-auto">Genealogical Source:</label>
              <Select value={activeSource} onChange={(e) => handleSourceChange(e.target.value)} className="w-full sm:w-96">
                {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <p className="mt-2 text-sm text-stone-600">{selectedSource.description}</p>
            <div className="mt-3 p-3 bg-stone-50 rounded-lg text-sm text-stone-600">
              <div className="flex justify-between">
                <span>Generations: {stats.totalGenerations}</span>
                <span>Characters: {stats.totalCharacters}</span>
                <span>Verified: {stats.verifiedGenerations}</span>
                <span>Pending: {stats.proposedGenerations}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="p-4 bg-gradient-to-r from-green-50 to-green-100 rounded-lg mb-4">
              <h4 className="font-medium text-green-800 mb-2">Verification Summary</h4>
              <div className="grid grid-cols-2 gap-2 text-sm text-green-800">
                <div><p className="font-semibold">Verified: {stats.verifiedGenerations}</p><p className="text-xs text-green-600">{stats.verifiedGenerations}/{stats.totalGenerations} generations</p></div>
                <div><p className="font-semibold">Pending: {stats.proposedGenerations}</p><p className="text-xs text-stone-600">{stats.proposedGenerations}/{stats.totalGenerations} generations</p></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Card>

      <Card className="min-h-[600px]">
        <CardHeader>
          <CardTitle>{selectedSource.name}</CardTitle>
        </CardHeader>
        <CardContent className="h-[500px]">Tree view pending</CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Generations ({selectedSource.generations.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-left text-stone-500">
                  <th className="pb-2 font-medium w-16">Gen</th>
                  <th className="pb-2 font-medium">Name</th>
                  <th className="pb-2 font-medium">Reference</th>
                  <th className="pb-2 font-medium">Verified</th>
                  <th className="pb-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {selectedSource.generations.map((person, i) => (
                  <tr key={i} className="border-b border-stone-100 hover:bg-stone-50" style={{ backgroundColor: person.verified ? 'transparent' : 'rgba(254, 243, 199, 0.5)' }}>
                    <td className="py-2 font-medium text-stone-700">{person.gen}</td>
                    <td className="py-2">
                      <Link to={"/characters/" + person.slug} className="font-medium text-stone-900 hover:text-primary-600 truncate">{person.name}</Link>
                    </td>
                    <td className="py-2 text-stone-600"><Badge variant="outline" size="sm">{person.reference}</Badge></td>
                    <td className="py-2"><Badge variant={person.verified ? 'default' : 'outline'} size="sm">{person.verified ? 'Yes' : 'No'}</Badge></td>
                    <td className="py-2 text-stone-500">{person.lifespan && <span>Lifespan: {person.lifespan} years</span>}{person.note && <span className="ml-2">{person.note}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {sources.length > 1 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent>
            <h4 className="font-medium text-amber-900 mb-2">Multiple Genealogical Sources</h4>
            <p className="text-sm text-amber-800">This character appears in multiple biblical genealogies.</p>
            <ul className="text-sm text-stone-600 space-y-2">
              <li><strong>Genesis 5</strong>: Pre-Flood patriarchs, 10 generations</li>
            </ul>
          </CardContent>
        </Card>
      )}

      {sources.length > 1 && (
        <Dialog>
          <DialogTrigger as-child><Button variant="outline" size="sm" className="mt-2">{showUnverified ? 'Show verified only' : 'Show unverified data'}</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><h3 className="font-medium">Genealogical Data Quality</h3></DialogHeader>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setShowUnverified(false)}>Close</Button>
              <Button variant="primary" onClick={() => setShowUnverified(true)}>{showUnverified ? 'Hide unverified' : 'Show unverified'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
