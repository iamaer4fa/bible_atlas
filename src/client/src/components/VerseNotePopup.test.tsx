// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { VerseNotePopup } from './VerseNotePopup';

afterEach(() => cleanup());

describe('VerseNotePopup', () => {
  const notes = [
    {
      id: 'note-1',
      title: 'My reflection',
      content: 'God created the heavens and the earth.',
      updatedAt: '2026-01-01T00:00:00Z',
      referenceLabel: 'Genesis 1:1',
      color: 'yellow',
    },
    {
      id: 'note-2',
      title: null,
      content: 'A longer note without a title that should wrap within the popup.',
      updatedAt: '2026-01-02T00:00:00Z',
      referenceLabel: 'Genesis 1:2',
      color: undefined,
    },
  ];

  it('renders the notes with reference labels, titles and content', () => {
    render(<VerseNotePopup notes={notes} x={100} y={100} onClose={vi.fn()} />);

    expect(screen.getByRole('tooltip')).toBeTruthy();
    expect(screen.getByText('Verse Note')).toBeTruthy();
    expect(screen.getByText('Genesis 1:1')).toBeTruthy();
    expect(screen.getByText('My reflection')).toBeTruthy();
    expect(screen.getByText('God created the heavens and the earth.')).toBeTruthy();
    expect(screen.getByText('Genesis 1:2')).toBeTruthy();
    expect(screen.getByText('A longer note without a title that should wrap within the popup.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Close note' })).toBeTruthy();
  });

  it('calls onClose when the close button is clicked', () => {
    const onClose = vi.fn();
    render(<VerseNotePopup notes={notes} x={100} y={100} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close note' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
