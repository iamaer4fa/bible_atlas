// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  session: { data: { user: { id: 'editor-1', role: 'ADMIN' } } },
  listBooks: vi.fn(),
  listVerses: vi.fn(),
}));

vi.mock('../lib/auth-client', () => ({
  authClient: { useSession: () => mocks.session },
}));

vi.mock('../lib/api', () => ({
  passageMappingApi: {
    listBooks: mocks.listBooks,
    listVerses: mocks.listVerses,
    updateBook: vi.fn(),
    updateVerse: vi.fn(),
    updateAlignment: vi.fn(),
  },
}));

import { PassageMappingReview } from './PassageMappingReview';

describe('PassageMappingReview', () => {
  beforeEach(() => {
    mocks.listBooks.mockReset();
    mocks.listVerses.mockReset();
    mocks.listBooks.mockResolvedValue({
      data: [{
        id: 'bible-book-1',
        name: 'Genesis',
        abbreviation: 'Gen',
        canonicalOrder: 1,
        chapterCount: 1,
        translation: { id: 'translation-1', name: 'Example', abbreviation: 'EX' },
        passageMapping: {
          id: 'mapping-1',
          status: 'PENDING',
          canonProfileId: 'profile-1',
          canonicalBookId: 'canonical-genesis',
          versificationSchemeId: 'scheme-1',
          source: null,
          reviewNote: null,
          reviewedAt: null,
          canonProfile: { id: 'profile-1', name: 'Profile' },
          canonicalBook: { id: 'canonical-genesis', name: 'Genesis' },
          versificationScheme: { id: 'scheme-1', name: 'Scheme' },
          reviewer: null,
        },
      }],
      references: {
        profiles: [{
          id: 'profile-1',
          name: 'Profile',
          books: [{ canonicalBook: { id: 'canonical-genesis', name: 'Genesis' } }],
          versificationSchemes: [{ id: 'scheme-1', name: 'Scheme' }],
        }],
      },
    });
    mocks.listVerses.mockResolvedValue({
      data: [{
        id: 'source-verse-1',
        chapterNumber: 1,
        verseNumber: 1,
        alignments: [],
      }],
      bookMapping: {
        id: 'mapping-1',
        status: 'PENDING',
        canonProfileId: 'profile-1',
        canonicalBookId: 'canonical-genesis',
      },
      canonicalChapters: [1],
      canonicalVerses: [{ id: 'canonical-verse-1', chapterNumber: 1, verseNumber: 1 }],
    });
  });

  it('does not preselect a canonical verse just because its number matches the source verse', async () => {
    render(<PassageMappingReview />);

    const canonicalChapter = await screen.findByLabelText('Canonical chapter for candidates');
    await waitFor(() => expect((canonicalChapter as HTMLSelectElement).disabled).toBe(false));
    fireEvent.change(canonicalChapter, { target: { value: '1' } });

    fireEvent.click(await screen.findByRole('button', { name: 'Add alignment candidate' }));
    const canonicalVerse = await screen.findByLabelText('Canonical verse') as HTMLSelectElement;
    expect(canonicalVerse.value).toBe('');
    expect(screen.getByRole('option', { name: '1:1' })).toBeTruthy();
  });
});
