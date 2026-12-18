import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export function HomePage() {
  const featuredCharacter = {
    name: 'Adam',
    description: 'The first man created by God according to the Genesis creation account.',
    slug: 'adam',
    category: 'human',
    keyVerses: ['Genesis 1:26-27', 'Genesis 2:7', 'Genesis 3', 'Romans 5:12-21', '1 Corinthians 15:45-49'],
  };

  const popularCharacters = [
    { name: 'Adam', slug: 'adam', category: 'human', description: 'First man' },
    { name: 'Eve', slug: 'eve', category: 'human', description: 'First woman' },
    { name: 'Abraham', slug: 'abraham', category: 'human', description: 'Father of faith' },
    { name: 'Moses', slug: 'moses', category: 'human', description: 'Lawgiver' },
    { name: 'David', slug: 'david', category: 'human', description: 'King of Israel' },
    { name: 'Jesus', slug: 'jesus', category: 'divine', description: 'Son of God' },
    { name: 'Paul', slug: 'paul', category: 'human', description: 'Apostle to Gentiles' },
    { name: 'Peter', slug: 'peter', category: 'human', description: 'Apostle, rock' },
  ];

  const quickActions = [
    {
      title: 'Bible Explorer',
      description: 'Browse books, chapters, and verses with full-text search',
      href: '/bible',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      ),
    },
    {
      title: 'Character Directory',
      description: 'Search and explore all biblical characters',
      href: '/characters',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
    {
      title: 'Relationship Map',
      description: 'Visualize connections between biblical characters',
      href: '/relationships/adam',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
      ),
    },
    {
      title: 'Genealogy Explorer',
      description: 'Trace family lines from Adam to Jesus',
      href: '/genealogy/adam',
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="text-center py-12 sm:py-16">
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold text-stone-900 tracking-tight">
          Bible Atlas
        </h1>
        <p className="mt-4 text-lg sm:text-xl text-stone-600 max-w-3xl mx-auto">
          An interactive Bible knowledge and exploration platform. Discover characters, trace genealogies,
          explore relationships, and study Scripture in context.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/characters">
            <Button size="lg" className="w-full sm:w-auto">
              Explore Characters
            </Button>
          </Link>
          <Link to="/bible">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              Browse the Bible
            </Button>
          </Link>
        </div>
        <p className="mt-6 text-sm text-stone-500">
          Based on the <strong>World English Bible (Public Domain)</strong> — Protestant 66-book canon
        </p>
      </section>

      {/* Featured Character */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-serif font-bold text-stone-900">Featured Character</h2>
          <Link to={`/characters/${featuredCharacter.slug}`} className="text-primary-600 hover:text-primary-700 font-medium text-sm">
            View Profile →
          </Link>
        </div>
        <Card className="overflow-hidden">
          <div className="grid lg:grid-cols-3 gap-0">
            <div className="lg:col-span-2 p-8">
              <div className="flex items-center gap-2 mb-4">
                <Badge variant="primary">{featuredCharacter.category}</Badge>
                <span className="text-sm text-stone-500">Protagonist of Genesis 1–5</span>
              </div>
              <h3 className="text-3xl font-serif font-bold text-stone-900 mb-4">{featuredCharacter.name}</h3>
              <p className="text-stone-600 mb-6 max-w-2xl">{featuredCharacter.description}</p>
              <div className="flex flex-wrap gap-2">
                {featuredCharacter.keyVerses.map((ref, i) => (
                  <Badge key={i} variant="outline" className="text-xs">{ref}</Badge>
                ))}
              </div>
            </div>
            <div className="bg-primary-600 p-8 flex items-center justify-center">
              <Link
                to={`/characters/${featuredCharacter.slug}`}
                className="text-white text-center px-4"
              >
                <p className="font-medium mb-2">Explore Adam's complete profile</p>
                <Button variant="outline" className="bg-transparent border-white text-white hover:bg-white/10">
                  View Biography, Verses, Genealogy & Relationships
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </section>

      {/* Quick Actions */}
      <section>
        <h2 className="text-2xl font-serif font-bold text-stone-900 mb-6">Explore Bible Atlas</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {quickActions.map((action) => (
            <Link key={action.title} to={action.href}>
              <Card hover padding="lg" className="h-full flex flex-col">
                <div className="text-primary-600 mb-4">{action.icon}</div>
                <h3 className="text-lg font-semibold text-stone-900 mb-2">{action.title}</h3>
                <p className="text-stone-600 text-sm flex-1">{action.description}</p>
                <span className="mt-4 text-sm font-medium text-primary-600 hover:text-primary-700">
                  Explore →
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Characters */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-serif font-bold text-stone-900">Popular Characters</h2>
          <Link to="/characters" className="text-primary-600 hover:text-primary-700 font-medium text-sm">
            View All →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
          {popularCharacters.map((character) => (
            <Link key={character.slug} to={`/characters/${character.slug}`}>
              <Card hover padding="md" className="text-center">
                <Badge variant={character.category === 'divine' ? 'warning' : 'primary'} className="mb-2">
                  {character.category}
                </Badge>
                <h3 className="font-semibold text-stone-900">{character.name}</h3>
                <p className="text-xs text-stone-500 mt-1">{character.description}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* About / Principles */}
      <section className="border-t border-stone-200 pt-12">
        <h2 className="text-2xl font-serif font-bold text-stone-900 mb-6 text-center">Our Approach</h2>
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="text-center">
            <div className="w-12 h-12 mx-auto mb-4 bg-primary-100 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-stone-900 mb-2">Scripture First</h3>
            <p className="text-stone-600 text-sm">The Biblical text is the primary source. Every claim has verse-level evidence.</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 mx-auto mb-4 bg-green-100 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-stone-900 mb-2">Traceable & Verifiable</h3>
            <p className="text-stone-600 text-sm">Every relationship, genealogy, and event links to supporting verses.</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 mx-auto mb-4 bg-amber-100 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-stone-900 mb-2">Interpretation Labeled</h3>
            <p className="text-stone-600 text-sm">Clear distinction between Biblical text, observation, and interpretation.</p>
          </div>
        </div>
      </section>
    </div>
  );
}