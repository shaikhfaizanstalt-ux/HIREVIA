import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { INTERVIEW_QUESTION_BANK, InterviewCategory, InterviewDifficulty } from '../../data/interviewQuestionBank';

const CATEGORIES: Array<'All' | InterviewCategory> = ['All', 'Technical', 'HR', 'Aptitude & Reasoning'];
const DIFFICULTIES: Array<'All' | InterviewDifficulty> = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const STORAGE_KEY = 'hirevia_interview_prep_reviewed_v1';

function loadReviewed(storageKey: string): string[] {
  try {
    const value = localStorage.getItem(storageKey);
    const parsed: unknown = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export const StudentInterviewPrep: React.FC = () => {
  const { session } = useApp();
  const storageKey = session?.userId ? `${STORAGE_KEY}_${session.userId}` : `${STORAGE_KEY}_anonymous`;
  const [category, setCategory] = useState<'All' | InterviewCategory>('All');
  const [difficulty, setDifficulty] = useState<'All' | InterviewDifficulty>('All');
  const [search, setSearch] = useState('');
  const [currentId, setCurrentId] = useState(INTERVIEW_QUESTION_BANK[0]?.id || '');
  const [answerVisible, setAnswerVisible] = useState(false);
  const [reviewedIds, setReviewedIds] = useState<string[]>(() => loadReviewed(storageKey));

  useEffect(() => {
    setReviewedIds(loadReviewed(storageKey));
  }, [storageKey]);

  const filteredQuestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return INTERVIEW_QUESTION_BANK.filter((item) =>
      (category === 'All' || item.category === category) &&
      (difficulty === 'All' || item.difficulty === difficulty) &&
      (!term || [item.title, item.question, item.answer].some((value) => value.toLowerCase().includes(term)))
    );
  }, [category, difficulty, search]);

  const matchedIndex = filteredQuestions.findIndex((item) => item.id === currentId);
  const currentIndex = matchedIndex >= 0 ? matchedIndex : 0;
  const currentQuestion = filteredQuestions[currentIndex];
  const reviewedCount = INTERVIEW_QUESTION_BANK.filter((item) => reviewedIds.includes(item.id)).length;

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

  const changeFilter = (update: () => void) => {
    update();
    setAnswerVisible(false);
  };

  const toggleReviewed = () => {
    if (!currentQuestion) return;
    const next = reviewedIds.includes(currentQuestion.id)
      ? reviewedIds.filter((id) => id !== currentQuestion.id)
      : [...reviewedIds, currentQuestion.id];
    setReviewedIds(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* browser storage may be disabled */ }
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
          Practise technical, HR, and aptitude questions. Reveal answers when you are ready, then mark questions as reviewed to track your progress.
        </p>
      </header>

      <section className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Your preparation progress</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{reviewedCount} of {INTERVIEW_QUESTION_BANK.length} questions reviewed</p>
          </div>
          <p className="text-2xl font-bold tabular-nums">{Math.round((reviewedCount / INTERVIEW_QUESTION_BANK.length) * 100)}%</p>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <div className="h-full rounded-full" style={{ width: `${(reviewedCount / INTERVIEW_QUESTION_BANK.length) * 100}%`, backgroundColor: 'var(--accent-primary)' }} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {(['Technical', 'HR', 'Aptitude & Reasoning'] as InterviewCategory[]).map((name) => {
            const total = INTERVIEW_QUESTION_BANK.filter((item) => item.category === name).length;
            const done = INTERVIEW_QUESTION_BANK.filter((item) => item.category === name && reviewedIds.includes(item.id)).length;
            return <div key={name} className="rounded-lg p-3" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <p className="text-xs font-semibold">{name}</p><p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{done}/{total} reviewed</p>
            </div>;
          })}
        </div>
      </section>

      <section className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="md:col-span-1 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
            <input value={search} onChange={(event) => changeFilter(() => setSearch(event.target.value))} placeholder="Search questions..." className="w-full rounded-lg border pl-9 pr-3 py-2.5 text-sm outline-none" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
          </label>
          <label className="text-xs font-semibold">
            Category
            <select value={category} onChange={(event) => changeFilter(() => setCategory(event.target.value as 'All' | InterviewCategory))} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
              {CATEGORIES.map((value) => <option key={value} value={value}>{value === 'All' ? 'All categories' : value}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold">
            Difficulty
            <select value={difficulty} onChange={(event) => changeFilter(() => setDifficulty(event.target.value as 'All' | InterviewDifficulty))} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
              {DIFFICULTIES.map((value) => <option key={value} value={value}>{value === 'All' ? 'All levels' : value}</option>)}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {filteredQuestions.map((item, index) => (
            <button key={item.id} type="button" onClick={() => selectQuestion(item.id)} aria-current={currentQuestion?.id === item.id ? 'true' : undefined}
              className="rounded-lg border px-3 py-2 text-xs font-semibold"
              style={{ backgroundColor: currentQuestion?.id === item.id ? 'var(--accent-primary)' : 'var(--bg-secondary)', color: currentQuestion?.id === item.id ? 'var(--accent-contrast)' : 'var(--text-primary)', borderColor: currentQuestion?.id === item.id ? 'var(--accent-primary)' : 'var(--border-color)' }}>
              {index + 1}. {item.title}{reviewedIds.includes(item.id) ? ' ✓' : ''}
            </button>
          ))}
        </div>

        {!currentQuestion ? (
          <div className="rounded-lg p-8 text-center" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <p className="font-semibold">No matching questions</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Try another search term or change the filters.</p>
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
              <button type="button" onClick={toggleReviewed} className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold" style={{ borderColor: 'var(--border-color)', color: reviewedIds.includes(currentQuestion.id) ? 'var(--status-success)' : 'var(--text-primary)' }}>
                <CheckCircle2 className="w-4 h-4" />{reviewedIds.includes(currentQuestion.id) ? 'Reviewed — undo' : 'Mark as reviewed'}
              </button>
              <div className="flex items-center gap-2">
                <button type="button" disabled={currentIndex === 0} onClick={() => selectQuestion(filteredQuestions[currentIndex - 1].id)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40" style={{ borderColor: 'var(--border-color)' }}><ChevronLeft className="w-4 h-4" />Previous</button>
                <button type="button" disabled={currentIndex >= filteredQuestions.length - 1} onClick={() => selectQuestion(filteredQuestions[currentIndex + 1].id)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40" style={{ borderColor: 'var(--border-color)' }}>Next<ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          </article>
        )}
      </section>
      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Your reviewed-question progress is saved in this browser on this device. It is not yet synchronized across devices or stored in your Hirevia account.</p>
    </div>
  );
};
