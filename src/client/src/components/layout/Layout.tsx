import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Input } from '../ui/Input';
import { authClient } from '../../lib/auth-client';

const navigation = [
  { name: 'Home', href: '/' },
  { name: 'Bible', href: '/bible' },
  { name: 'Characters', href: '/characters' },
  { name: 'Relationships', href: '/relationships' },
  { name: 'Genealogy', href: '/genealogy' },
  { name: 'Events', href: '/events' },
];

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [authActionError, setAuthActionError] = useState('');
  const location = useLocation();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const hasEditorialAccess = Boolean(
    session?.user
    && 'role' in session.user
    && ['EDITOR', 'ADMIN'].includes(String(session.user.role)),
  );
  const visibleNavigation = [
    ...navigation,
    ...(session ? [{ name: 'My Study', href: '/study' }] : []),
    ...(hasEditorialAccess ? [{ name: 'Administration', href: '/admin' }] : []),
  ];

  const handleSignOut = async () => {
    setAuthActionError('');
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setAuthActionError('Could not sign out. Please try again.');
      }
    } catch {
      setAuthActionError('Could not sign out. Please try again.');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to character search with query
      // This will be implemented when we have the search page
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Desktop Nav */}
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2" aria-label="Bible Atlas Home">
                <svg className="w-8 h-8 text-primary-600" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
                </svg>
                <span className="text-xl font-serif font-bold text-stone-900 hidden sm:block">Bible Atlas</span>
              </Link>

              <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
                {visibleNavigation.map((item) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href))
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                    }`}
                  >
                    {item.name}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Search & Actions */}
            <div className="flex items-center gap-4">
              {/* Search */}
              <form onSubmit={handleSearch} className="hidden lg:block relative" role="search">
                <label htmlFor="global-search" className="sr-only">Search characters, verses, events</label>
                <Input
                  id="global-search"
                  type="search"
                  placeholder="Search Bible Atlas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64 pl-10 pr-4"
                />
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </form>

              {/* Mobile menu button */}
              {!sessionPending && (
                session
                  ? <button onClick={handleSignOut} className="hidden sm:inline-flex px-3 py-2 text-sm font-medium text-stone-600 hover:text-stone-900">Sign out</button>
                  : <Link to="/auth" className="hidden sm:inline-flex px-3 py-2 text-sm font-medium text-primary-700 hover:text-primary-900">Sign in</Link>
              )}
              <button
                className="md:hidden p-2 rounded-lg text-stone-600 hover:bg-stone-100"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
                aria-label="Toggle menu"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  {mobileMenuOpen ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div id="mobile-menu" className="md:hidden py-4 border-t border-stone-200 animate-slide-down">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {visibleNavigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-lg text-base font-medium transition-colors ${
                    location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href))
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                  }`}
                >
                  {item.name}
                </Link>
              ))}
              {session ? (
                <button
                  onClick={() => { setMobileMenuOpen(false); void handleSignOut(); }}
                  className="px-3 py-2 text-left text-base font-medium text-stone-600 hover:text-stone-900"
                >
                  Sign out
                </button>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 text-base font-medium text-primary-700 hover:text-primary-900"
                >
                  Sign in
                </Link>
              )}
            </nav>
          </div>
        )}
        {authActionError && (
          <p role="alert" className="border-t border-red-100 bg-red-50 px-4 py-2 text-center text-sm text-red-700">
            {authActionError}
          </p>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-stone-200 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-stone-500">
          <p>Bible Atlas &copy; 2026 - Scripture-first Bible exploration platform</p>
          <p className="mt-1">Built with the World English Bible (Public Domain)</p>
        </div>
      </footer>
    </div>
  );
}