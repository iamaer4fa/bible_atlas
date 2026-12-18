// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { BiblicalCharacter } from '../lib/api';

const { getCharacters } = vi.hoisted(() => ({
  getCharacters: vi.fn(),
}));

vi.mock('../lib/api', () => ({
  bibleApi: { getCharacters },
}));

import { CharacterSearchPage } from './CharacterSearchPage';

function makeCharacter(index: number): BiblicalCharacter {
  return {
    id: `character-${index}`,
    canonicalName: `Character ${index}`,
    slug: `character-${index}`,
    description: null,
    characterCategory: 'human',
    biography: null,
    dataStatus: 'verified',
    primaryTranslationId: null,
    createdAt: '',
    updatedAt: '',
    aliases: [],
    primaryTranslation: null,
    _count: {
      mentions: 0,
      sourceRelationships: 0,
      targetRelationships: 0,
      eventParticipants: 0,
      genealogyParent: 0,
      genealogyChild: 0,
    },
  };
}

describe('CharacterSearchPage', () => {
  beforeEach(() => {
    getCharacters.mockReset();
  });

  it('loads and displays all characters across paginated API responses', async () => {
    getCharacters
      .mockResolvedValueOnce({
        data: Array.from({ length: 100 }, (_, index) => makeCharacter(index)),
        meta: { total: 301, limit: 100, offset: 0, hasMore: true },
      })
      .mockResolvedValueOnce({
        data: Array.from({ length: 100 }, (_, index) => makeCharacter(index + 100)),
        meta: { total: 301, limit: 100, offset: 100, hasMore: true },
      })
      .mockResolvedValueOnce({
        data: Array.from({ length: 101 }, (_, index) => makeCharacter(index + 200)),
        meta: { total: 301, limit: 100, offset: 200, hasMore: false },
      });

    render(
      <MemoryRouter>
        <CharacterSearchPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('301 of 301 characters shown')).toBeTruthy();
    expect(screen.getAllByRole('link')).toHaveLength(301);
    expect(getCharacters.mock.calls).toEqual([
      [{ limit: 100, offset: 0 }],
      [{ limit: 100, offset: 100 }],
      [{ limit: 100, offset: 200 }],
    ]);
  });
});
