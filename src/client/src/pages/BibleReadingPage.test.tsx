// @vitest-environment jsdom

import { fireEvent, render, screen } from '@testing-library/react';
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
});
