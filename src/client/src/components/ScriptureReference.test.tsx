// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getVerseByReference } = vi.hoisted(() => ({
  getVerseByReference: vi.fn(),
}));

vi.mock('../lib/api', () => ({
  bibleApi: { getVerseByReference },
}));

import { extractScriptureReferences, ScriptureReference } from './ScriptureReference';

describe('ScriptureReference', () => {
  beforeEach(() => {
    getVerseByReference.mockReset();
    getVerseByReference.mockResolvedValue({ data: { text: 'Samuel was anointed.' } });
  });

  it('extracts complete references and turns book abbreviations into canonical links', () => {
    expect(extractScriptureReferences('See 1 Sam. 16:13 and Revelation 14:1–5.')).toEqual([
      '1 Sam. 16:13',
      'Revelation 14:1–5',
    ]);

    render(
      <MemoryRouter>
        <ScriptureReference reference="1 Sam. 16:13" />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: '1 Sam. 16:13' }).getAttribute('href'))
      .toBe('/bible/WEB/1-samuel/16#verse-13');
  });

  it('loads a verse preview when hovered', async () => {
    render(
      <MemoryRouter>
        <ScriptureReference reference="Genesis 1:1" />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: 'Genesis 1:1' });
    fireEvent.mouseEnter(link.parentElement!);

    expect((await screen.findByRole('tooltip')).textContent).toContain('Samuel was anointed.');
    await waitFor(() => {
      expect(getVerseByReference).toHaveBeenCalledWith('Genesis', 1, 1);
    });
  });
});
