import { useEffect, useRef, useState } from 'react';

export interface VerseNote {
  id: string;
  title: string | null;
  content: string;
  updatedAt: string;
  referenceLabel: string;
  color: string | undefined;
}

export interface VerseNotePopupProps {
  notes: VerseNote[];
  x: number;
  y: number;
  onClose: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

// Default size: small enough not to hide the surrounding verses.
export const DEFAULT_WIDTH = 280;
export const DEFAULT_HEIGHT = 200;
export const GAP = 10;

export function VerseNotePopup({
  notes,
  x: startX,
  y: startY,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: VerseNotePopupProps) {
  const [position, setPosition] = useState({ x: startX, y: startY });
  const containerRef = useRef<HTMLDivElement>(null);

  // Open near the cursor, flip away from viewport edges and stay on-screen.
  useEffect(() => {
    let x = startX + GAP;
    let y = startY + GAP;
    if (x + DEFAULT_WIDTH > window.innerWidth) x = startX - DEFAULT_WIDTH - GAP;
    if (y + DEFAULT_HEIGHT > window.innerHeight) y = startY - DEFAULT_HEIGHT - GAP;
    x = Math.max(GAP, Math.min(x, window.innerWidth - DEFAULT_WIDTH - GAP));
    y = Math.max(GAP, Math.min(y, window.innerHeight - DEFAULT_HEIGHT - GAP));
    setPosition({ x, y });
  }, [startX, startY]);

  // Dismiss when clicking/tapping outside the popup.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [onClose]);

  return (
    <div
      ref={containerRef}
      role="tooltip"
      aria-label="Verse note"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="fixed z-50 animate-scale-in"
      style={{ left: position.x, top: position.y, width: DEFAULT_WIDTH, maxHeight: DEFAULT_HEIGHT }}
    >
      <div className="rounded-lg border border-stone-200 bg-white shadow-lg p-3 overflow-y-auto scrollbar-thin text-sm">
        <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
          <h4 className="font-semibold text-stone-900">Verse Note</h4>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onClose();
            }}
            aria-label="Close note"
            className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-900 transition-colors"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <div className="space-y-3">
          {notes.map((note) => (
            <div key={note.id} className="space-y-1 last:mb-0">
              <p className="text-xs font-medium text-stone-600 truncate" title={note.referenceLabel}>
                {note.referenceLabel}
              </p>
              <div className="flex items-start gap-1.5">
                {note.color && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0 mt-0.5"
                    aria-hidden="true"
                    style={{ backgroundColor: note.color }}
                  />
                )}
                <div className="flex-1 min-w-0">
                  {note.title && <h5 className="font-semibold text-stone-900 leading-none">{note.title}</h5>}
                  <p className="text-stone-700 whitespace-pre-wrap break-words">{note.content}</p>
                  <p className="text-[10px] text-stone-400 mt-1">
                    Updated {new Date(note.updatedAt).toLocaleString(undefined, {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
        {/* <div className="mt-3 pt-2 border-t border-stone-100 flex items-center justify-between">
          <span className="text-[10px] text-stone-400">Scroll if needed</span>
        </div> */}
      </div>
    </div>
  );
}
