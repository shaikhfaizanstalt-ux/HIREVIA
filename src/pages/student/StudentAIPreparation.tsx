import React, { useCallback, useEffect, useState } from 'react';
import { BrainCircuit, ExternalLink, LoaderCircle, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';

type TopicRecord = {
  id: string;
  topic_name: string;
  overview: string;
  key_concepts: Array<{ name: string; explanation: string }>;
  questions: Array<{ question: string; answer: string; difficulty?: string; category?: string }>;
  sources: Array<{ url: string; title: string }>;
  status: 'pending_review' | 'published' | 'rejected';
  review_note: string | null;
  created_at: string;
};

export const StudentAIPreparation: React.FC = () => {
  const { session, pushToast } = useApp();
  const [topic, setTopic] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<TopicRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [selected, setSelected] = useState<TopicRecord | null>(null);

  const loadTopics = useCallback(async () => {
    if (!session?.userId) return;
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from('ai_preparation_topics')
      .select('id,topic_name,overview,key_concepts,questions,sources,status,review_note,created_at')
      .order('topic_name', { ascending: true });
    if (error) pushToast('Could not load preparation topics: ' + error.message, 'error');
    else setItems((data || []) as TopicRecord[]);
    setLoading(false);
  }, [session?.userId]);

  useEffect(() => { void loadTopics(); }, [loadTopics]);

  const requestTopic = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanTopic = topic.trim().replace(/\s+/g, ' ');
    if (cleanTopic.length < 2 || cleanTopic.length > 100) {
      pushToast('Enter a topic between 2 and 100 characters.', 'error');
      return;
    }
    setRequesting(true);
    const { data, error } = await supabase.functions.invoke('hirevia-topic-research', {
      body: { action: 'request', topic: cleanTopic },
    });
    setRequesting(false);
    if (error || data?.error) {
      pushToast(data?.error || error?.message || 'Your topic request could not be submitted.', 'error');
      return;
    }
    pushToast(data?.message || 'Topic request sent to the Admin team.', 'success');
    setTopic('');
    await loadTopics();
  };

  const published = items.filter((item) => item.status === 'published');
  const term = search.trim().toLowerCase();
  const visibleTopics = published.filter((item) =>
    item.topic_name.toLowerCase().includes(term) || item.overview.toLowerCase().includes(term)
  );
  const pending = items.filter((item) => item.status === 'pending_review');

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2" style={{ color: 'var(--accent-primary)' }}>
          <BrainCircuit className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Career readiness</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Preparation Topic Library</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Browse approved learning material. If a topic is missing, request it and the Admin team can add and publish it.
          Topic requests do not depend on an AI provider.
        </p>
      </header>

      <form onSubmit={requestTopic} className="rounded-xl border p-5 space-y-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="font-semibold">Request a missing topic</h2>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input value={topic} onChange={(event) => setTopic(event.target.value)}
            maxLength={100} minLength={2} placeholder="e.g. React.js, Cybersecurity, Cloud Computing"
            className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} />
          <button type="submit" disabled={requesting}
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>
            {requesting && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {requesting ? 'Submitting…' : 'Request topic'}
          </button>
        </div>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          Requests are checked for duplicates and sent to Admin review. Once the learning material is published, it becomes available to all students.
        </p>
      </form>

      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold">Preparation library</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{published.length} approved topics</p></div>
          <input value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Search approved topics…" aria-label="Search approved topics"
            className="rounded-lg border px-3 py-2 text-sm"
            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} />
        </div>
        {loading ? <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Loading topics…</p> :
          visibleTopics.length === 0 ? <p className="rounded-xl border p-5 text-sm" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
            {published.length === 0 ? 'The approved topic library is empty right now. Request a topic above and the Admin team can add the first one.' : 'No approved topics match your search.'}
          </p> :
          <div className="grid gap-3 sm:grid-cols-2">
            {visibleTopics.map((item) => (
              <button key={item.id} type="button" onClick={() => setSelected(item)}
                className="rounded-xl border p-4 text-left transition hover:border-[var(--accent-primary)]"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                <h3 className="font-semibold">{item.topic_name}</h3>
                <p className="mt-2 line-clamp-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{item.overview}</p>
                <p className="mt-3 text-xs" style={{ color: 'var(--accent-primary)' }}>{item.key_concepts.length} concepts · {item.questions.length} questions · View material</p>
              </button>
            ))}
          </div>}
      </section>

      {pending.length > 0 && <section className="space-y-2">
        <h2 className="text-lg font-semibold">Your pending requests</h2>
        {pending.map((item) => <div key={item.id} className="rounded-lg border p-3 text-sm"
          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
          <div className="flex items-center justify-between gap-2"><strong>{item.topic_name}</strong><span className="text-xs">Awaiting Admin review</span></div>
        </div>)}
      </section>}

      {selected && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={selected.topic_name}>
        <article className="mx-auto my-8 max-w-3xl rounded-xl border p-5 sm:p-7 space-y-5"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--accent-primary)' }}>Approved preparation material</p><h2 className="mt-1 text-xl font-bold">{selected.topic_name}</h2></div>
            <button type="button" onClick={() => setSelected(null)} className="rounded-lg border px-3 py-1 text-sm" style={{ borderColor: 'var(--border-color)' }}>Close</button>
          </div>
          <p className="whitespace-pre-line text-sm leading-7">{selected.overview}</p>
          {selected.key_concepts.length > 0 && <section className="space-y-3"><h3 className="font-semibold">Key concepts</h3>
            {selected.key_concepts.map((concept, index) => <div key={index}><h4 className="text-sm font-semibold">{concept.name}</h4><p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{concept.explanation}</p></div>)}
          </section>}
          {selected.questions.length > 0 && <section className="space-y-3"><h3 className="font-semibold">Interview practice questions</h3>
            {selected.questions.map((question, index) => <details key={index} className="rounded-lg border p-3" style={{ borderColor: 'var(--border-color)' }}>
              <summary className="cursor-pointer text-sm font-medium">{index + 1}. {question.question}</summary>
              <p className="mt-3 whitespace-pre-line text-sm" style={{ color: 'var(--text-secondary)' }}>{question.answer}</p>
              <p className="mt-2 text-xs">{question.difficulty || 'Practice'} · {question.category || 'Interview'}</p>
            </details>)}
          </section>}
          {selected.sources.length > 0 && <section className="space-y-2"><h3 className="font-semibold">Learning sources</h3>
            {selected.sources.map((source, index) => <a key={index} href={source.url} target="_blank" rel="noreferrer"
              className="flex items-center gap-2 break-all text-sm" style={{ color: 'var(--accent-primary)' }}>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />{source.title || source.url}
            </a>)}
          </section>}
        </article>
      </div>}
    </div>
  );
};
