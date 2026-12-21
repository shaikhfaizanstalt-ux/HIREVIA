import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, RefreshCw, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';

type TopicConcept = { name: string; explanation: string };
type TopicQuestion = { question: string; answer: string; difficulty?: string; category?: string };
type TopicSource = { url: string; title: string };
type ReviewTopic = {
  id: string; topic_name: string; overview: string;
  key_concepts: TopicConcept[]; questions: TopicQuestion[]; sources: TopicSource[];
  status: string; created_at: string;
};
type TopicDraft = { overview: string; concepts: string; questions: string; sources: string };
const emptyDraft = (): TopicDraft => ({ overview: '', concepts: '', questions: '', sources: '' });

function parseConcepts(value: string): TopicConcept[] {
  return value.split('\n').map((line) => {
    const i = line.indexOf(':');
    return i < 1 ? null : { name: line.slice(0, i).trim(), explanation: line.slice(i + 1).trim() };
  }).filter((item): item is TopicConcept => Boolean(item?.name && item.explanation)).slice(0, 12);
}
function parseQuestions(value: string): TopicQuestion[] {
  return value.split('\n').map((line) => {
    const i = line.indexOf('|');
    return i < 1 ? null : { question: line.slice(0, i).trim(), answer: line.slice(i + 1).trim(), difficulty: 'Intermediate', category: 'Interview' };
  }).filter((item): item is TopicQuestion => Boolean(item?.question && item.answer)).slice(0, 20);
}
function parseSources(value: string): TopicSource[] {
  return value.split('\n').map((line) => {
    const i = line.indexOf('|');
    if (i < 1) return null;
    const title = line.slice(0, i).trim(), url = line.slice(i + 1).trim();
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? { title, url } : null;
    } catch { return null; }
  }).filter((item): item is TopicSource => Boolean(item?.url && item.title)).slice(0, 10);
}
function validateDraft(draft: TopicDraft): string | null {
  if (draft.overview.trim().length < 20) return 'Add an overview of at least 20 characters.';
  if (parseConcepts(draft.concepts).length < 3) return 'Add at least 3 concepts, one per line as Name: explanation.';
  if (parseQuestions(draft.questions).length < 4) return 'Add at least 4 questions, one per line as Question | answer.';
  if (parseSources(draft.sources).length < 1) return 'Add at least one source as Title | https://example.com.';
  return null;
}

export const AdminAITopicReview: React.FC = () => {
  const { pushToast, session } = useApp();
  const [topics, setTopics] = useState<ReviewTopic[]>([]);
  const [drafts, setDrafts] = useState<Record<string, TopicDraft>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDraft, setNewDraft] = useState<TopicDraft>(emptyDraft());

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase as any).from('ai_preparation_topics').select('*').order('created_at', { ascending: false });
    if (error) pushToast('Could not load preparation topics: ' + error.message, 'error');
    else {
      const loaded = (data || []) as ReviewTopic[];
      setTopics(loaded);
      setDrafts((current) => {
        const next = { ...current };
        for (const item of loaded) if (!next[item.id]) next[item.id] = {
          overview: item.overview || '',
          concepts: (item.key_concepts || []).map((entry) => entry.name + ': ' + entry.explanation).join('\n'),
          questions: (item.questions || []).map((entry) => entry.question + ' | ' + entry.answer).join('\n'),
          sources: (item.sources || []).map((entry) => entry.title + ' | ' + entry.url).join('\n'),
        };
        return next;
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);
  const updateDraft = (id: string, field: keyof TopicDraft, value: string) =>
    setDrafts((current) => ({ ...current, [id]: { ...(current[id] || emptyDraft()), [field]: value } }));

  const publish = async (topic: ReviewTopic) => {
    const draft = drafts[topic.id] || emptyDraft(), validation = validateDraft(draft);
    if (validation) { pushToast(validation, 'error'); return; }
    const adminProfileId = session?.role === 'admin' ? session.userId : null;
    if (!adminProfileId) { pushToast('Your Admin session could not be confirmed.', 'error'); return; }
    setBusyId(topic.id);
    const { data: profile, error: profileError } = await supabase.from('profiles').select('role, account_status').eq('id', adminProfileId).maybeSingle();
    if (profileError || profile?.role !== 'admin' || profile.account_status !== 'Active') {
      pushToast('Active administrator permissions could not be confirmed.', 'error'); setBusyId(null); return;
    }
    const { error } = await (supabase as any).from('ai_preparation_topics').update({
      overview: draft.overview.trim(), key_concepts: parseConcepts(draft.concepts),
      questions: parseQuestions(draft.questions), sources: parseSources(draft.sources),
      status: 'published', reviewed_by: adminProfileId, reviewed_at: new Date().toISOString(), review_note: null,
    }).eq('id', topic.id).eq('status', 'pending_review');
    setBusyId(null);
    if (error) pushToast('Could not publish topic: ' + error.message, 'error');
    else { pushToast('Topic published and added to the student library.', 'success'); await load(); }
  };

  const reject = async (topic: ReviewTopic) => {
    const adminProfileId = session?.role === 'admin' ? session.userId : null;
    if (!adminProfileId) { pushToast('Your Admin session could not be confirmed.', 'error'); return; }
    setBusyId(topic.id);
    const { error } = await (supabase as any).from('ai_preparation_topics').update({
      status: 'rejected', reviewed_by: adminProfileId, reviewed_at: new Date().toISOString(), review_note: 'Rejected by Admin.',
    }).eq('id', topic.id).eq('status', 'pending_review');
    setBusyId(null);
    if (error) pushToast('Could not reject topic: ' + error.message, 'error');
    else { pushToast('Topic request rejected.', 'success'); await load(); }
  };

  const createTopic = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanName = newName.trim();
    if (cleanName.length < 2 || cleanName.length > 100) { pushToast('Topic name must be between 2 and 100 characters.', 'error'); return; }
    const validation = validateDraft(newDraft);
    if (validation) { pushToast(validation, 'error'); return; }
    setBusyId('create');
    const { data, error } = await supabase.functions.invoke('hirevia-topic-research', {
      body: { action: 'admin_create', topicName: cleanName, overview: newDraft.overview.trim(),
        keyConcepts: parseConcepts(newDraft.concepts), questions: parseQuestions(newDraft.questions), sources: parseSources(newDraft.sources) },
    });
    setBusyId(null);
    if (error || data?.error) { pushToast(data?.error || error?.message || 'Could not create topic.', 'error'); return; }
    pushToast(data?.message || 'Topic published.', 'success');
    setNewName(''); setNewDraft(emptyDraft()); setCreateOpen(false); await load();
  };

  const pending = topics.filter((topic) => topic.status === 'pending_review');
  const completed = topics.filter((topic) => topic.status !== 'pending_review');
  const editor = (draft: TopicDraft, onChange: (field: keyof TopicDraft, value: string) => void) => (
    <div className="grid gap-3">
      <label className="space-y-1 text-sm"><span className="font-medium">Overview</span>
        <textarea value={draft.overview} onChange={(e) => onChange('overview', e.target.value)} rows={4}
          className="w-full rounded-lg border p-3" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
      <label className="space-y-1 text-sm"><span className="font-medium">Key concepts (one per line: Name: explanation)</span>
        <textarea value={draft.concepts} onChange={(e) => onChange('concepts', e.target.value)} rows={4}
          placeholder={'Components: Reusable UI building blocks.\nProps: Inputs passed to components.\nState: Data that changes over time.'}
          className="w-full rounded-lg border p-3" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
      <label className="space-y-1 text-sm"><span className="font-medium">Interview questions (one per line: Question | answer)</span>
        <textarea value={draft.questions} onChange={(e) => onChange('questions', e.target.value)} rows={5}
          placeholder={'What is a component? | A reusable part of a user interface.\nWhat are props? | Inputs passed from a parent component.'}
          className="w-full rounded-lg border p-3" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
      <label className="space-y-1 text-sm"><span className="font-medium">Sources (one per line: Title | https://…)</span>
        <textarea value={draft.sources} onChange={(e) => onChange('sources', e.target.value)} rows={3}
          placeholder="Official documentation | https://example.com"
          className="w-full rounded-lg border p-3" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
    </div>
  );

  return <div className="space-y-6">
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h1 className="text-2xl font-bold">Preparation Topic Library</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Create learning material, review student requests, and publish approved topics. AI is not required.</p></div>
      <button type="button" onClick={() => setCreateOpen((value) => !value)} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold"
        style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}><Plus className="h-4 w-4" />{createOpen ? 'Close editor' : 'Add topic manually'}</button>
    </header>

    {createOpen && <form onSubmit={createTopic} className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
      <h2 className="font-semibold">Create and publish a topic</h2>
      <label className="block space-y-1 text-sm"><span className="font-medium">Topic name</span>
        <input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={100} required
          className="w-full rounded-lg border px-3 py-2" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
      {editor(newDraft, (field, value) => setNewDraft((current) => ({ ...current, [field]: value })))}
      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Minimum: 3 concepts, 4 interview questions, and 1 source. Published immediately after Admin verification.</p>
      <div className="flex justify-end"><button type="submit" disabled={busyId === 'create'} className="rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50"
        style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>{busyId === 'create' ? 'Publishing…' : 'Create & publish'}</button></div>
    </form>}

    <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Student requests ({pending.length})</h2>
      <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--border-color)' }}><RefreshCw className="h-4 w-4" />Refresh</button></div>
    {loading ? <p className="text-sm">Loading topic requests…</p> : pending.length === 0 ?
      <p className="rounded-xl border p-5 text-sm" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>No topics are waiting for review.</p> :
      pending.map((topic) => <article key={topic.id} className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div><h3 className="text-lg font-semibold">{topic.topic_name}</h3><p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>Requested {new Date(topic.created_at).toLocaleString()}</p></div>
        {editor(drafts[topic.id] || emptyDraft(), (field, value) => updateDraft(topic.id, field, value))}
        <div className="flex flex-wrap justify-end gap-2 border-t pt-3" style={{ borderColor: 'var(--border-color)' }}>
          <button type="button" disabled={busyId === topic.id} onClick={() => void reject(topic)} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm disabled:opacity-50" style={{ borderColor: 'var(--border-color)' }}><XCircle className="h-4 w-4" />Reject request</button>
          <button type="button" disabled={busyId === topic.id} onClick={() => void publish(topic)} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}><CheckCircle2 className="h-4 w-4" />Publish topic</button>
        </div>
      </article>)}

    <section className="space-y-2"><h2 className="text-lg font-semibold">Published and rejected ({completed.length})</h2>
      {completed.map((topic) => <div key={topic.id} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm" style={{ borderColor: 'var(--border-color)' }}>
        <div><span className="font-medium">{topic.topic_name}</span><p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{topic.questions?.length || 0} questions · {topic.key_concepts?.length || 0} concepts</p></div>
        <span className="capitalize">{topic.status.replace('_', ' ')}</span>
      </div>)}
    </section>
  </div>;
};
