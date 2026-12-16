import React, { useCallback, useEffect, useState } from 'react';
import { BrainCircuit, ExternalLink, LoaderCircle, Search, Sparkles } from 'lucide-react';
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
  const [items, setItems] = useState<TopicRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [researching, setResearching] = useState(false);
  const [selected, setSelected] = useState<TopicRecord | null>(null);

  const loadTopics = useCallback(async () => {
    if (!session?.userId) return;
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from('ai_preparation_topics')
      .select('id,topic_name,overview,key_concepts,questions,sources,status,review_note,created_at')
      .order('created_at', { ascending: false });
    if (error) {
      pushToast('Could not load AI preparation topics: ' + error.message, 'error');
    } else {
      setItems((data || []) as TopicRecord[]);
    }
    setLoading(false);
  }, [session?.userId, pushToast]);

  useEffect(() => { void loadTopics(); }, [loadTopics]);

  const requestResearch = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 2 || cleanTopic.length > 100) {
      pushToast('Enter a topic between 2 and 100 characters.', 'error');
      return;
    }
    setResearching(true);
    const { data, error } = await supabase.functions.invoke('hirevia-topic-research', {
      body: { topic: cleanTopic },
    });
    setResearching(false);
    if (error || data?.error) {
      pushToast(data?.error || error?.message || 'Research could not be completed.', 'error');
      return;
    }
    pushToast(data?.message || 'Topic research submitted for Admin review.', 'success');
    setTopic('');
    await loadTopics();
  };

  const published = items.filter((item) => item.status === 'published');
  const pending = items.filter((item) => item.status === 'pending_review');

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2" style={{ color: 'var(--accent-primary)' }}>
          <BrainCircuit className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">AI-assisted learning</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">AI Preparation Assistant</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Explore Admin-approved topics or request research for a topic that is not in the library.
          New material is checked by an Admin before it becomes available.
        </p>
      </header>

      <form onSubmit={requestResearch} className="rounded-xl border p-5 space-y-3"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="font-semibold">Research a new topic</h2>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input value={topic} onChange={(event) => setTopic(event.target.value)}
            maxLength={100} minLength={2} placeholder="e.g. React.js, Cybersecurity, Cloud Computing"
            className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} />
          <button type="submit" disabled={researching}
            className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>
            {researching ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {researching ? 'Researching…' : 'Research topic'}
          </button>
        </div>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          Limit: 3 new research requests per student every 24 hours. AI-generated material is not published automatically.
        </p>
      </form>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Preparation library</h2>
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{published.length} approved topics</span>
        </div>
        {loading ? <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Loading topics…</p> :
          published.length === 0 ? <p className="rounded-xl border p-5 text-sm" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>No AI-researched topics have been approved yet. You can request the first one above.</p> :
          <div className="grid gap-3 sm:grid-cols-2">
            {published.map((item) => (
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
            <div><p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--accent-primary)' }}>Admin-approved AI research</p><h2 className="mt-1 text-xl font-bold">{selected.topic_name}</h2></div>
            <button type="button" onClick={() => setSelected(null)} className="rounded-lg border px-3 py-1 text-sm" style={{ borderColor: 'var(--border-color)' }}>Close</button>
          </div>
          <p className="whitespace-pre-line text-sm leading-7">{selected.overview}</p>
          <section className="space-y-3"><h3 className="font-semibold">Key concepts</h3>
            {selected.key_concepts.map((concept, index) => <div key={index}><h4 className="text-sm font-semibold">{concept.name}</h4><p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{concept.explanation}</p></div>)}
          </section>
          <section className="space-y-3"><h3 className="font-semibold">Interview practice questions</h3>
            {selected.questions.map((question, index) => <details key={index} className="rounded-lg border p-3" style={{ borderColor: 'var(--border-color)' }}>
              <summary className="cursor-pointer text-sm font-medium">{index + 1}. {question.question}</summary>
              <p className="mt-3 whitespace-pre-line text-sm" style={{ color: 'var(--text-secondary)' }}>{question.answer}</p>
              <p className="mt-2 text-xs">{question.difficulty || 'Practice'} · {question.category || 'Interview'}</p>
            </details>)}
          </section>
          <section className="space-y-2"><h3 className="font-semibold">Research sources</h3>
            {selected.sources.map((source, index) => <a key={index} href={source.url} target="_blank" rel="noreferrer"
              className="flex items-center gap-2 break-all text-sm" style={{ color: 'var(--accent-primary)' }}>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />{source.title || source.url}
            </a>)}
          </section>
        </article>
      </div>}
    </div>
  );
};
