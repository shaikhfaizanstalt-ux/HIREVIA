import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';

type PendingAssessment = {
  id: string; company_id: string; title: string; category: string; description: string;
  created_by: string; created_at: string; companyName: string; questions: Array<{
    id: string; title: string; question: string; answer: string; explanation: string; difficulty: string;
  }>;
};

export const AdminInterviewPrepReview: React.FC = () => {
  const { session, pushToast } = useApp();
  const [items, setItems] = useState<PendingAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await (supabase as any).from('interview_prep_assessments')
      .select('id,company_id,title,category,description,created_by,created_at')
      .eq('status', 'pending_review').order('created_at', { ascending: true });
    if (error) { pushToast('Could not load pending interview prep: ' + error.message, 'error'); setLoading(false); return; }
    const assessments = data || [];
    if (!assessments.length) { setItems([]); setLoading(false); return; }
    const companyIds = [...new Set(assessments.map((a: any) => a.company_id))];
    const assessmentIds = assessments.map((a: any) => a.id);
    const [companyResult, questionResult] = await Promise.all([
      (supabase as any).from('companies').select('id,name').in('id', companyIds),
      (supabase as any).from('interview_prep_questions').select('id,assessment_id,title,question,answer,explanation,difficulty,sort_order').in('assessment_id', assessmentIds).order('sort_order'),
    ]);
    if (companyResult.error || questionResult.error) {
      pushToast('Some review details could not be loaded: ' + (companyResult.error?.message || questionResult.error?.message), 'error');
    }
    const companyNames = new Map<string, string>((companyResult.data || []).map((c: any) => [c.id, c.name] as [string, string]));
    const grouped = new Map<string, any[]>();
    for (const q of questionResult.data || []) grouped.set(q.assessment_id, [...(grouped.get(q.assessment_id) || []), q]);
    setItems(assessments.map((a: any) => ({ ...a, companyName: companyNames.get(a.company_id) || 'Unknown company', questions: grouped.get(a.id) || [] })));
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const review = async (item: PendingAssessment, status: 'approved' | 'rejected') => {
    if (!session?.userId || session.role !== 'admin') { pushToast('An Admin session could not be confirmed.', 'error'); return; }
    const { data: profile, error: profileError } = await supabase.from('profiles').select('role,account_status').eq('id', session.userId).maybeSingle();
    if (profileError || profile?.role !== 'admin' || profile.account_status !== 'Active') { pushToast('Active administrator permissions could not be confirmed.', 'error'); return; }
    if (status === 'approved' && item.questions.length === 0) { pushToast('This assessment has no questions and cannot be approved.', 'error'); return; }
    setBusyId(item.id);
    const { data, error } = await (supabase as any).from('interview_prep_assessments')
      .update({ status, reviewed_by: session.userId, reviewed_at: new Date().toISOString(), review_note: status === 'approved' ? null : 'Please revise the submitted content and submit it again.' })
      .eq('id', item.id).eq('status', 'pending_review').select('id').maybeSingle();
    setBusyId(null);
    if (error || !data) { pushToast('Could not update this submission: ' + (error?.message || 'It may have already been reviewed.'), 'error'); return; }
    pushToast(status === 'approved' ? 'Assessment approved and made visible to students.' : 'Assessment rejected.', 'success');
    await load();
  };

  return <div className="space-y-6">
    <header className="flex items-center justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight">Interview Prep Review</h1><p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Review company-submitted preparation content before students can access it.</p></div>
      <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-color)' }}><RefreshCw className="w-3 h-3" />Refresh</button></header>
    {loading ? <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Loading submissions…</p> : items.length === 0 ? <div className="rounded-xl border p-10 text-center" style={{ borderColor: 'var(--border-color)' }}><CheckCircle2 className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--status-success)' }} /><h2 className="font-semibold">No pending submissions</h2><p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>New recruiter submissions will appear here.</p></div> :
      <div className="space-y-4">{items.map((item) => <article key={item.id} className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"><div><p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>{item.companyName} · {item.category}</p><h2 className="text-lg font-bold mt-1">{item.title}</h2><p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{item.description || 'No description provided.'} · {item.questions.length} questions</p></div><span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{new Date(item.created_at).toLocaleString()}</span></div>
        <div className="space-y-3">{item.questions.map((q, index) => <div key={q.id} className="rounded-lg p-3 space-y-1" style={{ backgroundColor: 'var(--bg-secondary)' }}><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">{index + 1}. {q.title}</p><span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{q.difficulty}</span></div><p className="text-sm whitespace-pre-line">{q.question}</p><p className="text-xs font-semibold mt-2">Suggested answer</p><p className="text-sm whitespace-pre-line">{q.answer}</p>{q.explanation && <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Tip: {q.explanation}</p>}</div>)}</div>
        <div className="flex flex-wrap justify-end gap-2 border-t pt-3" style={{ borderColor: 'var(--border-color)' }}><button type="button" disabled={busyId === item.id} onClick={() => void review(item, 'rejected')} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50" style={{ borderColor: 'var(--border-color)' }}><XCircle className="w-4 h-4" />Reject</button><button type="button" disabled={busyId === item.id} onClick={() => void review(item, 'approved')} className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}><CheckCircle2 className="w-4 h-4" />{busyId === item.id ? 'Saving…' : 'Approve & publish'}</button></div>
      </article>)}</div>}
  </div>;
};
