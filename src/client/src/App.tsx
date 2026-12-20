import { Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { Layout } from './components/layout/Layout';
import { LoadingSpinner } from './components/ui/LoadingSpinner';

// Lazy load pages for code splitting
const HomePage = lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })));
const BibleExplorerPage = lazy(() => import('./pages/BibleExplorerPage').then(m => ({ default: m.BibleExplorerPage })));
const BibleReadingPage = lazy(() => import('./pages/BibleReadingPage').then(m => ({ default: m.BibleReadingPage })));
const CharacterSearchPage = lazy(() => import('./pages/CharacterSearchPage').then(m => ({ default: m.CharacterSearchPage })));
const CharacterProfilePage = lazy(() => import('./pages/CharacterProfilePage').then(m => ({ default: m.CharacterProfilePage })));
const RelationshipMapPage = lazy(() => import('./pages/RelationshipMapPage').then(m => ({ default: m.RelationshipMapPage })));
const GenealogyPage = lazy(() => import('./pages/GenealogyPage').then(m => ({ default: m.GenealogyPage })));
const EventsPage = lazy(() => import('./pages/EventsPage').then(m => ({ default: m.EventsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then(m => ({ default: m.AuthPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));
const StudyPage = lazy(() => import('./pages/StudyPage').then(m => ({ default: m.StudyPage })));

function PageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<LoadingSpinner size="lg" />}>
      {children}
    </Suspense>
  );
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<PageWrapper><HomePage /></PageWrapper>} />
        <Route path="/bible" element={<PageWrapper><BibleExplorerPage /></PageWrapper>} />
        <Route path="/bible/:translation" element={<PageWrapper><BibleExplorerPage /></PageWrapper>} />
        <Route path="/bible/:translation/:bookSlug" element={<PageWrapper><BibleReadingPage /></PageWrapper>} />
        <Route path="/bible/:translation/:bookSlug/:chapter" element={<PageWrapper><BibleReadingPage /></PageWrapper>} />
        <Route path="/characters" element={<PageWrapper><CharacterSearchPage /></PageWrapper>} />
        <Route path="/characters/:slug" element={<PageWrapper><CharacterProfilePage /></PageWrapper>} />
        <Route path="/relationships/:slug" element={<PageWrapper><RelationshipMapPage /></PageWrapper>} />
        <Route path="/genealogy/:slug" element={<PageWrapper><GenealogyPage /></PageWrapper>} />
        <Route path="/events" element={<PageWrapper><EventsPage /></PageWrapper>} />
        <Route path="/settings" element={<PageWrapper><SettingsPage /></PageWrapper>} />
        <Route path="/study" element={<PageWrapper><StudyPage /></PageWrapper>} />
        <Route path="/auth" element={<PageWrapper><AuthPage /></PageWrapper>} />
        <Route path="/admin" element={<PageWrapper><AdminPage /></PageWrapper>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}