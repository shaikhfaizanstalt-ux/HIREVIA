import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';
import {
  BookOpen, Bookmark, BookmarkCheck, CheckCircle2, ChevronLeft,
  ChevronRight, Search,
} from 'lucide-react';
import {
  INTERVIEW_QUESTION_BANK,
  InterviewCategory,
  InterviewDifficulty,
} from '../../data/interviewQuestionBank';

const CATEGORIES: Array<'All' | InterviewCategory> = [
  'All', 'Technical', 'HR', 'Aptitude & Reasoning', 'Programming',
];
const DIFFICULTIES: Array<'All' | InterviewDifficulty> = [
  'All', 'Beginner', 'Intermediate', 'Advanced',
];
const REVIEWED_KEY = 'hirevia_interview_prep_reviewed_v1';
const BOOKMARKED_KEY = 'hirevia_interview_prep_bookmarked_v1';

function loadIds(key: string): string[] {
  try {
    const value = localStorage.getItem(key);
    const parsed: unknown = value ? JSON.parse(value) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveIds(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Browser storage may be disabled or full; the current session still works.
  }
}

export const StudentInterviewPrep: React.FC = () => {
  const { session, pushToast } = useApp();
  const userKey = session?.userId || 'anonymous';
  const reviewedStorageKey = `${REVIEWED_KEY}_${userKey}`;
  const bookmarkedStorageKey = `${BOOKMARKED_KEY}_${userKey}`;

  const [questions, setQuestions] = useState(INTERVIEW_QUESTION_BANK);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(true);
  const [category, setCategory] = useState<'All' | InterviewCategory>('All');
  const [difficulty, setDifficulty] = useState<'All' | InterviewDifficulty>('All');
  const [search, setSearch] = useState('');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [currentId, setCurrentId] = useState(questions[0]?.id || '');
  const [answerVisible, setAnswerVisible] = useState(false);
  const [reviewedIds, setReviewedIds] = useState<string[]>(() => loadIds(reviewedStorageKey));
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => loadIds(bookmarkedStorageKey));

  useEffect(() => {
    let cancelled = false;
    const loadInterviewData = async () => {
      if (!session?.userId || session.role !== 'student') {
        setSyncing(false);
        return;
      }
      // Clear the previous account's in-memory state immediately when the
      // authenticated user changes. React preserves component state across
      // session changes, so relying on useState initializers can leak badges.
      setStudentId(null);
      setReviewedIds(loadIds(`${REVIEWED_KEY}_${session.userId}`));
      setBookmarkedIds(loadIds(`${BOOKMARKED_KEY}_${session.userId}`));
      setSyncing(true);
      const { data: student, error: studentError } = await supabase
        .from('students').select('id').eq('profile_id', session.userId).maybeSingle();
      if (cancelled) return;
      if (studentError || !student) {
        pushToast('Could not load your student record for interview preparation.', 'error');
        setSyncing(false);
        return;
      }
      setStudentId(student.id);
      const [questionResult, progressResult, bookmarkResult] = await Promise.all([
        (supabase as any).from('interview_questions').select('id,title,category,difficulty,question,answer,explanation').eq('is_active', true).order('category').order('title'),
        (supabase as any).from('student_interview_progress').select('question_id').eq('student_id', student.id),
        (supabase as any).from('student_interview_bookmarks').select('question_id').eq('student_id', student.id),
      ]);
      if (cancelled) return;
      if (questionResult.error) {
        pushToast('Interview questions could not be loaded from the database: ' + questionResult.error.message, 'error');
      } else if (questionResult.data?.length) {
        setQuestions(questionResult.data);
      }
      if (progressResult.error || bookmarkResult.error) {
        pushToast('Your interview progress could not be fully synchronized.', 'error');
      } else {
        setReviewedIds((progressResult.data || []).map((row: { question_id: string }) => row.question_id));
        setBookmarkedIds((bookmarkResult.data || []).map((row: { question_id: string }) => row.question_id));
      }
      setSyncing(false);
    };
    void loadInterviewData();
    return () => { cancelled = true; };
  }, [session?.userId, session?.role]);

  const filteredQuestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return questions.filter((item) =>
      (category === 'All' || item.category === category) &&
      (difficulty === 'All' || item.difficulty === difficulty) &&
      (!showBookmarkedOnly || bookmarkedIds.includes(item.id)) &&
      (!term || [item.title, item.question, item.answer]
        .some((value) => value.toLowerCase().includes(term)))
    );
  }, [category, difficulty, search, showBookmarkedOnly, bookmarkedIds]);

  const matchedIndex = filteredQuestions.findIndex((item) => item.id === currentId);
  const currentIndex = matchedIndex >= 0 ? matchedIndex : 0;
  const currentQuestion = filteredQuestions[currentIndex];
  const reviewedCount = questions.filter((item) => reviewedIds.includes(item.id)).length;
  const progress = questions.length
    ? Math.round((reviewedCount / questions.length) * 100)
    : 0;

  useEffect(() => {
    if (filteredQuestions.length > 0 && matchedIndex < 0) {
      setCurrentId(filteredQuestions[0].id);
      setAnswerVisible(false);
    }
  }, [filteredQuestions, matchedIndex]);

  const selectQuestion = (id: string) => {
    setCurrentId(id);
    setAnswerVisible(false);
  };

  const toggleReviewed = async () => {
    if (!currentQuestion) return;
    const next = reviewedIds.includes(currentQuestion.id)
      ? reviewedIds.filter((id) => id !== currentQuestion.id)
      : [...reviewedIds, currentQuestion.id];
    setReviewedIds(next);
    saveIds(reviewedStorageKey, next);
    if (studentId) {
      const query = supabase.from('student_interview_progress') as any;
      const { error } = reviewedIds.includes(currentQuestion.id)
        ? await query.delete().eq('student_id', studentId).eq('question_id', currentQuestion.id)
        : await query.upsert({ student_id: studentId, question_id: currentQuestion.id, reviewed_at: new Date().toISOString() }, { onConflict: 'student_id,question_id' });
      if (error) pushToast('Could not save interview progress: ' + error.message, 'error');
    }
  };

  const toggleBookmark = async () => {
    if (!currentQuestion) return;
    const next = bookmarkedIds.includes(currentQuestion.id)
      ? bookmarkedIds.filter((id) => id !== currentQuestion.id)
      : [...bookmarkedIds, currentQuestion.id];
    setBookmarkedIds(next);
    saveIds(bookmarkedStorageKey, next);
    if (studentId) {
      const query = supabase.from('student_interview_bookmarks') as any;
      const { error } = bookmarkedIds.includes(currentQuestion.id)
        ? await query.delete().eq('student_id', studentId).eq('question_id', currentQuestion.id)
        : await query.insert({ student_id: studentId, question_id: currentQuestion.id });
      if (error) pushToast('Could not save bookmark: ' + error.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2" style={{ color: 'var(--accent-primary)' }}>
          <BookOpen className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Career readiness</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Interview Preparation</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Practise technical, HR, aptitude, and programming questions. Reveal answers, save useful questions,
          and track what you have reviewed.
        </p>
      </header>

      {syncing && <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Syncing interview questions and your progress…</p>}
      <section className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Your preparation progress</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              {reviewedCount} of {questions.length} questions reviewed
            </p>
          </div>
          <p className="text-2xl font-bold tabular-nums">{progress}%</p>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, backgroundColor: 'var(--accent-primary)' }} />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {(['Technical', 'HR', 'Aptitude & Reasoning', 'Programming'] as InterviewCategory[]).map((name) => {
            const total = questions.filter((item) => item.category === name).length;
            const done = questions.filter((item) =>
              item.category === name && reviewedIds.includes(item.id)
            ).length;
            return (
              <div key={name} className="rounded-lg p-3" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <p className="text-xs font-semibold">{name}</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{done}/{total} reviewed</p>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <span>{bookmarkedIds.length} bookmarked</span>
          <span aria-hidden="true">·</span>
          <span>{questions.length - reviewedCount} remaining</span>
        </div>
      </section>

      <section className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="md:col-span-1 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
            <input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setAnswerVisible(false); }}
              placeholder="Search questions..."
              aria-label="Search interview questions"
              className="w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none"
              style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </label>
          <label className="text-xs font-semibold">
            Category
            <select value={category} onChange={(event) => { setCategory(event.target.value as 'All' | InterviewCategory); setAnswerVisible(false); }} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
              {CATEGORIES.map((value) => <option key={value} value={value}>{value === 'All' ? 'All categories' : value}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold">
            Difficulty
            <select value={difficulty} onChange={(event) => { setDifficulty(event.target.value as 'All' | InterviewDifficulty); setAnswerVisible(false); }} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
              {DIFFICULTIES.map((value) => <option key={value} value={value}>{value === 'All' ? 'All levels' : value}</option>)}
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={() => { setShowBookmarkedOnly((value) => !value); setAnswerVisible(false); }}
          aria-pressed={showBookmarkedOnly}
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold"
          style={{ borderColor: showBookmarkedOnly ? 'var(--accent-primary)' : 'var(--border-color)', color: showBookmarkedOnly ? 'var(--accent-primary)' : 'var(--text-primary)', backgroundColor: 'var(--bg-secondary)' }}
        >
          <Bookmark className="w-4 h-4" />
          {showBookmarkedOnly ? 'Showing saved questions' : 'Show bookmarked questions'}
          <span>({bookmarkedIds.length})</span>
        </button>

        <div className="flex flex-wrap gap-2">
          {filteredQuestions.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectQuestion(item.id)}
              aria-current={currentQuestion?.id === item.id ? 'true' : undefined}
              className="rounded-lg border px-3 py-2 text-xs font-semibold"
              style={{
                backgroundColor: currentQuestion?.id === item.id ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                color: currentQuestion?.id === item.id ? 'var(--accent-contrast)' : 'var(--text-primary)',
                borderColor: currentQuestion?.id === item.id ? 'var(--accent-primary)' : 'var(--border-color)',
              }}
            >
              {index + 1}. {item.title}{reviewedIds.includes(item.id) ? ' ✓' : ''}{bookmarkedIds.includes(item.id) ? ' ★' : ''}
            </button>
          ))}
        </div>

        {!currentQuestion ? (
          <div className="rounded-lg p-8 text-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <p className="font-semibold">No matching questions</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              Try another search or filter, or bookmark a question first.
            </p>
          </div>
        ) : (
          <article className="rounded-xl border p-5 space-y-4" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold rounded-full px-3 py-1" style={{ backgroundColor: 'var(--bg-secondary)' }}>{currentQuestion.category}</span>
                <span className="text-xs font-semibold rounded-full px-3 py-1" style={{ backgroundColor: 'var(--bg-secondary)' }}>{currentQuestion.difficulty}</span>
              </div>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Question {currentIndex + 1} of {filteredQuestions.length}</span>
            </div>
            <h2 className="text-lg font-bold">{currentQuestion.title}</h2>
            <p className="text-sm leading-relaxed">{currentQuestion.question}</p>

            {answerVisible ? (
              <div className="rounded-lg p-4 space-y-2" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <p className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent-primary)' }}>Suggested answer</p>
                <p className="text-sm leading-relaxed whitespace-pre-line">{currentQuestion.answer}</p>
                {currentQuestion.explanation && <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Tip: {currentQuestion.explanation}</p>}
              </div>
            ) : (
              <button type="button" onClick={() => setAnswerVisible(true)} className="rounded-lg px-4 py-2.5 text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>Reveal answer</button>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={toggleReviewed} className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: 'var(--border-color)', color: reviewedIds.includes(currentQuestion.id) ? 'var(--status-success)' : 'var(--text-primary)' }}>
                  <CheckCircle2 className="w-4 h-4" />
                  {reviewedIds.includes(currentQuestion.id) ? 'Reviewed — undo' : 'Mark as reviewed'}
                </button>
                <button type="button" onClick={toggleBookmark} aria-pressed={bookmarkedIds.includes(currentQuestion.id)} className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: bookmarkedIds.includes(currentQuestion.id) ? 'var(--accent-primary)' : 'var(--border-color)', color: bookmarkedIds.includes(currentQuestion.id) ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                  {bookmarkedIds.includes(currentQuestion.id) ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  {bookmarkedIds.includes(currentQuestion.id) ? 'Saved' : 'Bookmark'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" disabled={currentIndex === 0} onClick={() => selectQuestion(filteredQuestions[currentIndex - 1].id)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40" style={{ borderColor: 'var(--border-color)' }}><ChevronLeft className="w-4 h-4" />Previous</button>
                <button type="button" disabled={currentIndex >= filteredQuestions.length - 1} onClick={() => selectQuestion(filteredQuestions[currentIndex + 1].id)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40" style={{ borderColor: 'var(--border-color)' }}>Next<ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          </article>
        )}
      </section>
      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
        Review progress and bookmarks are saved to your HireVia student account and synchronized across devices.
      </p>
    </div>
  );
};
