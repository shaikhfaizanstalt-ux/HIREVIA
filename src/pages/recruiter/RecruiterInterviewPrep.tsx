import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';

type PrepQuestionDraft = {
  title: string; question: string; answer: string; explanation: string; difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
};
const emptyQuestion = (): PrepQuestionDraft => ({ title: '', question: '', answer: '', explanation: '', difficulty: 'Beginner' });
type PrepAssessment = {
  id: string; title: string; category: string; description: string; status: string; created_at: string;
  interview_prep_questions?: { count: number }[];
};

export const RecruiterInterviewPrep: React.FC = () => {
  const { activeCompany, session, pushToast } = useApp();
  const [items, setItems] = useState<PrepAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Technical');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<PrepQuestionDraft[]>([emptyQuestion()]);

  const load = useCallback(async () => {
    if (!activeCompany?.id) { setItems([]); setLoading(false); return; }
    setLoading(true);
    const { data, error } = await (supabase as any).from('interview_prep_assessments')
      .select('id,title,category,description,status,created_at,interview_prep_questions(count)')
      .eq('company_id', activeCompany.id).order('created_at', { ascending: false });
    if (error) pushToast('Could not load company interview prep: ' + error.message, 'error');
    else setItems((data || []) as PrepAssessment[]);
    setLoading(false);
  }, [activeCompany?.id, pushToast]);

  useEffect(() => { void load(); }, [load]);

  const updateQuestion = (index: number, patch: Partial<PrepQuestionDraft>) =>
    setQuestions((current) => current.map((q, i) => i === index ? { ...q, ...patch } : q));

  const reset = () => { setTitle(''); setCategory('Technical'); setDescription(''); setQuestions([emptyQuestion()]); };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeCompany?.id || !session?.userId) { pushToast('Your company or recruiter session could not be verified.', 'error'); return; }
    if (title.trim().length < 3) { pushToast('Assessment title must contain at least 3 characters.', 'error'); return; }
    const invalid = questions.findIndex((q) => q.title.trim().length < 3 || q.question.trim().length < 5 || q.answer.trim().length < 2);
    if (invalid >= 0) { pushToast('Complete the title, question and answer for Question ' + (invalid + 1) + '.', 'error'); return; }
    setSaving(true);
    const { data: assessment, error: assessmentError } = await (supabase as any).from('interview_prep_assessments')
      .insert({ company_id: activeCompany.id, title: title.trim(), category, description: description.trim(), status: 'pending_review', created_by: session.userId })
      .select('id').single();
    if (assessmentError || !assessment?.id) {
      setSaving(false); pushToast('Could not submit assessment: ' + (assessmentError?.message || 'Unknown error'), 'error'); return;
    }
    const rows = questions.map((q, index) => ({
      assessment_id: assessment.id, title: q.title.trim(), question: q.question.trim(), answer: q.answer.trim(),
      explanation: q.explanation.trim(), difficulty: q.difficulty, sort_order: index,
    }));
    const { error: questionError } = await (supabase as any).from('interview_prep_questions').insert(rows);
    if (questionError) {
      await (supabase as any).from('interview_prep_assessments').delete().eq('id', assessment.id);
      setSaving(false); pushToast('Questions could not be saved; the draft was rolled back. ' + questionError.message, 'error'); return;
    }
    setSaving(false); setFormOpen(false); reset();
    pushToast('Submitted for Admin approval. Students will see it after approval.', 'success');
    await load();
  };

  const statusLabel = (status: string) => status === 'approved' ? 'Approved · visible to students' : status === 'rejected' ? 'Rejected · needs revision' : 'Pending Admin review';
  const statusColor = (status: string) => status === 'approved' ? 'var(--status-success)' : status === 'rejected' ? 'var(--status-danger)' : 'var(--status-warning)';

  return <div className="space-y-6">
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div><h1 className="text-2xl font-bold tracking-tight">Interview Prep Management</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Create company-specific interview preparation assessments for {activeCompany?.name || 'your company'}. Submissions require Admin approval.</p></div>
      <button type="button" onClick={() => setFormOpen((v) => !v)} disabled={!activeCompany?.id}
        className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold"
        style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}><Plus className="w-4 h-4" />{formOpen ? 'Close form' : 'Create assessment'}</button>
    </header>

    {!activeCompany?.id && <div className="rounded-xl border p-4 text-sm" style={{ borderColor: 'var(--border-color)' }}>Your registered company could not be loaded. Please refresh or contact an administrator.</div>}

    {formOpen && <form onSubmit={submit} className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
      <div><h2 className="font-semibold">New company interview prep assessment</h2><p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>All questions are submitted together as one assessment.</p></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-xs font-semibold">Assessment title<input required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Core DBMS Interview Questions" className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
        <label className="text-xs font-semibold">Category<select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <option>Technical</option><option>Programming</option><option>Aptitude &amp; Reasoning</option><option>HR</option>
        </select></label>
      </div>
      <label className="block text-xs font-semibold">Description<textarea rows={2} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What topics does this assessment cover?" className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
      {questions.map((q, index) => <section key={index} className="rounded-lg border p-4 space-y-3" style={{ borderColor: 'var(--border-color)' }}>
        <div className="flex items-center justify-between"><h3 className="font-semibold text-sm">Question {index + 1}</h3>{questions.length > 1 && <button type="button" onClick={() => setQuestions((current) => current.filter((_, i) => i !== index))} aria-label={'Remove question ' + (index + 1)} className="text-sm" style={{ color: 'var(--status-danger)' }}><Trash2 className="w-4 h-4" /></button>}</div>
        <label className="block text-xs font-semibold">Question title<input required maxLength={160} value={q.title} onChange={(e) => updateQuestion(index, { title: e.target.value })} placeholder="e.g. Explain database normalization" className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
        <label className="block text-xs font-semibold">Question<textarea required rows={3} maxLength={5000} value={q.question} onChange={(e) => updateQuestion(index, { question: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
        <label className="block text-xs font-semibold">Suggested answer<textarea required rows={3} maxLength={10000} value={q.answer} onChange={(e) => updateQuestion(index, { answer: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="text-xs font-semibold">Difficulty<select value={q.difficulty} onChange={(e) => updateQuestion(index, { difficulty: e.target.value as PrepQuestionDraft['difficulty'] })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
          <label className="text-xs font-semibold">Explanation / tip<textarea rows={2} maxLength={3000} value={q.explanation} onChange={(e) => updateQuestion(index, { explanation: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label></div>
      </section>)}
      <div className="flex flex-col sm:flex-row gap-2"><button type="button" onClick={() => setQuestions((current) => [...current, emptyQuestion()])} className="rounded-lg border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: 'var(--border-color)' }}><Plus className="inline w-4 h-4 mr-1" />Add another question</button>
        <button type="submit" disabled={saving} className="rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-50" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>{saving ? 'Submitting…' : 'Submit for Admin approval'}</button></div>
    </form>}

    <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="font-semibold">Your company submissions</h2><button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 text-xs" style={{ color: 'var(--text-secondary)' }}><RefreshCw className="w-3 h-3" />Refresh</button></div>
      {loading ? <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Loading submissions…</p> : items.length === 0 ? <div className="rounded-xl border p-8 text-center" style={{ borderColor: 'var(--border-color)' }}><p className="font-semibold">No interview prep assessments yet</p><p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Create your first company-specific assessment.</p></div> :
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{items.map((item) => <article key={item.id} className="rounded-xl border p-4 space-y-2" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>{item.category}</span><span className="text-xs font-semibold" style={{ color: statusColor(item.status) }}>{statusLabel(item.status)}</span></div><h3 className="font-semibold">{item.title}</h3><p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{item.description || 'No description provided.'}</p><p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{item.interview_prep_questions?.[0]?.count ?? 0} questions · {new Date(item.created_at).toLocaleDateString()}</p></article>)}</div>}
    </section>
  </div>;
};
