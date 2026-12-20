import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bibleApi, fetchApi } from './api';

describe('bibleApi', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('uses same-origin API paths by default', async () => {
    await bibleApi.getBooks({ translation: 'WEB' });
    await bibleApi.getCharacters({ limit: 100, offset: 0 });
    await bibleApi.getCharacter('144000');
    await bibleApi.getVerseByReference('1 Samuel', 16, 13);

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/books?translation=WEB',
      '/api/characters?limit=100&offset=0',
      '/api/characters/144000',
      '/api/verses/by-reference/1-samuel/16/13?translation=WEB',
    ]);
  });

  it('handles no-content API responses without attempting to parse JSON', async () => {
    const json = vi.fn();
    fetchMock.mockResolvedValueOnce({ ok: true, status: 204, json });

    await expect(fetchApi<void>('/api/study/bookmarks/bookmark-1', { method: 'DELETE' }))
      .resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
  });
});
