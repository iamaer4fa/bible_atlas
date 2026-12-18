import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

const events = [
  {
    id: 'creation',
    name: 'Creation',
    description: 'God creates the heavens and the earth in six days.',
    period: 'OT',
    refs: ['Genesis 1:1–2:3'],
    characters: ['God'],
    confidence: 'high',
  },
  {
    id: 'garden-eden',
    name: 'Garden of Eden',
    description: 'Adam and Eve placed in the garden; the commandment given.',
    period: 'OT',
    refs: ['Genesis 2:8–17'],
    characters: ['Adam', 'Eve', 'God'],
    confidence: 'high',
  },
  {
    id: 'the-fall',
    name: 'The Fall',
    description: 'Adam and Eve disobey God; expelled from Eden.',
    period: 'OT',
    refs: ['Genesis 3'],
    characters: ['Adam', 'Eve', 'God', 'Serpent'],
    confidence: 'high',
  },
  {
    id: 'cain-abel',
    name: 'Cain and Abel',
    description: 'First murder; Cain kills Abel.',
    period: 'OT',
    refs: ['Genesis 4:1–16'],
    characters: ['Adam', 'Eve', 'Cain', 'Abel', 'God'],
    confidence: 'high',
  },
  {
    id: 'the-flood',
    name: 'The Flood',
    description: 'God sends a global flood; Noah and family saved in the ark.',
    period: 'OT',
    refs: ['Genesis 6–9'],
    characters: ['Noah', 'God', 'Shem', 'Ham', 'Japheth'],
    confidence: 'high',
  },
  {
    id: 'babel',
    name: 'Tower of Babel',
    description: 'Humanity attempts to build a tower; languages confused.',
    period: 'OT',
    refs: ['Genesis 11:1–9'],
    characters: ['Nimrod'],
    confidence: 'high',
  },
  {
    id: 'call-abraham',
    name: 'Call of Abraham',
    description: 'God calls Abram to leave Ur and promises blessing.',
    period: 'OT',
    refs: ['Genesis 12:1–9'],
    characters: ['Abraham', 'Sarah', 'God', 'Lot'],
    confidence: 'high',
  },
  {
    id: 'exodus',
    name: 'The Exodus',
    description: 'God delivers Israel from Egypt through Moses.',
    period: 'OT',
    refs: ['Exodus 1–15'],
    characters: ['Moses', 'Aaron', 'Pharaoh', 'God', 'Miriam'],
    confidence: 'high',
  },
  {
    id: 'sinai',
    name: 'Mount Sinai / Law Given',
    description: 'God gives the Ten Commandments and the Law.',
    period: 'OT',
    refs: ['Exodus 19–24'],
    characters: ['Moses', 'Aaron', 'God', 'Israel'],
    confidence: 'high',
  },
  {
    id: 'david-king',
    name: 'David Becomes King',
    description: 'David anointed king over all Israel.',
    period: 'OT',
    refs: ['1 Samuel 16; 2 Samuel 5'],
    characters: ['David', 'Samuel', 'Saul', 'Jonathan', 'God'],
    confidence: 'high',
  },
  {
    id: 'birth-jesus',
    name: 'Birth of Jesus',
    description: 'Jesus born in Bethlehem to Mary and Joseph.',
    period: 'NT',
    refs: ['Matthew 1:18–25', 'Luke 2:1–20'],
    characters: ['Jesus', 'Mary', 'Joseph', 'Shepherds', 'Angels'],
    confidence: 'high',
  },
  {
    id: 'baptism-jesus',
    name: 'Baptism of Jesus',
    description: 'Jesus baptized by John in the Jordan River.',
    period: 'NT',
    refs: ['Matthew 3:13–17', 'Mark 1:9–11', 'Luke 3:21–22'],
    characters: ['Jesus', 'John the Baptist', 'God', 'Holy Spirit'],
    confidence: 'high',
  },
  {
    id: 'crucifixion',
    name: 'Crucifixion and Resurrection',
    description: 'Jesus crucified, buried, and raised on the third day.',
    period: 'NT',
    refs: ['Matthew 27–28', 'Mark 15–16', 'Luke 23–24', 'John 19–20'],
    characters: ['Jesus', 'Mary', 'Peter', 'John', 'Pilate', 'Joseph of Arimathea'],
    confidence: 'high',
  },
  {
    id: 'pentecost',
    name: 'Pentecost',
    description: 'Holy Spirit poured out; church begins.',
    period: 'NT',
    refs: ['Acts 2'],
    characters: ['Peter', 'Disciples', 'Holy Spirit', 'Crowd'],
    confidence: 'high',
  },
  {
    id: 'paul-conversion',
    name: 'Conversion of Paul',
    description: 'Saul encounters Christ on the road to Damascus.',
    period: 'NT',
    refs: ['Acts 9:1–19'],
    characters: ['Paul', 'Ananias', 'Jesus'],
    confidence: 'high',
  },
];

export function EventsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold text-stone-900">Biblical Events</h1>
        <p className="text-stone-600 mt-1">Major events in biblical history with characters, locations, and Scripture references</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((event) => (
          <Card key={event.id} hover padding="lg" className="h-full flex flex-col">
            <div className="flex items-start justify-between mb-3">
              <Badge variant={event.period === 'OT' ? 'primary' : 'warning'}>{event.period}</Badge>
              <Badge variant="outline" size="sm">{event.confidence} confidence</Badge>
            </div>
            <h3 className="text-lg font-semibold text-stone-900 mb-2">{event.name}</h3>
            <p className="text-stone-600 text-sm mb-4 flex-1">{event.description}</p>
            <div className="flex flex-wrap gap-1 mb-4">
              {event.characters.slice(0, 4).map((char) => (
                <Badge key={char} variant="outline" size="sm">{char}</Badge>
              ))}
              {event.characters.length > 4 && (
                <Badge variant="outline" size="sm">+{event.characters.length - 4} more</Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-1 text-xs">
              {event.refs.map((ref) => (
                <Badge key={ref} variant="outline" size="sm">{ref}</Badge>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Card className="border-amber-200 bg-amber-50">
        <CardContent>
          <h4 className="font-medium text-amber-900 mb-2">Event Module - Under Development</h4>
          <p className="text-sm text-amber-800">
            The Events module will include: interactive timeline, event-to-character mapping,
            geographic locations, chronological visualization, and cross-referencing with genealogies.
            Each event will have a detail page with full narrative, all participants, locations,
            and supporting Scripture.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}