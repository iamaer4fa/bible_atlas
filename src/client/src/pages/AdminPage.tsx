import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { authClient } from '../lib/auth-client';
import { fetchApi } from '../lib/api';
import { PassageMappingReview } from './PassageMappingReview';

type EntityType = 'character' | 'alias' | 'relationship' | 'genealogy' | 'event' | 'location' | 'eventParticipant' | 'eventLocation';
type RevisionStatus = 'PENDING' | 'PUBLISHED' | 'REJECTED';
type Revision = {
  id: string;
  entityType: string;
  entityId: string;
  revisionNumber: number;
  operation: string;
  status: RevisionStatus;
  changeReason: string;
  previousValues: Record<string, unknown> | null;
  newValues: Record<string, unknown>;
  actorName: string;
  createdAt: string;
  reviews: { decision: string; actorName: string; note: string | null; createdAt: string }[];
  scriptureEvidence?: {
    verseId: string;
    reference: string;
    text: string;
    evidenceType: string;
    supportingNote: string | null;
  }[];
};
type ReferenceData = {
  characters: { id: string; canonicalName: string; slug: string; dataStatus: string }[];
  books: { id: string; name: string; canonicalOrder: number; chapterCount: number }[];
  events: { id: string; name: string }[];
  locations: { id: string; name: string }[];
};
type ContentItem = { id: string; label: string; status: string };
type UserRow = {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'EDITOR' | 'ADMIN';
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
};
type Field = {
  key: string;
  label: string;
  kind?: 'text' | 'textarea' | 'number' | 'boolean' | 'character' | 'choice' | 'event' | 'location';
  choices?: string[];
  required?: boolean;
};

const entityOptions: { value: EntityType; label: string }[] = [
  { value: 'character', label: 'Character' },
  { value: 'alias', label: 'Character alias' },
  { value: 'relationship', label: 'Relationship' },
  { value: 'genealogy', label: 'Genealogy edge' },
  { value: 'event', label: 'Event' },
  { value: 'location', label: 'Place' },
  { value: 'eventParticipant', label: 'Event participant' },
  { value: 'eventLocation', label: 'Event place link' },
];

const fieldsByType: Record<EntityType, Field[]> = {
  character: [
    { key: 'canonicalName', label: 'Canonical name', required: true },
    { key: 'slug', label: 'Slug', required: true },
    { key: 'characterCategory', label: 'Category', kind: 'choice', choices: ['human', 'divine', 'angelic', 'group', 'symbolic'], required: true },
    { key: 'description', label: 'Short description', kind: 'textarea' },
    { key: 'biography', label: 'Biography', kind: 'textarea' },
    { key: 'dataStatus', label: 'Review status', kind: 'choice', choices: ['draft', 'verified', 'disputed', 'merged', 'archived'] },
    { key: 'primaryTranslationId', label: 'Primary translation ID (optional)' },
  ],
  alias: [
    { key: 'characterId', label: 'Character', kind: 'character', required: true },
    { key: 'alias', label: 'Alias', required: true },
    { key: 'language', label: 'Language', required: true },
    { key: 'aliasType', label: 'Alias type', required: true },
    { key: 'sourceReference', label: 'Source reference' },
    { key: 'isPrimary', label: 'Primary alias', kind: 'boolean' },
  ],
  relationship: [
    { key: 'sourceCharacterId', label: 'Source character (parent for “parent”)', kind: 'character', required: true },
    { key: 'relationshipType', label: 'Relationship type', required: true },
    { key: 'targetCharacterId', label: 'Related character (child for “parent”)', kind: 'character', required: true },
    { key: 'relationshipDirection', label: 'Direction', kind: 'choice', choices: ['unidirectional', 'bidirectional'], required: true },
    { key: 'evidenceStatus', label: 'Evidence category', required: true },
    { key: 'confidence', label: 'Confidence (0–1)', kind: 'number', required: true },
    { key: 'description', label: 'Editorial note', kind: 'textarea' },
  ],
  genealogy: [
    { key: 'parentId', label: 'Parent', kind: 'character', required: true },
    { key: 'childId', label: 'Child', kind: 'character', required: true },
    { key: 'spouseId', label: 'Spouse (optional)', kind: 'character' },
    { key: 'generationNumber', label: 'Generation number (optional)', kind: 'number' },
    { key: 'confidence', label: 'Confidence (0–1)', kind: 'number', required: true },
    { key: 'notes', label: 'Editorial note', kind: 'textarea' },
  ],
  event: [
    { key: 'name', label: 'Event name', required: true },
    { key: 'description', label: 'Description', kind: 'textarea' },
    { key: 'chronologyStart', label: 'Chronology start (BCE/CE year)', kind: 'number' },
    { key: 'chronologyEnd', label: 'Chronology end (BCE/CE year)', kind: 'number' },
    { key: 'chronologyType', label: 'Chronology type' },
    { key: 'confidence', label: 'Confidence (0–1)', kind: 'number', required: true },
    { key: 'notes', label: 'Editorial note', kind: 'textarea' },
  ],
  location: [
    { key: 'name', label: 'Place name', required: true },
    { key: 'description', label: 'Description', kind: 'textarea' },
    { key: 'ancientRegion', label: 'Ancient region' },
    { key: 'modernIdentification', label: 'Modern identification' },
    { key: 'latitude', label: 'Latitude', kind: 'number' },
    { key: 'longitude', label: 'Longitude', kind: 'number' },
    { key: 'locationConfidence', label: 'Location confidence' },
    { key: 'notes', label: 'Editorial note', kind: 'textarea' },
  ],
  eventParticipant: [
    { key: 'eventId', label: 'Event', kind: 'event', required: true },
    { key: 'characterId', label: 'Character', kind: 'character', required: true },
    { key: 'role', label: 'Role in event', required: true },
    { key: 'evidenceReference', label: 'Legacy citation (optional)' },
  ],
  eventLocation: [
    { key: 'eventId', label: 'Event', kind: 'event', required: true },
    { key: 'locationId', label: 'Place', kind: 'location', required: true },
    { key: 'evidenceReference', label: 'Legacy citation (optional)' },
  ],
};

const emptyValues: Record<EntityType, Record<string, unknown>> = {
  character: { canonicalName: '', slug: '', characterCategory: 'human', description: null, biography: null, dataStatus: 'draft', primaryTranslationId: null },
  alias: { characterId: '', alias: '', language: 'en', aliasType: 'alternate_name', sourceReference: null, isPrimary: false, archived: false },
  relationship: { sourceCharacterId: '', targetCharacterId: '', relationshipType: 'parent', relationshipDirection: 'unidirectional', evidenceStatus: 'scripture', description: null, confidence: 0.8, evidences: [], archived: false },
  genealogy: { parentId: '', childId: '', spouseId: null, sourceType: 'bible_atlas_editorial', verseId: null, generationNumber: null, confidence: 0.9, notes: null, archived: false },
  event: { name: '', description: null, chronologyStart: null, chronologyEnd: null, chronologyType: null, confidence: 0.7, notes: null, archived: false },
  location: { name: '', description: null, ancientRegion: null, modernIdentification: null, latitude: null, longitude: null, locationConfidence: null, notes: null, archived: false },
  eventParticipant: { eventId: '', characterId: '', role: 'participant', evidenceReference: null, verseId: null, archived: false },
  eventLocation: { eventId: '', locationId: '', evidenceReference: null, verseId: null, archived: false },
};

function getRole(user: unknown): string | undefined {
  if (typeof user !== 'object' || user === null || !('role' in user)) return undefined;
  return typeof user.role === 'string' ? user.role : undefined;
}

function inputClass() {
  return 'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100';
}

async function loadRevisions(status: RevisionStatus) {
  const search = new URLSearchParams({ status, limit: '100' });
  return fetchApi<{ data: Revision[] }>(`/api/admin/revisions?${search}`);
}

export function AdminPage() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const role = getRole(session?.user);
  const canEdit = role === 'EDITOR' || role === 'ADMIN';
  const isAdmin = role === 'ADMIN';
  const [tab, setTab] = useState<'review' | 'content' | 'mappings' | 'users'>('review');
  const [statusFilter, setStatusFilter] = useState<RevisionStatus>('PENDING');
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [selectedRevision, setSelectedRevision] = useState<Revision | null>(null);
  const [references, setReferences] = useState<ReferenceData>({ characters: [], books: [], events: [], locations: [] });
  const [contentType, setContentType] = useState<EntityType>('character');
  const [contentOperation, setContentOperation] = useState<'CREATE' | 'UPDATE' | 'ARCHIVE' | 'RESTORE'>('CREATE');
  const [contentId, setContentId] = useState('');
  const [contentSearch, setContentSearch] = useState('');
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [values, setValues] = useState<Record<string, unknown>>({ ...emptyValues.character });
  const [changeReason, setChangeReason] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [users, setUsers] = useState<UserRow[]>([]);
  const [userEdits, setUserEdits] = useState<Record<string, { role: UserRow['role']; isActive: boolean; reason: string }>>({});
  const [newUser, setNewUser] = useState<{ name: string; email: string; role: UserRow['role']; password: string; changeReason: string }>({
    name: '', email: '', role: 'USER', password: '', changeReason: '',
  });
  const [creating, setCreating] = useState(false);
  const [evidenceBook, setEvidenceBook] = useState('');
  const [evidenceChapter, setEvidenceChapter] = useState('1');
  const [evidenceVerse, setEvidenceVerse] = useState('1');
  const [evidenceType, setEvidenceType] = useState('direct_statement');
  const [evidenceNote, setEvidenceNote] = useState('');
  const [evidenceLabels, setEvidenceLabels] = useState<Record<string, string>>({});
  const [genealogyVerseLabel, setGenealogyVerseLabel] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const fields = useMemo(
    () => fieldsByType[contentType].filter((field) => field.key !== 'dataStatus' || isAdmin),
    [contentType, isAdmin],
  );
  const evidences = Array.isArray(values.evidences)
    ? values.evidences as { verseId: string; evidenceType: string; supportingNote: string | null }[]
    : [];

  const refreshRevisions = useCallback(async () => {
    const result = await loadRevisions(statusFilter);
    setRevisions(result.data);
  }, [statusFilter]);

  const refreshUsers = useCallback(async () => {
    const result = await fetchApi<{ data: UserRow[] }>('/api/admin/users?limit=100');
    setUsers(result.data);
    setUserEdits(Object.fromEntries(result.data.map((user) => [user.id, {
      role: user.role,
      isActive: user.isActive,
      reason: 'Administrative role or account status change',
    }])));
  }, []);

  useEffect(() => {
    if (!canEdit) return;
    let active = true;
    Promise.all([
      fetchApi<{ data: ReferenceData }>('/api/admin/reference-data'),
      loadRevisions(statusFilter),
    ]).then(([referenceResult, revisionResult]) => {
      if (!active) return;
      setReferences(referenceResult.data);
      setEvidenceBook(referenceResult.data.books[0]?.id ?? '');
      setRevisions(revisionResult.data);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not load editorial data');
    });
    return () => { active = false; };
  }, [canEdit, statusFilter]);

  useEffect(() => {
    if (tab === 'users' && isAdmin) {
      refreshUsers().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Could not load users'));
    }
  }, [tab, isAdmin, refreshUsers]);

  const resetValues = (entityType: EntityType) => {
    setValues({ ...emptyValues[entityType] });
    setContentId('');
    setEvidenceLabels({});
    setGenealogyVerseLabel('');
  };

  const loadContent = async (id: string) => {
    setError('');
    setNotice('');
    try {
      const result = await fetchApi<{ data: {
        id: string;
        values: Record<string, unknown>;
        archived: boolean;
        scriptureReferences: Record<string, string>;
        scriptureReference: string | null;
      } }>(
        `/api/admin/content/${contentType}/${id}`,
      );
      setContentId(id);
      setValues(result.data.values);
      setEvidenceLabels(result.data.scriptureReferences);
      setGenealogyVerseLabel(
        result.data.scriptureReference
        ?? (typeof result.data.values.verseId === 'string' ? result.data.values.verseId : ''),
      );
      setContentOperation(result.data.archived ? 'RESTORE' : 'UPDATE');
      setNotice('Current content loaded. Imported provenance fields are not editable here.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load content');
    }
  };

  const findContent = async () => {
    setError('');
    try {
      const params = new URLSearchParams({ entityType: contentType, limit: '100' });
      if (contentSearch.trim()) params.set('q', contentSearch.trim());
      const result = await fetchApi<{ data: ContentItem[] }>(`/api/admin/content?${params}`);
      setContentItems(result.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not find content');
    }
  };

  const openRevision = async (revision: Revision) => {
    setError('');
    try {
      const result = await fetchApi<{ data: Revision }>(`/api/admin/revisions/${revision.id}`);
      setSelectedRevision(result.data);
      setReviewNote('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load revision');
    }
  };

  const reviewRevision = async (action: 'approve' | 'reject') => {
    if (!selectedRevision) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fetchApi(`/api/admin/revisions/${selectedRevision.id}/${action}`, {
        method: 'POST',
        body: JSON.stringify({ note: reviewNote }),
      });
      setNotice(`Revision ${action === 'approve' ? 'published' : 'rejected'}.`);
      setSelectedRevision(null);
      await refreshRevisions();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `Could not ${action} revision`);
    } finally {
      setBusy(false);
    }
  };

  const revertRevision = async () => {
    if (!selectedRevision || reviewNote.trim().length < 8) {
      setError('Enter a reason of at least 8 characters before reverting.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fetchApi(`/api/admin/revisions/${selectedRevision.id}/revert`, {
        method: 'POST',
        body: JSON.stringify({ changeReason: reviewNote }),
      });
      setNotice('A new corrective revision was published; prior history remains intact.');
      setSelectedRevision(null);
      await refreshRevisions();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not revert revision');
    } finally {
      setBusy(false);
    }
  };

  const lookupVerse = async () => {
    setError('');
    const params = new URLSearchParams({
      bookId: evidenceBook,
      chapter: evidenceChapter,
      verse: evidenceVerse,
    });
    try {
      const result = await fetchApi<{ data: { id: string; text: string; chapterNumber: number; verseNumber: number; book: { name: string } } }>(
        `/api/admin/verses/lookup?${params}`,
      );
      const label = `${result.data.book.name} ${result.data.chapterNumber}:${result.data.verseNumber}`;
      if (contentType === 'genealogy') {
        setValues((current) => ({ ...current, verseId: result.data.id }));
        setGenealogyVerseLabel(`${label} — ${result.data.text}`);
      } else if (contentType === 'eventParticipant' || contentType === 'eventLocation') {
        setValues((current) => ({ ...current, verseId: result.data.id, evidenceReference: label }));
        setGenealogyVerseLabel(`${label} — ${result.data.text}`);
      } else {
        setEvidenceLabels((current) => ({ ...current, [result.data.id]: label }));
        setValues((current) => {
          const currentEvidence = Array.isArray(current.evidences)
            ? current.evidences as { verseId: string; evidenceType: string; supportingNote: string | null }[]
            : [];
          if (currentEvidence.some((item) => item.verseId === result.data.id)) return current;
          return {
            ...current,
            evidences: [...currentEvidence, {
              verseId: result.data.id,
              evidenceType,
              supportingNote: evidenceNote.trim() || null,
            }],
          };
        });
        setNotice(`Added Scripture evidence: ${label}`);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not resolve Scripture reference');
    }
  };

  const submitChange = async (event: FormEvent) => {
    event.preventDefault();
    if (changeReason.trim().length < 8) {
      setError('Provide a reason of at least 8 characters for the change.');
      return;
    }
    if (contentOperation !== 'CREATE' && !contentId) {
      setError('Load a record before updating, archiving, or restoring it.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const submittedValues = contentOperation === 'ARCHIVE' || contentOperation === 'RESTORE' ? {} : { ...values };
      delete submittedValues.archived;
      if (!isAdmin && contentType === 'character') delete submittedValues.dataStatus;
      const result = await fetchApi<{ data: { id: string; status: RevisionStatus } }>('/api/admin/changes', {
        method: 'POST',
        body: JSON.stringify({
          entityType: contentType,
          ...(contentOperation !== 'CREATE' ? { entityId: contentId } : {}),
          operation: contentOperation,
          values: submittedValues,
          changeReason: changeReason.trim(),
        }),
      });
      setNotice(result.data.status === 'PUBLISHED' ? 'Change published.' : 'Change submitted for administrator review.');
      setChangeReason('');
      await refreshRevisions();
      if (contentOperation === 'CREATE') resetValues(contentType);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not submit editorial change');
    } finally {
      setBusy(false);
    }
  };

  const saveUser = async (user: UserRow) => {
    const edit = userEdits[user.id];
    if (!edit || edit.reason.trim().length < 8) {
      setError('Provide a reason of at least 8 characters for the account change.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fetchApi(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: edit.role, isActive: edit.isActive, changeReason: edit.reason }),
      });
      setNotice(`Updated access for ${user.email}.`);
      await refreshUsers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update user');
    } finally {
      setBusy(false);
    }
  };

  const createUser = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (newUser.changeReason.trim().length < 8) {
      setError('Provide a reason of at least 8 characters for creating the account.');
      return;
    }
    setCreating(true);
    try {
      await fetchApi(`/api/admin/users`, {
        method: 'POST',
        body: JSON.stringify({
          name: newUser.name.trim(),
          email: newUser.email.trim().toLowerCase(),
          role: newUser.role,
          password: newUser.password,
          changeReason: newUser.changeReason.trim(),
        }),
      });
      setNotice(`Created account for ${newUser.email}.`);
      setNewUser({ name: '', email: '', role: 'USER', password: '', changeReason: '' });
      await refreshUsers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create user');
    } finally {
      setCreating(false);
    }
  };

  if (sessionPending) return <p className="text-stone-600">Checking access…</p>;
  if (!canEdit) {
    return (
      <section className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 p-6">
        <h1 className="text-2xl font-semibold text-stone-900">Administration</h1>
        <p className="mt-2 text-stone-700">This area requires an EDITOR or ADMIN account. Access is enforced by the API.</p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">Bible Atlas</p>
        <h1 className="mt-1 text-3xl font-serif font-bold text-stone-900">Editorial administration</h1>
        <p className="mt-2 max-w-3xl text-stone-600">
          Propose sourced content changes, review revision history, and manage roles. Editors submit changes for approval; administrators publish them.
        </p>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-800">{notice}</p>}

      <nav className="flex flex-wrap gap-2 border-b border-stone-200 pb-3" aria-label="Administration sections">
        {(['review', 'content', 'mappings', ...(isAdmin ? ['users' as const] : [])] as const).map((value) => (
          <button
            key={value}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === value ? 'bg-primary-700 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'}`}
            onClick={() => setTab(value)}
          >
            {value === 'review'
              ? 'Revision history'
              : value === 'content'
                ? 'Manage content'
                : value === 'mappings'
                  ? 'Passage mappings'
                  : 'Users and roles'}
          </button>
        ))}
      </nav>

      {tab === 'review' && (
        <div className="grid gap-6 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
          <section className="rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-stone-900">Revisions</h2>
              <select className={inputClass()} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as RevisionStatus)}>
                <option value="PENDING">Pending</option>
                <option value="PUBLISHED">Published</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <ul className="mt-4 divide-y divide-stone-100">
              {revisions.map((revision) => (
                <li key={revision.id}>
                  <button className="w-full py-3 text-left hover:bg-stone-50" onClick={() => void openRevision(revision)}>
                    <span className="block font-medium text-stone-900">{revision.entityType} · {revision.operation.toLowerCase()}</span>
                    <span className="mt-1 block break-all text-xs text-stone-500">Revision {revision.revisionNumber} · {revision.actorName}</span>
                    <span className="mt-1 block text-sm text-stone-600">{revision.changeReason}</span>
                  </button>
                </li>
              ))}
              {revisions.length === 0 && <li className="py-6 text-sm text-stone-500">No revisions in this view.</li>}
            </ul>
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-5">
            {selectedRevision ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold text-stone-900">Revision details</h2>
                    <p className="mt-1 break-all text-sm text-stone-500">{selectedRevision.entityType} / {selectedRevision.entityId}</p>
                  </div>
                  <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">{selectedRevision.status}</span>
                </div>
                <p className="mt-4 text-sm text-stone-700"><strong>Reason:</strong> {selectedRevision.changeReason}</p>
                <p className="mt-1 text-sm text-stone-600"><strong>Submitted by:</strong> {selectedRevision.actorName}</p>
                {(selectedRevision.scriptureEvidence?.length ?? 0) > 0 && (
                  <section className="mt-4 rounded-lg border border-primary-100 bg-primary-50 p-4">
                    <h3 className="font-semibold text-stone-900">Supporting Scripture</h3>
                    <ul className="mt-2 space-y-3">
                      {selectedRevision.scriptureEvidence?.map((evidence) => (
                        <li key={`${evidence.verseId}-${evidence.evidenceType}`}>
                          <p className="text-sm font-semibold text-primary-800">{evidence.reference} · {evidence.evidenceType}</p>
                          <p className="mt-1 text-sm leading-relaxed text-stone-800">{evidence.text}</p>
                          {evidence.supportingNote && <p className="mt-1 text-sm text-stone-600">{evidence.supportingNote}</p>}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <div className="mt-5 grid gap-4 xl:grid-cols-2">
                  <div>
                    <h3 className="mb-2 font-semibold text-stone-800">Previous values</h3>
                    <pre className="max-h-80 overflow-auto rounded-lg bg-stone-950 p-3 text-xs text-stone-100">{JSON.stringify(selectedRevision.previousValues, null, 2)}</pre>
                  </div>
                  <div>
                    <h3 className="mb-2 font-semibold text-stone-800">Proposed values</h3>
                    <pre className="max-h-80 overflow-auto rounded-lg bg-stone-950 p-3 text-xs text-stone-100">{JSON.stringify(selectedRevision.newValues, null, 2)}</pre>
                  </div>
                </div>
                {selectedRevision.reviews.length > 0 && (
                  <div className="mt-4">
                    <h3 className="font-semibold text-stone-800">Review decisions</h3>
                    {selectedRevision.reviews.map((review) => (
                      <p key={`${review.createdAt}-${review.actorName}`} className="mt-1 text-sm text-stone-600">
                        {review.decision} by {review.actorName}{review.note ? `: ${review.note}` : ''}
                      </p>
                    ))}
                  </div>
                )}
                <label className="mt-5 block text-sm font-medium text-stone-700" htmlFor="review-note">
                  {selectedRevision.status === 'PUBLISHED' ? 'Reason for corrective reversion' : 'Review note'}
                </label>
                <textarea id="review-note" className={`${inputClass()} mt-1 min-h-20`} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} />
                <div className="mt-4 flex flex-wrap gap-2">
                  {isAdmin && selectedRevision.status === 'PENDING' && (
                    <>
                      <button disabled={busy} className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void reviewRevision('approve')}>Approve and publish</button>
                      <button disabled={busy} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void reviewRevision('reject')}>Reject</button>
                    </>
                  )}
                  {isAdmin && selectedRevision.status === 'PUBLISHED' && (
                    <button disabled={busy} className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void revertRevision()}>Publish corrective reversion</button>
                  )}
                </div>
              </>
            ) : (
              <div className="py-10 text-center text-stone-500">Select a revision to inspect values and review history.</div>
            )}
          </section>
        </div>
      )}

      {tab === 'content' && (
        <div className="grid gap-6 lg:grid-cols-[minmax(18rem,0.7fr)_minmax(0,1.3fr)]">
          <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="text-xl font-semibold text-stone-900">Find existing content</h2>
            <label className="block text-sm font-medium text-stone-700">
              Content type
              <select
                className={`${inputClass()} mt-1`}
                value={contentType}
                onChange={(event) => {
                  const next = event.target.value as EntityType;
                  setContentType(next);
                  setContentItems([]);
                  setContentOperation('CREATE');
                  resetValues(next);
                }}
              >
                {entityOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <div className="flex gap-2">
              <input className={inputClass()} placeholder="Search by name or type" value={contentSearch} onChange={(event) => setContentSearch(event.target.value)} />
              <button className="rounded-lg border border-stone-300 px-3 text-sm font-medium text-stone-700" onClick={() => void findContent()}>Search</button>
            </div>
            <label className="block text-sm font-medium text-stone-700">
              Existing record
              <select
                className={`${inputClass()} mt-1`}
                value={contentId}
                onChange={(event) => {
                  const id = event.target.value;
                  if (id) void loadContent(id);
                  else { setContentId(''); setContentOperation('CREATE'); resetValues(contentType); }
                }}
              >
                <option value="">Select a record to edit or archive</option>
                {contentItems.map((item) => <option key={item.id} value={item.id}>{item.label} · {item.status}</option>)}
              </select>
            </label>
            <p className="text-xs leading-relaxed text-stone-500">
              Imported Theographic assertions remain separate. Genealogy changes create editorial assertions rather than rewriting imported source records.
            </p>
          </section>

          <form onSubmit={submitChange} className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-stone-900">Propose content change</h2>
              <select
                className={inputClass()}
                value={contentOperation}
                onChange={(event) => setContentOperation(event.target.value as typeof contentOperation)}
              >
                <option value="CREATE">Create</option>
                <option value="UPDATE" disabled={!contentId}>Update</option>
                <option value="ARCHIVE" disabled={!contentId}>Archive</option>
                <option value="RESTORE" disabled={!contentId}>Restore</option>
              </select>
            </div>
            {contentOperation !== 'ARCHIVE' && contentOperation !== 'RESTORE' && (
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map((field) => (
                  <label key={field.key} className={`block text-sm font-medium text-stone-700 ${field.kind === 'textarea' ? 'sm:col-span-2' : ''}`}>
                    {field.label}{field.required ? ' *' : ''}
                    {field.kind === 'character' || field.kind === 'event' || field.kind === 'location' ? (
                      <select
                        required={field.required}
                        className={`${inputClass()} mt-1`}
                        value={typeof values[field.key] === 'string' ? values[field.key] as string : ''}
                        onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
                      >
                        <option value="">Select character</option>
                        {field.kind === 'character' && references.characters.map((character) => (
                          <option key={character.id} value={character.id}>{character.canonicalName} ({character.dataStatus})</option>
                        ))}
                        {field.kind === 'event' && references.events.map((event) => (
                          <option key={event.id} value={event.id}>{event.name}</option>
                        ))}
                        {field.kind === 'location' && references.locations.map((location) => (
                          <option key={location.id} value={location.id}>{location.name}</option>
                        ))}
                      </select>
                    ) : field.kind === 'choice' ? (
                      <select
                        required={field.required}
                        className={`${inputClass()} mt-1`}
                        value={typeof values[field.key] === 'string' ? values[field.key] as string : ''}
                        onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
                      >
                        {field.choices?.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
                      </select>
                    ) : field.kind === 'boolean' ? (
                      <input
                        type="checkbox"
                        checked={Boolean(values[field.key])}
                        className="ml-2 mt-2"
                        onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.checked }))}
                      />
                    ) : field.kind === 'textarea' ? (
                      <textarea
                        className={`${inputClass()} mt-1 min-h-20`}
                        value={typeof values[field.key] === 'string' ? values[field.key] as string : ''}
                        onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value || null }))}
                      />
                    ) : (
                      <input
                        type={field.kind === 'number' ? 'number' : 'text'}
                        step={field.key === 'confidence' || field.key === 'latitude' || field.key === 'longitude' ? 'any' : undefined}
                        required={field.required}
                        className={`${inputClass()} mt-1`}
                        value={values[field.key] === null || values[field.key] === undefined ? '' : String(values[field.key])}
                        onChange={(event) => {
                          const raw = event.target.value;
                          const value = field.kind === 'number' ? raw === '' ? null : Number(raw) : raw || null;
                          setValues((current) => ({ ...current, [field.key]: value }));
                        }}
                      />
                    )}
                  </label>
                ))}
              </div>
            )}

            {(['relationship', 'genealogy', 'eventParticipant', 'eventLocation'] as EntityType[]).includes(contentType)
              && contentOperation !== 'ARCHIVE'
              && contentOperation !== 'RESTORE' && (
              <section className="rounded-lg border border-primary-100 bg-primary-50/50 p-4">
                <h3 className="font-semibold text-stone-900">Scripture evidence</h3>
                <p className="mt-1 text-sm text-stone-600">
                  Choose a verse from the World English Bible.
                  {contentType === 'genealogy' ? ' A genealogy edge without a verse remains pending review.' : ''}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-4">
                  <select className={inputClass()} value={evidenceBook} onChange={(event) => setEvidenceBook(event.target.value)}>
                    {references.books.map((book) => <option key={book.id} value={book.id}>{book.name}</option>)}
                  </select>
                  <input aria-label="Chapter" type="number" min="1" className={inputClass()} value={evidenceChapter} onChange={(event) => setEvidenceChapter(event.target.value)} />
                  <input aria-label="Verse" type="number" min="1" className={inputClass()} value={evidenceVerse} onChange={(event) => setEvidenceVerse(event.target.value)} />
                  <button type="button" className="rounded-lg bg-primary-700 px-3 py-2 text-sm font-semibold text-white" onClick={() => void lookupVerse()}>Add reference</button>
                </div>
                {contentType === 'relationship' && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input className={inputClass()} aria-label="Evidence type" value={evidenceType} onChange={(event) => setEvidenceType(event.target.value)} />
                    <input className={inputClass()} aria-label="Evidence note" placeholder="How the verse supports the relationship" value={evidenceNote} onChange={(event) => setEvidenceNote(event.target.value)} />
                  </div>
                )}
                {contentType === 'relationship' && evidences.length > 0 && (
                  <ul className="mt-3 space-y-1 text-sm text-stone-700">
                    {evidences.map((evidence) => (
                      <li key={`${evidence.verseId}-${evidence.evidenceType}`} className="flex items-center justify-between gap-2">
                        <span>{evidence.evidenceType} · {evidenceLabels[evidence.verseId] ?? evidence.verseId}</span>
                        <button
                          type="button"
                          className="text-red-700 underline"
                          onClick={() => setValues((current) => ({
                            ...current,
                            evidences: evidences.filter((item) => item.verseId !== evidence.verseId),
                          }))}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {contentType !== 'relationship' && genealogyVerseLabel && <p className="mt-3 text-sm text-stone-700">Selected: {genealogyVerseLabel}</p>}
              </section>
            )}

            <label className="block text-sm font-medium text-stone-700" htmlFor="change-reason">Reason for change *</label>
            <textarea id="change-reason" required minLength={8} className={`${inputClass()} min-h-20`} value={changeReason} onChange={(event) => setChangeReason(event.target.value)} />
            <button disabled={busy} className="rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? 'Saving…' : isAdmin ? 'Publish change' : 'Submit for review'}
            </button>
          </form>
        </div>
      )}

      {tab === 'users' && isAdmin && (
        <section className="overflow-x-auto rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="mb-4 text-xl font-semibold text-stone-900">Users and roles</h2>
          <form onSubmit={createUser} className="space-y-4 mb-6 rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div className="grid gap-4 sm:grid-cols-4">
              <label className="block text-sm font-medium text-stone-700">
                Name <span className="text-stone-500 font-normal">*</span>
                <input type="text" required minLength={2} maxLength={200} className={inputClass()} mt-1 value={newUser.name} onChange={(event) => setNewUser((current) => ({ ...current, name: event.target.value }))} />
              </label>
              <label className="block text-sm font-medium text-stone-700">
                Email <span className="text-stone-500 font-normal">*</span>
                <input type="email" required maxLength={300} className={inputClass()} mt-1 value={newUser.email} onChange={(event) => setNewUser((current) => ({ ...current, email: event.target.value }))} />
              </label>
              <label className="block text-sm font-medium text-stone-700">
                Role
                <select className={inputClass()} mt-1 value={newUser.role} onChange={(event) => setNewUser((current) => ({ ...current, role: event.target.value as UserRow['role'] }))}>
                  <option value="USER">USER</option>
                  <option value="EDITOR">EDITOR</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-stone-700">
                Password <span className="text-stone-500 font-normal">*</span>
                <input type="password" required minLength={12} maxLength={128} className={inputClass()} mt-1 value={newUser.password} onChange={(event) => setNewUser((current) => ({ ...current, password: event.target.value }))} />
                <p className="mt-1 text-xs text-stone-500">At least 12 characters.</p>
              </label>
            </div>
            <label className="block text-sm font-medium text-stone-700" htmlFor="new-user-reason">Reason for creating account <span className="text-stone-500 font-normal">*</span></label>
            <textarea id="new-user-reason" required minLength={8} maxLength={2000} className={`${inputClass()} min-h-20`} value={newUser.changeReason} onChange={(event) => setNewUser((current) => ({ ...current, changeReason: event.target.value }))} />
            <button disabled={creating} className="rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {creating ? 'Creating…' : 'Create user'}
            </button>
          </form>
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="border-b border-stone-200 text-stone-600">
              <tr><th className="p-2">Account</th><th className="p-2">Verified</th><th className="p-2">Role</th><th className="p-2">Active</th><th className="p-2">Reason</th><th className="p-2"></th></tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const edit = userEdits[user.id] ?? { role: user.role, isActive: user.isActive, reason: '' };
                return (
                  <tr key={user.id} className="border-b border-stone-100 align-top">
                    <td className="p-2"><strong>{user.name}</strong><br /><span className="text-stone-500">{user.email}</span></td>
                    <td className="p-2">{user.emailVerified ? 'Verified' : 'Unverified'}</td>
                    <td className="p-2">
                      <select className={inputClass()} value={edit.role} onChange={(event) => setUserEdits((current) => ({ ...current, [user.id]: { ...edit, role: event.target.value as UserRow['role'] } }))}>
                        <option value="USER">USER</option><option value="EDITOR">EDITOR</option><option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="p-2"><input type="checkbox" checked={edit.isActive} onChange={(event) => setUserEdits((current) => ({ ...current, [user.id]: { ...edit, isActive: event.target.checked } }))} aria-label={`Active status for ${user.email}`} /></td>
                    <td className="p-2"><input className={inputClass()} value={edit.reason} onChange={(event) => setUserEdits((current) => ({ ...current, [user.id]: { ...edit, reason: event.target.value } }))} aria-label={`Reason for ${user.email}`} /></td>
                    <td className="p-2"><button disabled={busy} className="rounded bg-stone-800 px-3 py-2 text-white disabled:opacity-50" onClick={() => void saveUser(user)}>Save</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {tab === 'mappings' && <PassageMappingReview />}
    </div>
  );
}
