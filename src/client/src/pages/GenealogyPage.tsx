import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Select } from '../components/ui/Select';

const genealogyData: Record<string, any> = {
  adam: {
    name: 'Adam',
    slug: 'adam',
    sources: [
      {
        id: 'genesis_5',
        name: 'Genesis 5 (Antediluvian Patriarchs)',
        description: 'Adam → Noah (10 generations)',
        generations: 10,
        line: [
          { gen: 0, name: 'Adam', ref: 'Genesis 5:1–5', lifespan: 930 },
          { gen: 1, name: 'Seth', ref: 'Genesis 5:3–8', lifespan: 912 },
          { gen: 2, name: 'Enosh', ref: 'Genesis 5:6–11', lifespan: 905 },
          { gen: 3, name: 'Kenan', ref: 'Genesis 5:9–14', lifespan: 910 },
          { gen: 4, name: 'Mahalalel', ref: 'Genesis 5:12–17', lifespan: 895 },
          { gen: 5, name: 'Jared', ref: 'Genesis 5:15–20', lifespan: 962 },
          { gen: 6, name: 'Enoch', ref: 'Genesis 5:18–24', lifespan: 365, note: 'Walked with God' },
          { gen: 7, name: 'Methuselah', ref: 'Genesis 5:21–27', lifespan: 969 },
          { gen: 8, name: 'Lamech', ref: 'Genesis 5:25–31', lifespan: 777 },
          { gen: 9, name: 'Noah', ref: 'Genesis 5:28–32', lifespan: 950 },
        ],
      },
      {
        id: 'luke_3',
        name: 'Luke 3:23–38 (Jesus → Adam)',
        description: 'Jesus → Adam (77 generations, universal/biological line)',
        generations: 77,
        line: [
          { gen: 0, name: 'Jesus', ref: 'Luke 3:23' },
          { gen: 1, name: 'Joseph (legal)', ref: 'Luke 3:23' },
          { gen: 2, name: 'Heli', ref: 'Luke 3:23' },
          { gen: 3, name: 'Matthat', ref: 'Luke 3:24' },
          { gen: 4, name: 'Levi', ref: 'Luke 3:24' },
          { gen: 5, name: 'Melchi', ref: 'Luke 3:24' },
          { gen: 6, name: 'Jannai', ref: 'Luke 3:24' },
          { gen: 7, name: 'Joseph', ref: 'Luke 3:24' },
          { gen: 8, name: 'Mattathias', ref: 'Luke 3:25' },
          { gen: 9, name: 'Amos', ref: 'Luke 3:25' },
          { gen: 10, name: 'Nahum', ref: 'Luke 3:25' },
          { gen: 11, name: 'Esli', ref: 'Luke 3:25' },
          { gen: 12, name: 'Naggai', ref: 'Luke 3:25' },
          { gen: 13, name: 'Maath', ref: 'Luke 3:26' },
          { gen: 14, name: 'Mattathias', ref: 'Luke 3:26' },
          { gen: 15, name: 'Semein', ref: 'Luke 3:26' },
          { gen: 16, name: 'Josech', ref: 'Luke 3:26' },
          { gen: 17, name: 'Joda', ref: 'Luke 3:26' },
          { gen: 18, name: 'Joanan', ref: 'Luke 3:27' },
          { gen: 19, name: 'Rhesa', ref: 'Luke 3:27' },
          { gen: 20, name: 'Zerubbabel', ref: 'Luke 3:27' },
          { gen: 21, name: 'Shealtiel', ref: 'Luke 3:27' },
          { gen: 22, name: 'Neri', ref: 'Luke 3:27' },
          { gen: 23, name: 'Melchi', ref: 'Luke 3:28' },
          { gen: 24, name: 'Addi', ref: 'Luke 3:28' },
          { gen: 25, name: 'Cosam', ref: 'Luke 3:28' },
          { gen: 26, name: 'Elmadam', ref: 'Luke 3:28' },
          { gen: 27, name: 'Er', ref: 'Luke 3:28' },
          { gen: 28, name: 'Jose', ref: 'Luke 3:28' },
          { gen: 29, name: 'Eliezer', ref: 'Luke 3:29' },
          { gen: 30, name: 'Jorim', ref: 'Luke 3:29' },
          { gen: 31, name: 'Matthat', ref: 'Luke 3:29' },
          { gen: 32, name: 'Levi', ref: 'Luke 3:29' },
          { gen: 33, name: 'Simeon', ref: 'Luke 3:30' },
          { gen: 34, name: 'Judah', ref: 'Luke 3:30' },
          { gen: 35, name: 'Joseph', ref: 'Luke 3:30' },
          { gen: 36, name: 'Jonam', ref: 'Luke 3:30' },
          { gen: 37, name: 'Eliakim', ref: 'Luke 3:30' },
          { gen: 38, name: 'Melea', ref: 'Luke 3:31' },
          { gen: 39, name: 'Menna', ref: 'Luke 3:31' },
          { gen: 40, name: 'Mattatha', ref: 'Luke 3:31' },
          { gen: 41, name: 'Nathan', ref: 'Luke 3:31' },
          { gen: 42, name: 'David', ref: 'Luke 3:31' },
          { gen: 43, name: 'Jesse', ref: 'Luke 3:32' },
          { gen: 44, name: 'Obed', ref: 'Luke 3:32' },
          { gen: 45, name: 'Boaz', ref: 'Luke 3:32' },
          { gen: 46, name: 'Salmon', ref: 'Luke 3:32' },
          { gen: 47, name: 'Nahshon', ref: 'Luke 3:32' },
          { gen: 48, name: 'Amminadab', ref: 'Luke 3:33' },
          { gen: 49, name: 'Admin', ref: 'Luke 3:33' },
          { gen: 50, name: 'Arni', ref: 'Luke 3:33' },
          { gen: 51, name: 'Hezron', ref: 'Luke 3:33' },
          { gen: 52, name: 'Perez', ref: 'Luke 3:33' },
          { gen: 53, name: 'Judah', ref: 'Luke 3:33' },
          { gen: 54, name: 'Jacob', ref: 'Luke 3:34' },
          { gen: 55, name: 'Isaac', ref: 'Luke 3:34' },
          { gen: 56, name: 'Abraham', ref: 'Luke 3:34' },
          { gen: 57, name: 'Terah', ref: 'Luke 3:35' },
          { gen: 58, name: 'Nahor', ref: 'Luke 3:35' },
          { gen: 59, name: 'Serug', ref: 'Luke 3:35' },
          { gen: 60, name: 'Reu', ref: 'Luke 3:35' },
          { gen: 61, name: 'Peleg', ref: 'Luke 3:35' },
          { gen: 62, name: 'Eber', ref: 'Luke 3:35' },
          { gen: 63, name: 'Shelah', ref: 'Luke 3:35' },
          { gen: 64, name: 'Cainan', ref: 'Luke 3:36', note: 'In LXX, not in MT Genesis 11' },
          { gen: 65, name: 'Arphaxad', ref: 'Luke 3:36' },
          { gen: 66, name: 'Shem', ref: 'Luke 3:36' },
          { gen: 67, name: 'Noah', ref: 'Luke 3:36' },
          { gen: 68, name: 'Lamech', ref: 'Luke 3:36' },
          { gen: 69, name: 'Methuselah', ref: 'Luke 3:37' },
          { gen: 70, name: 'Enoch', ref: 'Luke 3:37' },
          { gen: 71, name: 'Jared', ref: 'Luke 3:37' },
          { gen: 72, name: 'Mahalalel', ref: 'Luke 3:37' },
          { gen: 73, name: 'Kenan', ref: 'Luke 3:37' },
          { gen: 74, name: 'Enosh', ref: 'Luke 3:38' },
          { gen: 75, name: 'Seth', ref: 'Luke 3:38' },
          { gen: 76, name: 'Adam', ref: 'Luke 3:38' },
          { gen: 77, name: 'God', ref: 'Luke 3:38' },
        ],
      },
    ],
  },
};

export function GenealogyPage() {
  const { slug } = useParams<{ slug: string }>();
  const data = genealogyData[slug || 'adam'] || genealogyData.adam;
  const [activeSource, setActiveSource] = useState(data.sources[0].id);

  const source = data.sources.find((s: any) => s.id === activeSource)!;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex gap-2 text-sm text-stone-500 mb-2" aria-label="Breadcrumb">
            <Link to="/characters" className="hover:text-stone-700">Characters</Link>
            <span>/</span>
            <Link to={`/characters/${data.slug}`} className="hover:text-stone-700">{data.name}</Link>
            <span>/</span>
            <span className="text-stone-900 font-medium">Genealogy</span>
          </nav>
          <h1 className="text-3xl font-serif font-bold text-stone-900">Genealogy Explorer</h1>
          <p className="text-stone-600 mt-1">Trace {data.name}\'s ancestral and descendant lines</p>
        </div>
        <div className="flex gap-2">
          <Link to={`/characters/${data.slug}`}>
            <Button variant="outline">Back to Profile</Button>
          </Link>
          <Link to={`/relationships/${data.slug}`}>
            <Button variant="outline">Relationship Map</Button>
          </Link>
        </div>
      </div>

      {/* Source Selector */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <label className="label sm:w-auto">Genealogical Source:</label>
            <Select
              value={activeSource}
              onChange={setActiveSource}
              className="w-full sm:w-96"
            >
              {data.sources.map((s: any) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </div>
          <p className="mt-2 text-sm text-stone-600">{source.description}</p>
        </CardContent>
      </Card>

      {/* Genealogy Tree Placeholder */}
      <Card className="min-h-[500px]">
        <CardContent className="h-full">
          <div className="text-center py-8">
            <div className="w-24 h-24 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-stone-900 mb-2">Interactive Tree Coming Soon</h3>
            <p className="text-stone-600 mb-6 max-w-md mx-auto">
              This will display a D3.js-powered expandable family tree with clickable nodes,
              spouse connections, and verse evidence for each parent-child link.
            </p>
            <div className="space-y-2 max-w-md mx-auto text-left">
              <p className="text-sm text-stone-500"><strong>Planned features:</strong></p>
              <ul className="text-sm text-stone-600 space-y-1 list-disc list-inside">
                <li>Expandable/collapsible branches</li>
                <li>Spouse connections shown separately</li>
                <li>Click node → open character profile</li>
                <li>Hover → show verse evidence</li>
                <li>Source toggle (Genesis 5 vs Luke 3, etc.)</li>
                <li>Text-based alternative for accessibility</li>
                <li>Lineage path calculator between two characters</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Generations List */}
      <Card>
        <CardHeader>
          <CardTitle>Generations ({source.line.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-left text-stone-500">
                  <th className="pb-2 font-medium w-16">Generation</th>
                  <th className="pb-2 font-medium">Name</th>
                  <th className="pb-2 font-medium">Reference</th>
                  <th className="pb-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {source.line.map((person: any, i: number) => (
                  <tr key={i} className="border-b border-stone-100 hover:bg-stone-50">
                    <td className="py-2 font-medium text-stone-700">{person.gen}</td>
                    <td className="py-2">
                      <Link to={`/characters/${person.name.toLowerCase().replace(/\s+/g, '-')}`} className="font-medium text-stone-900 hover:text-primary-600">
                        {person.name}
                      </Link>
                    </td>
                    <td className="py-2 text-stone-600">
                      <Badge variant="outline" size="sm">{person.ref}</Badge>
                    </td>
                    <td className="py-2 text-stone-500">
                      {person.lifespan && <span>Lifespan: {person.lifespan} years</span>}
                      {person.note && <span className="ml-2">{person.note}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Source Comparison Note */}
      {data.sources.length > 1 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent>
            <h4 className="font-medium text-amber-900 mb-2">Multiple Genealogical Sources</h4>
            <p className="text-sm text-amber-800">
              This character appears in multiple biblical genealogies. Each source is preserved separately
              without harmonization. Compare <strong>Genesis 5</strong> (Adam → Noah) with
              <strong>Luke 3</strong> (Jesus → Adam, 77 generations). They differ in scope, structure,
              and specific names (e.g., Cainan in Luke 3:36 is not in Hebrew Genesis 11).
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

