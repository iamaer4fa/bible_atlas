// @vitest-environment jsdom

import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getCharacter: vi.fn(),
  getCharacterMentions: vi.fn(),
  getCharacterRelationships: vi.fn(),
  getCharacterEvents: vi.fn(),
  getCharacterGenealogy: vi.fn(),
}));

vi.mock('../lib/api', () => ({
  bibleApi: mocks,
}));

import { CharacterProfilePage } from './CharacterProfilePage';

describe('CharacterProfilePage', () => {
  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.getCharacter.mockResolvedValue({
      data: {
        id: 'character-id',
        canonicalName: '144,000',
        slug: '144000',
        description: 'The sealed servants described in Revelation.',
        characterCategory: 'group',
        biography: 'Revelation 7:1–8 describes the sealed servants.',
        dataStatus: 'verified',
        primaryTranslationId: 'web',
        createdAt: '',
        updatedAt: '',
        aliases: [],
        primaryTranslation: null,
        _count: {
          mentions: 2,
          sourceRelationships: 0,
          targetRelationships: 0,
          eventParticipants: 0,
          genealogyParent: 0,
          genealogyChild: 0,
        },
      },
    });
    mocks.getCharacterMentions.mockResolvedValue({
      data: [],
      meta: { total: 0, limit: 200, offset: 0, hasMore: false },
    });
    mocks.getCharacterRelationships.mockResolvedValue({ data: [] });
    mocks.getCharacterEvents.mockResolvedValue({ data: [] });
    mocks.getCharacterGenealogy.mockImplementation(async (_id: string, direction: string) => ({
      data: direction === 'ancestors' ? { ancestors: [] } : { descendants: [] },
    }));
  });

  it('loads the full profile by slug and displays summary separately from biography', async () => {
    render(
      <MemoryRouter initialEntries={['/characters/144000']}>
        <Routes>
          <Route path="/characters/:slug" element={<CharacterProfilePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findAllByText('The sealed servants described in Revelation.')).toHaveLength(2);
    expect(mocks.getCharacter).toHaveBeenCalledWith('144000');
    expect(mocks.getCharacterMentions).toHaveBeenCalledWith('character-id', { limit: 1000 });

    fireEvent.click(screen.getByRole('tab', { name: 'Biblical Biography' }));
    expect(await screen.findByText(/describes the sealed servants/)).toBeTruthy();
  });
});
