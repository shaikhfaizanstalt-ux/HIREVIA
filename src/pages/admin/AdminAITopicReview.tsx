import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, RefreshCw, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';

type ReviewTopic = {
  id: string;
  topic_name: string;
  overview: string;
  key_concepts: Array<{ name: string; explanation: string }>;
  questions: Array<{ question: string; answer: string; difficulty?: string }>;
  sources: Array<{ url: string; title: string }>;
  status: string;
  created_at: string;
};

export const AdminAITopicReview: React.FC = () => {
  const { pushToast, session } = useApp();
  const [topics, setTopics] = useState<ReviewTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase as any).from('ai_preparation_topics')
      .select('*').order('created_at', { ascending: false });
    if (error) pushToast('Could not load AI topic reviews: ' + error.message, 'error');
    else setTopics((data || []) as ReviewTopic[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const review = async (topic: ReviewTopic, status: 'published' | 'rejected') => {
    setBusyId(topic.id);
    const adminProfileId = session?.role === 'admin' ? session.userId : null;
    if (!adminProfileId) {
      pushToast('Your Admin session could not be confirmed.', 'error');
      setBusyId(null);
      return;
    }
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, account_status')
      .eq('id', adminProfileId)
      .maybeSingle();
    if (profileError || profile?.role !== 'admin' || profile.account_status !== 'Active') {
      pushToast('Active administrator permissions could not be confirmed.', 'error');
      setBusyId(null);
      return;
    }
    const { error } = await (supabase as any).from('ai_preparation_topics').update({
      status,
      reviewed_by: adminProfileId,
      reviewed_at: new Date().toISOString(),
    }).eq('id', topic.id).eq('status', 'pending_review');
    setBusyId(null);
    if (error) pushToast('Could not update topic status: ' + error.message, 'error');
    else {
      pushToast(status === 'published' ? 'Topic published for students.' : 'Topic rejected.', 'success');
      await load();
    }
  };

  const pending = topics.filter((topic) => topic.status === 'pending_review');
  const completed = topics.filter((topic) => topic.status !== 'pending_review');

  return <div className="space-y-6">
    <header><h1 className="text-2xl font-bold">AI Topic Review</h1>
      <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Review researched content and sources before publishing it to students.</p></header>
    <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Pending review ({pending.length})</h2>
      <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--border-color)' }}><RefreshCw className="h-4 w-4" />Refresh</button></div>
    {loading ? <p className="text-sm">Loading submissions…</p> : pending.length === 0 ?
      <p className="rounded-xl border p-5 text-sm" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>No topics are waiting for review.</p> :
      pending.map((topic) => <article key={topic.id} className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div><h3 className="text-lg font-semibold">{topic.topic_name}</h3><p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>Submitted {new Date(topic.created_at).toLocaleString()}</p></div>
        <p className="whitespace-pre-line text-sm leading-6">{topic.overview}</p>
        <div><h4 className="text-sm font-semibold">Key concepts ({topic.key_concepts.length})</h4><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{topic.key_concepts.map((item, i) => <li key={i}><strong>{item.name}:</strong> {item.explanation}</li>)}</ul></div>
        <div><h4 className="text-sm font-semibold">Generated questions ({topic.questions.length})</h4><ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">{topic.questions.map((item, i) => <li key={i}>{item.question}<p className="mt-1" style={{ color: 'var(--text-secondary)' }}>{item.answer}</p></li>)}</ol></div>
        <div><h4 className="text-sm font-semibold">Sources ({topic.sources.length})</h4><div className="mt-2 space-y-1">{topic.sources.map((source, i) => <a key={i} href={source.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 break-all text-sm" style={{ color: 'var(--accent-primary)' }}><ExternalLink className="h-3.5 w-3.5 shrink-0" />{source.title || source.url}</a>)}</div></div>
        <div className="flex flex-wrap justify-end gap-2 border-t pt-3" style={{ borderColor: 'var(--border-color)' }}>
          <button type="button" disabled={busyId === topic.id} onClick={() => void review(topic, 'rejected')} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm disabled:opacity-50" style={{ borderColor: 'var(--border-color)' }}><XCircle className="h-4 w-4" />Reject</button>
          <button type="button" disabled={busyId === topic.id} onClick={() => void review(topic, 'published')} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}><CheckCircle2 className="h-4 w-4" />Approve & publish</button>
        </div>
      </article>)}
    <section className="space-y-2"><h2 className="text-lg font-semibold">Previously reviewed ({completed.length})</h2>
      {completed.map((topic) => <div key={topic.id} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm" style={{ borderColor: 'var(--border-color)' }}><span>{topic.topic_name}</span><span className="capitalize">{topic.status.replace('_', ' ')}</span></div>)}
    </section>
  </div>;
};
