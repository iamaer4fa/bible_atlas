import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { authClient } from '../lib/auth-client';
import {
  ReadingProgress,
  StudyBookmark,
  StudyHighlight,
  StudyNote,
  StudyNotebook,
  StudyTag,
  studyApi,
} from '../lib/api';

type StudyTab = 'notes' | 'bookmarks' | 'highlights' | 'progress';

const tabs: { id: StudyTab; label: string }[] = [
  { id: 'notes', label: 'Notes' },
  { id: 'bookmarks', label: 'Bookmarks' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'progress', label: 'Reading progress' },
];

const highlightColorClasses: Record<string, string> = {
  yellow: 'bg-yellow-200',
  green: 'bg-green-200',
  blue: 'bg-blue-200',
  pink: 'bg-pink-200',
  purple: 'bg-purple-200',
};

export function StudyPage() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<StudyTab>('notes');
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [bookmarks, setBookmarks] = useState<StudyBookmark[]>([]);
  const [highlights, setHighlights] = useState<StudyHighlight[]>([]);
  const [progress, setProgress] = useState<ReadingProgress[]>([]);
  const [notebooks, setNotebooks] = useState<StudyNotebook[]>([]);
  const [tags, setTags] = useState<StudyTag[]>([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [notebookFilter, setNotebookFilter] = useState('');
  const [draft, setDraft] = useState<{
    id: string | null;
    title: string;
    content: string;
    notebookId: string;
    tagIds: string[];
  } | null>(null);
  const [notebookName, setNotebookName] = useState('');
  const [tagName, setTagName] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [noteResult, bookmarkResult, highlightResult, progressResult, notebookResult, tagResult] =
        await Promise.all([
          studyApi.listNotes({
            ...(appliedSearch ? { q: appliedSearch } : {}),
            ...(notebookFilter ? { notebookId: notebookFilter } : {}),
          }),
          studyApi.listBookmarks(),
          studyApi.listHighlights(),
          studyApi.getProgress(),
          studyApi.listNotebooks(),
          studyApi.listTags(),
        ]);
      setNotes(noteResult.data);
      setBookmarks(bookmarkResult.data);
      setHighlights(highlightResult.data);
      setProgress(progressResult.data);
      setNotebooks(notebookResult.data);
      setTags(tagResult.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load your study data');
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, notebookFilter]);

  useEffect(() => {
    if (!session?.user) return;
    void loadData();
  }, [session?.user, loadData]);

  const openNewNote = () => {
    setDraft({ id: null, title: '', content: '', notebookId: '', tagIds: [] });
    setError('');
  };

  const openEditNote = (note: StudyNote) => {
    setDraft({
      id: note.id,
      title: note.title ?? '',
      content: note.content,
      notebookId: note.notebook?.id ?? '',
      tagIds: note.tags.map(({ tag }) => tag.id),
    });
    setError('');
  };

  const saveNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || !draft.content.trim()) {
      setError('Write some note content before saving.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const input = {
        title: draft.title.trim() || null,
        content: draft.content,
        notebookId: draft.notebookId || null,
        tagIds: draft.tagIds,
      };
      if (draft.id) {
        await studyApi.updateNote(draft.id, input);
        setNotice('Note updated.');
      } else {
        await studyApi.createNote(input);
        setNotice('Note saved privately.');
      }
      setDraft(null);
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your note');
    } finally {
      setBusy(false);
    }
  };

  const deleteNote = async (note: StudyNote) => {
    if (!window.confirm('Delete this private note?')) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await studyApi.deleteNote(note.id);
      setNotice('Note deleted.');
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete the note');
    } finally {
      setBusy(false);
    }
  };

  const createNotebook = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!notebookName.trim()) return;
    setBusy(true);
    setError('');
    try {
      await studyApi.createNotebook(notebookName.trim());
      setNotebookName('');
      setNotice('Notebook created.');
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the notebook');
    } finally {
      setBusy(false);
    }
  };

  const createTag = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!tagName.trim()) return;
    setBusy(true);
    setError('');
    try {
      await studyApi.createTag(tagName.trim());
      setTagName('');
      setNotice('Tag created.');
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the tag');
    } finally {
      setBusy(false);
    }
  };

  const removeBookmark = async (bookmark: StudyBookmark) => {
    setBusy(true);
    setError('');
    try {
      await studyApi.deleteBookmark(bookmark.id);
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove the bookmark');
    } finally {
      setBusy(false);
    }
  };

  const removeHighlight = async (highlight: StudyHighlight) => {
    setBusy(true);
    setError('');
    try {
      await studyApi.deleteHighlight(highlight.id);
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not remove the highlight');
    } finally {
      setBusy(false);
    }
  };

  const deleteAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (deleteConfirmation !== 'DELETE MY ACCOUNT') {
      setError('Type DELETE MY ACCOUNT exactly to confirm account deletion.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    let accountDeleted = false;
    try {
      await studyApi.deleteAccount(deletePassword);
      accountDeleted = true;
      await authClient.signOut();
      navigate('/', { replace: true });
    } catch (cause) {
      setError(accountDeleted
        ? 'Your account was deleted, but signing out did not finish. Reload this page to clear the session.'
        : cause instanceof Error ? cause.message : 'Could not delete the account');
    } finally {
      setBusy(false);
    }
  };

  if (sessionPending) {
    return <p className="text-stone-600">Checking your private study space…</p>;
  }

  if (!session?.user) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardHeader>
          <CardTitle>My Study</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-stone-600">Sign in to access your private notes, bookmarks, highlights, and reading progress.</p>
          <Link to="/auth" className="mt-4 inline-flex rounded-lg bg-primary-600 px-4 py-2 font-medium text-white hover:bg-primary-700">
            Sign in
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">Private space</p>
          <h1 className="mt-1 text-3xl font-serif font-bold text-stone-900">My Study</h1>
          <p className="mt-2 text-stone-600">Your study records are private to your account.</p>
        </div>
        <Button onClick={openNewNote}>New note</Button>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-800">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="min-w-0 space-y-4">
          <nav className="flex flex-wrap gap-2 border-b border-stone-200 pb-3" aria-label="Study sections">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-current={activeTab === tab.id ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  activeTab === tab.id
                    ? 'bg-primary-50 text-primary-800'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {activeTab === 'notes' && (
            <>
              <form
                className="flex flex-col gap-3 sm:flex-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  setAppliedSearch(search.trim());
                }}
              >
                <Input
                  aria-label="Search notes"
                  placeholder="Search your notes"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <label className="sr-only" htmlFor="study-notebook-filter">Filter by notebook</label>
                <select
                  id="study-notebook-filter"
                  className="input sm:max-w-56"
                  value={notebookFilter}
                  onChange={(event) => setNotebookFilter(event.target.value)}
                >
                  <option value="">All notebooks</option>
                  {notebooks.map((notebook) => <option key={notebook.id} value={notebook.id}>{notebook.name}</option>)}
                </select>
                <Button type="submit" variant="outline">Search</Button>
              </form>

              {draft && (
                <Card>
                  <CardHeader><CardTitle>{draft.id ? 'Edit note' : 'New private note'}</CardTitle></CardHeader>
                  <CardContent>
                    <form onSubmit={saveNote} className="space-y-4">
                      <Input
                        label="Title (optional)"
                        maxLength={200}
                        value={draft.title}
                        onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                      />
                      <div>
                        <label className="label" htmlFor="study-note-content">Note</label>
                        <textarea
                          id="study-note-content"
                          className="input min-h-40 resize-y"
                          required
                          maxLength={50_000}
                          value={draft.content}
                          onChange={(event) => setDraft({ ...draft, content: event.target.value })}
                        />
                        <p className="mt-1 text-xs text-stone-500">Plain text only. Bible text is not copied into your note.</p>
                      </div>
                      <div>
                        <label className="label" htmlFor="study-note-notebook">Notebook</label>
                        <select
                          id="study-note-notebook"
                          className="input"
                          value={draft.notebookId}
                          onChange={(event) => setDraft({ ...draft, notebookId: event.target.value })}
                        >
                          <option value="">No notebook</option>
                          {notebooks.map((notebook) => <option key={notebook.id} value={notebook.id}>{notebook.name}</option>)}
                        </select>
                      </div>
                      {tags.length > 0 && (
                        <fieldset>
                          <legend className="label">Tags</legend>
                          <div className="flex flex-wrap gap-3">
                            {tags.map((tag) => (
                              <label key={tag.id} className="inline-flex items-center gap-2 text-sm text-stone-700">
                                <input
                                  type="checkbox"
                                  checked={draft.tagIds.includes(tag.id)}
                                  onChange={(event) => setDraft({
                                    ...draft,
                                    tagIds: event.target.checked
                                      ? [...draft.tagIds, tag.id]
                                      : draft.tagIds.filter((id) => id !== tag.id),
                                  })}
                                />
                                {tag.name}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" loading={busy}>Save note</Button>
                        <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}

              {loading ? <p className="py-8 text-center text-stone-500">Loading notes…</p> : notes.length === 0 ? (
                <Card><CardContent className="py-10 text-center text-stone-500">No notes match this view yet.</CardContent></Card>
              ) : (
                <div className="space-y-3">
                  {notes.map((note) => (
                    <Card key={note.id}>
                      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <CardTitle>{note.title || 'Untitled note'}</CardTitle>
                          <p className="mt-1 text-xs text-stone-500">
                            Updated {new Date(note.updatedAt).toLocaleDateString()}
                            {note.notebook ? ` · ${note.notebook.name}` : ''}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => openEditNote(note)}>Edit</Button>
                          <Button variant="ghost" size="sm" disabled={busy} onClick={() => void deleteNote(note)}>Delete</Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="whitespace-pre-wrap break-words text-stone-700">{note.content}</p>
                        {note.passages.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {note.passages.map(({ passage }) => (
                              <span key={passage.id} className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">
                                {passage.referenceLabel} · {passage.resolutionStatus.toLowerCase()}
                              </span>
                            ))}
                          </div>
                        )}
                        {note.tags.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {note.tags.map(({ tag }) => (
                              <span key={tag.id} className="rounded-full bg-primary-50 px-3 py-1 text-xs text-primary-800">{tag.name}</span>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'bookmarks' && (
            <div className="space-y-3">
              {loading ? <p className="py-8 text-center text-stone-500">Loading bookmarks…</p> : bookmarks.length === 0 ? (
                <Card><CardContent className="py-10 text-center text-stone-500">No bookmarked passages yet.</CardContent></Card>
              ) : bookmarks.map((bookmark) => (
                <Card key={bookmark.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-stone-900">{bookmark.passage.referenceLabel}</p>
                    <p className="text-sm text-stone-500">{bookmark.label || bookmark.passage.resolutionStatus.toLowerCase()}</p>
                  </div>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => void removeBookmark(bookmark)}>Remove</Button>
                </Card>
              ))}
            </div>
          )}

          {activeTab === 'highlights' && (
            <div className="space-y-3">
              {loading ? <p className="py-8 text-center text-stone-500">Loading highlights…</p> : highlights.length === 0 ? (
                <Card><CardContent className="py-10 text-center text-stone-500">No highlighted passages yet.</CardContent></Card>
              ) : highlights.map((highlight) => (
                <Card key={highlight.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className={`h-5 w-5 rounded border border-stone-300 ${highlightColorClasses[highlight.color] ?? 'bg-stone-200'}`} aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-stone-900">{highlight.passage.referenceLabel}</p>
                      <p className="text-sm text-stone-500">{highlight.color} · {highlight.passage.resolutionStatus.toLowerCase()}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => void removeHighlight(highlight)}>Remove</Button>
                </Card>
              ))}
            </div>
          )}

          {activeTab === 'progress' && (
            <div className="space-y-3">
              {loading ? <p className="py-8 text-center text-stone-500">Loading progress…</p> : progress.length === 0 ? (
                <Card><CardContent className="py-10 text-center text-stone-500">Reading progress will appear after you mark a chapter read.</CardContent></Card>
              ) : progress.map((item) => (
                <Card key={item.id}>
                  <p className="font-semibold text-stone-900">
                    {item.sourceBibleBook?.name ?? 'Bible book'} {item.chapterNumber}
                    {item.lastVerseNumber ? `:${item.lastVerseNumber}` : ''}
                  </p>
                  <p className="mt-1 text-sm text-stone-500">
                    {item.sourceTranslation?.abbreviation ?? 'Translation'}
                    {item.completedAt ? ' · Chapter marked read' : ' · In progress'}
                    {' · '}Updated {new Date(item.updatedAt).toLocaleDateString()}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Your study space</CardTitle></CardHeader>
            <CardContent>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-stone-600">Notes</dt><dd className="font-semibold">{notes.length}</dd></div>
                <div className="flex justify-between"><dt className="text-stone-600">Bookmarks</dt><dd className="font-semibold">{bookmarks.length}</dd></div>
                <div className="flex justify-between"><dt className="text-stone-600">Highlights</dt><dd className="font-semibold">{highlights.length}</dd></div>
                <div className="flex justify-between"><dt className="text-stone-600">Chapters tracked</dt><dd className="font-semibold">{progress.length}</dd></div>
              </dl>
              <Link to="/bible" className="mt-4 inline-block text-sm font-medium text-primary-700 hover:underline">Open Bible reader</Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Organize</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={createNotebook} className="space-y-2">
                <label className="label" htmlFor="new-notebook">New notebook</label>
                <div className="flex gap-2">
                  <Input id="new-notebook" aria-label="New notebook" maxLength={100} value={notebookName} onChange={(event) => setNotebookName(event.target.value)} />
                  <Button type="submit" size="sm" disabled={busy || !notebookName.trim()}>Add</Button>
                </div>
              </form>
              <form onSubmit={createTag} className="space-y-2">
                <label className="label" htmlFor="new-tag">New tag</label>
                <div className="flex gap-2">
                  <Input id="new-tag" aria-label="New tag" maxLength={50} value={tagName} onChange={(event) => setTagName(event.target.value)} />
                  <Button type="submit" size="sm" disabled={busy || !tagName.trim()}>Add</Button>
                </div>
              </form>
              {notebooks.length > 0 && (
                <ul className="space-y-1 text-sm text-stone-600">
                  {notebooks.map((notebook) => <li key={notebook.id}>{notebook.name} <span className="text-stone-400">({notebook._count?.notes ?? 0})</span></li>)}
                </ul>
              )}
              {tags.length > 0 && <p className="text-xs text-stone-500">{tags.length} personal tag{tags.length === 1 ? '' : 's'}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Privacy and portability</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-stone-600">Download your notes and study records as JSON. Bible text and authentication secrets are not included.</p>
              <a
                href={studyApi.exportUrl()}
                className="inline-flex rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                Download my data
              </a>
              <details className="rounded-lg border border-red-200 p-3">
                <summary className="cursor-pointer text-sm font-semibold text-red-800">Delete my account</summary>
                <p className="mt-3 text-xs leading-relaxed text-stone-600">
                  This permanently deletes your account and private notes, highlights, bookmarks, notebooks, tags, and reading progress. Editorial audit history is retained with the actor account detached.
                </p>
                <form onSubmit={deleteAccount} className="mt-3 space-y-3">
                  <Input
                    label="Current password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={deletePassword}
                    onChange={(event) => setDeletePassword(event.target.value)}
                  />
                  <Input
                    label="Type DELETE MY ACCOUNT"
                    autoComplete="off"
                    required
                    value={deleteConfirmation}
                    onChange={(event) => setDeleteConfirmation(event.target.value)}
                  />
                  <Button type="submit" variant="outline" loading={busy} className="border-red-300 text-red-800 hover:bg-red-50">
                    Permanently delete account
                  </Button>
                </form>
              </details>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
