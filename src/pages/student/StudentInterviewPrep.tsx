import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Bookmark, BookmarkCheck, CheckCircle2, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { firebaseSupabase as supabase } from '../../lib/supabase';
import { INTERVIEW_QUESTION_BANK } from '../../data/interviewQuestionBank';

type Company = { id: string; name: string; industry?: string; description?: string };
type Assessment = { id: string; company_id: string; title: string; category: string; description: string };
type Question = { id: string; assessment_id: string; title: string; question: string; answer: string; explanation: string | null; difficulty: string; source: 'company' | 'legacy' };
const CATEGORIES = ['Technical', 'Programming', 'Aptitude & Reasoning', 'HR'];

export const StudentInterviewPrep: React.FC = () => {
  const { session, pushToast } = useApp();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [bookmarked, setBookmarked] = useState<string[]>([]);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState('');
  const [category, setCategory] = useState('');
  const [assessmentId, setAssessmentId] = useState('');
  const [currentId, setCurrentId] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [search, setSearch] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [answerVisible, setAnswerVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!session?.userId || session.role !== 'student') { setLoading(false); return; }
      setLoading(true); setReviewed([]); setBookmarked([]); setStudentId(null);
      const { data: student, error: studentError } = await supabase.from('students').select('id').eq('profile_id', session.userId).maybeSingle();
      if (cancelled) return;
      if (studentError || !student) { pushToast('Could not load your student record.', 'error'); setLoading(false); return; }
      setStudentId(student.id);
      const [co, as, qs, legacy, pr, bm, oldPr, oldBm] = await Promise.all([
        (supabase as any).from('companies').select('id,name,industry,description').eq('verified', true).eq('account_status', 'Active').order('name'),
        (supabase as any).from('interview_prep_assessments').select('id,company_id,title,category,description').eq('status', 'approved').order('title'),
        (supabase as any).from('interview_prep_questions').select('id,assessment_id,title,question,answer,explanation,difficulty').order('sort_order'),
        (supabase as any).from('interview_questions').select('id,title,category,difficulty,question,answer,explanation').eq('is_active', true).order('title'),
        (supabase as any).from('student_interview_prep_progress').select('question_id').eq('student_id', student.id),
        (supabase as any).from('student_interview_prep_bookmarks').select('question_id').eq('student_id', student.id),
        (supabase as any).from('student_interview_progress').select('question_id').eq('student_id', student.id),
        (supabase as any).from('student_interview_bookmarks').select('question_id').eq('student_id', student.id),
      ]);
      if (cancelled) return;
      if (co.error) pushToast('Could not load the company directory: ' + co.error.message, 'error');
      if (as.error || qs.error) pushToast('Company interview preparation could not be fully loaded.', 'error');
      const oldQuestions = legacy.data?.length ? legacy.data : INTERVIEW_QUESTION_BANK;
      const general: Assessment[] = CATEGORIES.filter((c) => oldQuestions.some((q: any) => q.category === c)).map((c) => ({
        id: 'legacy-' + c, company_id: '__general__', title: c + ' Fundamentals', category: c,
        description: 'Questions from the original HireVia preparation bank.',
      }));
      setCompanies([{ id: '__general__', name: 'General Interview Preparation', industry: 'HireVia question bank' }, ...(co.data || []).filter((company: Company) => (as.data || []).some((assessment: Assessment) => assessment.company_id === company.id))]);
      setAssessments([...(as.data || []), ...general]);
      setQuestions([
        ...(qs.data || []).map((q: any) => ({ ...q, source: 'company' as const })),
        ...oldQuestions.map((q: any) => ({ ...q, assessment_id: 'legacy-' + q.category, source: 'legacy' as const })),
      ]);
      if (pr.error || bm.error || oldPr.error || oldBm.error) pushToast('Some progress or bookmarks could not be synchronized.', 'error');
      else {
        setReviewed([...(pr.data || []), ...(oldPr.data || [])].map((x: any) => x.question_id));
        setBookmarked([...(bm.data || []), ...(oldBm.data || [])].map((x: any) => x.question_id));
      }
      setLoading(false);
    };
    void load();
    return () => { cancelled = true; };
  }, [session?.userId, session?.role]);

  const selectedCompany = companies.find((c) => c.id === companyId);
  const companyAssessments = assessments.filter((a) => a.company_id === companyId);
  const categories = [...new Set(companyAssessments.map((a) => a.category))];
  const categoryAssessments = companyAssessments.filter((a) => a.category === category);
  const selectedAssessment = categoryAssessments.find((a) => a.id === assessmentId);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return questions.filter((q) => q.assessment_id === assessmentId &&
      (difficulty === 'All' || q.difficulty === difficulty) &&
      (!savedOnly || bookmarked.includes(q.id)) &&
      (!term || [q.title, q.question, q.answer].some((v) => v.toLowerCase().includes(term))));
  }, [questions, assessmentId, difficulty, savedOnly, bookmarked, search]);
  const currentIndex = Math.max(0, filtered.findIndex((q) => q.id === currentId));
  const current = filtered[currentIndex];
  const totalReviewed = questions.filter((q) => reviewed.includes(q.id)).length;
  const progress = questions.length ? Math.round(totalReviewed / questions.length * 100) : 0;

  useEffect(() => {
    if (filtered.length && !filtered.some((q) => q.id === currentId)) { setCurrentId(filtered[0].id); setAnswerVisible(false); }
  }, [filtered, currentId]);

  const goBack = (level: 'companies' | 'categories' | 'assessments') => {
    if (level === 'companies') { setCompanyId(''); setCategory(''); setAssessmentId(''); }
    if (level === 'categories') { setCategory(''); setAssessmentId(''); }
    if (level === 'assessments') setAssessmentId('');
    setCurrentId(''); setSearch(''); setAnswerVisible(false);
  };
  const selectAssessment = (id: string) => { setAssessmentId(id); setCurrentId(''); setDifficulty('All'); setSavedOnly(false); setSearch(''); };

  const toggle = async (kind: 'review' | 'bookmark') => {
    if (!current || !studentId) return;
    const isLegacy = current.source === 'legacy';
    const table = kind === 'review'
      ? (isLegacy ? 'student_interview_progress' : 'student_interview_prep_progress')
      : (isLegacy ? 'student_interview_bookmarks' : 'student_interview_prep_bookmarks');
    const values = kind === 'review' ? reviewed : bookmarked;
    const setter = kind === 'review' ? setReviewed : setBookmarked;
    const exists = values.includes(current.id);
    setter((v) => exists ? v.filter((id) => id !== current.id) : [...v, current.id]);
    const query = (supabase as any).from(table);
    const result = exists
      ? await query.delete().eq('student_id', studentId).eq('question_id', current.id)
      : await query.insert({ student_id: studentId, question_id: current.id });
    if (result.error) {
      setter((v) => exists ? [...v, current.id] : v.filter((id) => id !== current.id));
      pushToast('Could not save your ' + kind + ': ' + result.error.message, 'error');
    }
  };

  return <div className="space-y-6">
    <header className="space-y-2"><div className="flex items-center gap-2" style={{ color: 'var(--accent-primary)' }}><BookOpen className="w-5 h-5" /><span className="text-xs font-bold uppercase tracking-wider">Career readiness</span></div><h1 className="text-2xl font-bold tracking-tight">Interview Preparation</h1><p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Explore recruiter-created company interview questions. Recruiters publish company-specific preparation content directly for students.</p></header>
    {loading ? <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Loading companies and questions…</p> : <>
      <section className="rounded-xl border p-4 space-y-2" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}><div className="flex justify-between"><div><p className="text-sm font-semibold">Your overall progress</p><p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{totalReviewed} of {questions.length} reviewed</p></div><strong className="text-xl">{progress}%</strong></div><div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}><div className="h-full" style={{ width: progress + '%', backgroundColor: 'var(--accent-primary)' }} /></div><p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{bookmarked.length} bookmarked</p></section>
      {!companyId ? <section className="space-y-3"><h2 className="font-semibold">Choose a company</h2><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{companies.map((c) => <button key={c.id} onClick={() => setCompanyId(c.id)} className="rounded-xl border p-5 text-left space-y-2" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}><div className="w-10 h-10 rounded-lg grid place-items-center font-bold" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--accent-primary)' }}>{c.name[0]}</div><h3 className="font-semibold">{c.name}</h3><p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{c.industry || c.description || 'Interview preparation'}</p><p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>{assessments.filter((a) => a.company_id === c.id).length} assessments →</p></button>)}</div></section> :
      !category ? <section className="space-y-3"><button onClick={() => goBack('companies')} className="text-sm" style={{ color: 'var(--accent-primary)' }}><ArrowLeft className="inline w-4 h-4 mr-1" />All companies</button><h2 className="text-xl font-bold">{selectedCompany?.name}</h2><p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Select a category.</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{categories.map((c) => <button key={c} onClick={() => setCategory(c)} className="rounded-xl border p-5 text-left" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}><h3 className="font-semibold">{c}</h3><p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{companyAssessments.filter((a) => a.category === c).length} assessments</p></button>)}</div>{!categories.length && <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No approved assessments are available for this company yet.</p>}</section> :
      !assessmentId ? <section className="space-y-3"><button onClick={() => goBack('categories')} className="text-sm" style={{ color: 'var(--accent-primary)' }}><ArrowLeft className="inline w-4 h-4 mr-1" />{selectedCompany?.name}</button><h2 className="text-xl font-bold">{category} assessments</h2><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{categoryAssessments.map((a) => <button key={a.id} onClick={() => selectAssessment(a.id)} className="rounded-xl border p-5 text-left space-y-2" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}><h3 className="font-semibold">{a.title}</h3><p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{a.description || 'Company interview preparation'}</p><p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>{questions.filter((q) => q.assessment_id === a.id).length} questions →</p></button>)}</div>{!categoryAssessments.length && <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No assessments in this category yet.</p>}</section> :
      <section className="rounded-xl border p-4 sm:p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <button onClick={() => goBack('assessments')} className="text-sm" style={{ color: 'var(--accent-primary)' }}><ArrowLeft className="inline w-4 h-4 mr-1" />{category} assessments</button><div><h2 className="text-xl font-bold">{selectedAssessment?.title}</h2><p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{selectedAssessment?.description}</p></div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><label className="relative sm:col-span-2"><Search className="absolute w-4 h-4 left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} /><input value={search} onChange={(e) => { setSearch(e.target.value); setAnswerVisible(false); }} placeholder="Search questions…" className="w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} /></label><select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}><option>All</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div>
        <button onClick={() => setSavedOnly((v) => !v)} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: savedOnly ? 'var(--accent-primary)' : 'var(--border-color)' }}><Bookmark className="w-4 h-4" />{savedOnly ? 'Showing bookmarks' : 'Show bookmarked only'}</button>
        <div className="flex flex-wrap gap-2">{filtered.map((q, i) => <button key={q.id} onClick={() => { setCurrentId(q.id); setAnswerVisible(false); }} className="rounded-lg border px-3 py-2 text-xs font-semibold" style={{ backgroundColor: current?.id === q.id ? 'var(--accent-primary)' : 'var(--bg-secondary)', color: current?.id === q.id ? 'var(--accent-contrast)' : 'var(--text-primary)', borderColor: 'var(--border-color)' }}>{i + 1}. {q.title}{reviewed.includes(q.id) ? ' ✓' : ''}{bookmarked.includes(q.id) ? ' ★' : ''}</button>)}</div>
        {!current ? <div className="rounded-lg p-8 text-center" style={{ backgroundColor: 'var(--bg-secondary)' }}><p className="font-semibold">No matching questions</p><p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Try another search or filter.</p></div> :
          <article className="rounded-xl border p-4 space-y-4" style={{ borderColor: 'var(--border-color)' }}><div className="flex justify-between"><span className="text-xs rounded-full px-3 py-1" style={{ backgroundColor: 'var(--bg-secondary)' }}>{current.difficulty}</span><span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Question {currentIndex + 1} of {filtered.length}</span></div><h3 className="text-lg font-bold">{current.title}</h3><p className="text-sm leading-relaxed whitespace-pre-line">{current.question}</p>
            {answerVisible ? <div className="rounded-lg p-4 space-y-2" style={{ backgroundColor: 'var(--bg-secondary)' }}><p className="text-xs font-bold uppercase" style={{ color: 'var(--accent-primary)' }}>Suggested answer</p><p className="text-sm whitespace-pre-line">{current.answer}</p>{current.explanation && <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Tip: {current.explanation}</p>}</div> : <button onClick={() => setAnswerVisible(true)} className="rounded-lg px-4 py-2 text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>Reveal answer</button>}
            <div className="flex flex-col sm:flex-row sm:justify-between gap-3"><div className="flex flex-wrap gap-2"><button onClick={() => void toggle('review')} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--border-color)' }}><CheckCircle2 className="w-4 h-4" />{reviewed.includes(current.id) ? 'Reviewed — undo' : 'Mark reviewed'}</button><button onClick={() => void toggle('bookmark')} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--border-color)' }}>{bookmarked.includes(current.id) ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}{bookmarked.includes(current.id) ? 'Saved' : 'Bookmark'}</button></div><div className="flex gap-2"><button disabled={currentIndex === 0} onClick={() => { setCurrentId(filtered[currentIndex - 1].id); setAnswerVisible(false); }} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40" style={{ borderColor: 'var(--border-color)' }}><ChevronLeft className="w-4 h-4" />Previous</button><button disabled={currentIndex >= filtered.length - 1} onClick={() => { setCurrentId(filtered[currentIndex + 1].id); setAnswerVisible(false); }} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40" style={{ borderColor: 'var(--border-color)' }}>Next<ChevronRight className="w-4 h-4" /></button></div></div>
          </article>}
      </section>}
    </>}
  </div>;
};
