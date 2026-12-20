// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';



const mocks = vi.hoisted(() => ({
  session: { data: { user: { id: 'user-1' } } },
  getTranslations: vi.fn(),
  getBooks: vi.fn(),
  getChapter: vi.fn(),
  getAnnotations: vi.fn(),
  createHighlight: vi.fn(),
  createNote: vi.fn(),
  createBookmark: vi.fn(),
  saveProgress: vi.fn(),
}));

vi.mock('../lib/auth-client', () => ({
  authClient: {
    useSession: () => mocks.session,
  },
}));

vi.mock('../lib/api', () => ({
  bibleApi: {
    getTranslations: mocks.getTranslations,
    getBooks: mocks.getBooks,
    getChapter: mocks.getChapter,
  },
  studyApi: {
    getAnnotations: mocks.getAnnotations,
    createHighlight: mocks.createHighlight,
    createNote: mocks.createNote,
    createBookmark: mocks.createBookmark,
    saveProgress: mocks.saveProgress,
  },
}));

import { BibleReadingPage } from './BibleReadingPage';

describe('BibleReadingPage study actions', () => {
  beforeEach(() => {
    cleanup();
    Object.values(mocks)
      .filter((mock): mock is ReturnType<typeof vi.fn> => typeof mock === 'function')
      .forEach((mock) => mock.mockReset());
    mocks.getTranslations.mockResolvedValue({ data: [] });
    mocks.getBooks.mockResolvedValue({
      data: [{
        id: 'book-genesis',
        translationId: 'translation-web',
        canonicalOrder: 1,
        name: 'Genesis',
        testament: 'OT',
        chapterCount: 1,
        canonProfile: 'PROTESTANT',
        abbreviation: 'Gen',
        createdAt: '',
      }],
    });
    mocks.getChapter.mockResolvedValue({
      data: {
        book: { id: 'book-genesis', name: 'Genesis' },
        chapter: 1,
        verses: [
          { id: 'verse-1', verseNumber: 1, text: 'In the beginning.' },
          { id: 'verse-2', verseNumber: 2, text: 'The earth was formless.' },
        ],
        navigation: { prevChapter: null, nextChapter: null },
      },
    });
    mocks.getAnnotations.mockResolvedValue({ data: [] });
    mocks.createHighlight.mockResolvedValue({ data: { id: 'highlight-1' } });
    mocks.createNote.mockResolvedValue({ data: { id: 'note-1' } });
    mocks.createBookmark.mockResolvedValue({ data: { id: 'bookmark-1' } });
    mocks.saveProgress.mockResolvedValue({ data: { id: 'progress-1' } });
  });

  it('creates a highlight for a selected verse range and saves private notes', async () => {
    render(
      <MemoryRouter initialEntries={['/bible/WEB/gen/1']}>
        <Routes>
          <Route path="/bible/:translation/:bookSlug/:chapter" element={<BibleReadingPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('In the beginning.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Select verse 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Select verse 2' }));
    expect(screen.getByText('Genesis 1:1–2 selected')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Highlight color'), { target: { value: 'green' } });
    fireEvent.click(screen.getByRole('button', { name: 'Highlight' }));
    expect((await screen.findByRole('status')).textContent).toContain('Passage highlighted green.');
    expect(mocks.createHighlight).toHaveBeenCalledWith(
      { startVerseId: 'verse-1', endVerseId: 'verse-2' },
      'green',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'A private reflection' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    expect((await screen.findByRole('status')).textContent).toContain('Private note saved.');
    expect(mocks.createNote).toHaveBeenCalledWith({
      title: null,
      content: 'A private reflection',
      passages: [{ startVerseId: 'verse-1', endVerseId: 'verse-2' }],
    });
  });

  const highlightedPassageWithNote = {
    passage: {
      id: 'passage-1',
      referenceLabel: 'Genesis 1:1',
      resolutionStatus: 'RESOLVED' as const,
      sourceBibleBookId: 'book-genesis',
      sourceStartVerseId: 'verse-1',
      sourceEndVerseId: 'verse-1',
      chapterNumber: 1,
      startVerseNumber: 1,
      endVerseNumber: 1,
    },
    highlights: [{ id: 'highlight-1', color: 'yellow' }],
    bookmarks: [],
    notes: [
      {
        id: 'note-1',
        title: 'My reflection',
        content: 'God created the heavens and the earth.',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
        notebook: null,
        tags: [],
        passages: [],
      },
    ],
  };

  const verseLine = () => screen.getByText('In the beginning.').closest('div')!;

  it('pops up attached notes when hovering a highlighted verse with a note', async () => {
    mocks.getAnnotations.mockResolvedValue({ data: [highlightedPassageWithNote] });

    render(
      <MemoryRouter initialEntries={['/bible/WEB/gen/1']}>
        <Routes>
          <Route path="/bible/:translation/:bookSlug/:chapter" element={<BibleReadingPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('In the beginning.');
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.mouseEnter(verseLine());
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip.textContent).toContain('Genesis 1:1');
    expect(tooltip.textContent).toContain('My reflection');
    expect(tooltip.textContent).toContain('God created the heavens and the earth.');
    expect(screen.getByRole('button', { name: 'Close note' })).toBeTruthy();

    // Moving the mouse onto the popup keeps it open.
    fireEvent.mouseLeave(verseLine());
    fireEvent.mouseEnter(tooltip);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(screen.getByRole('tooltip')).toBeTruthy();

    fireEvent.mouseLeave(tooltip);
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).toBeNull();
    });
  });

  it('dismisses the popup when clicking outside of it', async () => {
    mocks.getAnnotations.mockResolvedValue({ data: [highlightedPassageWithNote] });

    render(
      <MemoryRouter initialEntries={['/bible/WEB/gen/1']}>
        <Routes>
          <Route path="/bible/:translation/:bookSlug/:chapter" element={<BibleReadingPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('In the beginning.');
    fireEvent.mouseEnter(verseLine());
    expect(screen.getByRole('tooltip')).toBeTruthy();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('does not pop up notes for a highlighted verse without a note', async () => {
    mocks.getAnnotations.mockResolvedValue({
      data: [{ ...highlightedPassageWithNote, notes: [] }],
    });

    render(
      <MemoryRouter initialEntries={['/bible/WEB/gen/1']}>
        <Routes>
          <Route path="/bible/:translation/:bookSlug/:chapter" element={<BibleReadingPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('In the beginning.');
    fireEvent.mouseEnter(verseLine());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('does not pop up notes for a verse with a note but no highlight', async () => {
    mocks.getAnnotations.mockResolvedValue({
      data: [{ ...highlightedPassageWithNote, highlights: [] }],
    });

    render(
      <MemoryRouter initialEntries={['/bible/WEB/gen/1']}>
        <Routes>
          <Route path="/bible/:translation/:bookSlug/:chapter" element={<BibleReadingPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText('In the beginning.');
    fireEvent.mouseEnter(verseLine());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
