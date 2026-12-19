import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';
import { AssessmentAttempt, AssessmentCategory, AssessmentItem, AssessmentQuestion } from '../../types';

export const StudentAssessments: React.FC = () => {
  const { assessments, attempts, activeStudent, submitAssessmentAttempt, theme, pushToast } = useApp();

  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'All' | AssessmentCategory>('All');
  const [activeAssessment, setActiveAssessment] = useState<AssessmentItem | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [reviewAttempt, setReviewAttempt] = useState<AssessmentAttempt | null>(null);
  const [reviewQuestions, setReviewQuestions] = useState<AssessmentQuestion[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const companyGroups = Object.values(assessments.filter((assessment) => assessment.isActive).reduce<Record<string, { id: string; name: string; assessments: AssessmentItem[] }>>((groups, assessment) => {
    const id = assessment.companyId || 'platform';
    if (!groups[id]) {
      groups[id] = {
        id,
        name: assessment.companyName || (id === 'platform' ? 'HireVia Platform' : 'Company'),
        assessments: [],
      };
    }
    groups[id].assessments.push(assessment);
    return groups;
  }, {})).sort((a, b) => a.name.localeCompare(b.name));
  const selectedCompany = companyGroups.find((company) => company.id === selectedCompanyId);
  const activeList = assessments.filter(
    (assessment) => assessment.isActive
      && (assessment.companyId || 'platform') === selectedCompanyId
      && (selectedCategory === 'All' || assessment.category === selectedCategory)
  );
  const myAttempts = attempts.filter((at) => at.studentId === activeStudent.id);

  // Countdown timer when running an assessment
  useEffect(() => {
    if (!activeAssessment) return;
    if (secondsLeft <= 0) {
      handleFinishAssessment();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAssessment, secondsLeft]);

  const startAssessment = (asm: AssessmentItem) => {
    setReviewAttempt(null);
    setReviewQuestions([]);
    setIsSubmitting(false);
    setActiveAssessment(asm);
    setCurrentIdx(0);
    setAnswers({});
    setSecondsLeft(asm.durationMinutes * 60);
  };

  const handleFinishAssessment = async () => {
    if (!activeAssessment || isSubmitting) return;
    setIsSubmitting(true);
    const total = activeAssessment.questions.length;
    const elapsed = Math.max(
      10,
      activeAssessment.durationMinutes * 60 - Math.max(0, secondsLeft)
    );

    const created = await submitAssessmentAttempt({
      assessmentId: activeAssessment.id,
      assessmentTitle: activeAssessment.title,
      category: activeAssessment.category,
      studentId: activeStudent.id,
      score: 0,
      totalQuestions: total,
      timeTakenSeconds: elapsed,
      answers,
      topicBreakdown: [],
    });

    if (!created) {
      setIsSubmitting(false);
      return;
    }
    const { data: reviewRows, error: reviewError } = await (supabase as any).rpc('get_assessment_attempt_review', {
      p_assessment_id: created.assessmentId,
    });
    if (reviewError) {
      pushToast('Your score was saved, but answer explanations could not be loaded: ' + reviewError.message, 'info');
      setReviewQuestions([]);
    } else {
      setReviewQuestions((reviewRows || []).map((row: any) => ({
        id: row.id,
        question: row.question,
        codeSnippet: row.code_snippet || undefined,
        options: row.options || [],
        correctIndex: row.correct_index ?? -1,
        questionType: row.question_type || 'multiple_choice',
        sampleAnswer: row.sample_answer || undefined,
        explanation: row.explanation || '',
        topic: row.topic || 'General',
      })));
    }
    setActiveAssessment(null);
    setReviewAttempt(created);
    setIsSubmitting(false);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Topic-wise aggregate chart across attempts
  const topicPerfMap = new Map<string, { correct: number; total: number }>();
  myAttempts.forEach((att) => {
    att.topicBreakdown.forEach((tb) => {
      const prev = topicPerfMap.get(tb.topic) || { correct: 0, total: 0 };
      topicPerfMap.set(tb.topic, {
        correct: prev.correct + tb.correct,
        total: prev.total + tb.total,
      });
    });
  });
  const topicChartData = Array.from(topicPerfMap.entries()).map(([topic, val]) => ({
    topic,
    accuracy: Math.round((val.correct / Math.max(1, val.total)) * 100),
  }));

  const chartAxisColor = theme === 'dark' ? '#A3ADA0' : '#777E76';
  const chartGridColor = theme === 'dark' ? '#414A40' : '#D9DDD2';
  const chartBarColor = theme === 'dark' ? '#789982' : '#426B50';

  // 1. Active Quiz Runner View
  if (activeAssessment) {
    const q = activeAssessment.questions[currentIdx];
    const total = activeAssessment.questions.length;
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="space-y-6 max-w-5xl">
        <div
          className="rounded-xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
              {activeAssessment.category} · {activeAssessment.difficulty}
            </p>
            <h1 className="text-lg font-bold">{activeAssessment.title}</h1>
          </div>

          <div className="flex items-center gap-4">
            <div
              role="timer"
              aria-label={`Time remaining: ${formatTimer(secondsLeft)}`}
              className="inline-flex items-center gap-2 rounded-lg border-2 px-4 py-2.5 font-mono tabular-nums text-base font-extrabold shadow-md"
              style={{
                backgroundColor: '#991B1B',
                borderColor: '#EF4444',
                color: '#FFFFFF',
                boxShadow: '0 2px 10px rgba(153, 27, 27, 0.28)',
              }}
            >
              <Clock className="w-5 h-5" style={{ color: '#FCA5A5' }} />
              <span>{formatTimer(secondsLeft)}</span>
            </div>
            <button
              type="button"
              onClick={handleFinishAssessment}
              className="rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
              }}
            >
              Submit Assessment ({answeredCount}/{total})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Question Pane */}
          <div
            className="lg:col-span-8 rounded-xl border p-6 space-y-5"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
              <span className="font-mono tabular-nums font-semibold">
                Question {currentIdx + 1} of {total}
              </span>
              <span>Topic: {q.topic}</span>
            </div>

            <h2 className="text-base sm:text-lg font-semibold leading-snug whitespace-pre-wrap break-words">{q.question}</h2>

            {q.codeSnippet && (
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>Code snippet</p>
                <pre
                  aria-label="Question code snippet"
                  className="max-w-full rounded-lg border p-4 text-xs font-mono overflow-x-auto leading-relaxed whitespace-pre"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    tabSize: 4,
                  }}
                >
                  <code className="block">{q.codeSnippet}</code>
                </pre>
              </div>
            )}

            {q.questionType === 'text_answer' ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Your written response</label>
                <textarea value={typeof answers[q.id] === 'string' ? answers[q.id] as string : ''} onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))} rows={6} placeholder="Type your response here..." className="w-full rounded-lg border px-4 py-3 text-sm outline-none resize-y" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} />
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Written responses are saved for review and are not included in the automatic MCQ score.</p>
              </div>
            ) : (
            <div className="space-y-2.5">
              {q.options.map((opt, optIdx) => {
                const selected = answers[q.id] === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                    className="w-full text-left rounded-lg border px-4 py-3 text-sm transition-colors cursor-pointer flex items-center gap-3"
                    style={{
                      backgroundColor: selected ? 'var(--bg-secondary)' : 'transparent',
                      borderColor: selected ? 'var(--accent-primary)' : 'var(--border-color)',
                    }}
                  >
                    <span
                      className="w-6 h-6 rounded-md border flex items-center justify-center font-mono text-xs font-bold shrink-0"
                      style={{
                        borderColor: selected ? 'var(--accent-primary)' : 'var(--border-color)',
                        backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
                        color: selected ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                      }}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
            )}

            <div
              className="pt-4 border-t flex items-center justify-between"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              {currentIdx < total - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishAssessment}
                  className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-secondary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <span>Finish & Score</span>
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator Grid */}
          <aside
            className="lg:col-span-4 rounded-xl border p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          >
            <h3 className="text-sm font-bold">Question Navigator</h3>
            <div className="grid grid-cols-5 gap-2">
              {activeAssessment.questions.map((item, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = typeof answers[item.id] === 'number';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className="h-10 rounded-lg border font-mono tabular-nums text-xs font-bold cursor-pointer"
                    style={{
                      borderColor: isCurrent
                        ? 'var(--accent-primary)'
                        : 'var(--border-color)',
                      backgroundColor: isAnswered
                        ? 'var(--accent-primary)'
                        : 'var(--bg-secondary)',
                      color: isAnswered ? 'var(--accent-contrast)' : 'var(--text-primary)',
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="text-xs space-y-1 pt-2 border-t" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
              <p>Answered: {answeredCount} of {total}</p>
              <button
                type="button"
                onClick={() => setActiveAssessment(null)}
                className="text-xs font-medium hover:underline cursor-pointer pt-1"
                style={{ color: 'var(--status-danger)' }}
              >
                Exit without submitting
              </button>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // 2. Results & Answer Explanation Review View
  if (reviewAttempt) {
    const sourceAssessment = assessments.find((a) => a.id === reviewAttempt.assessmentId);
    const pct = reviewAttempt.totalQuestions > 0 ? Math.round((reviewAttempt.score / reviewAttempt.totalQuestions) * 100) : 0;
    const writtenQuestionCount = sourceAssessment?.questions.filter((question) => question.questionType === 'text_answer').length || 0;

    return (
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setReviewAttempt(null)}
            className="inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Assessment Centre</span>
          </button>

          {sourceAssessment && (
            <button
              type="button"
              onClick={() => startAssessment(sourceAssessment)}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Assessment</span>
            </button>
          )}
        </div>

        {/* Score Summary */}
        <section
          className="rounded-xl border p-6 grid grid-cols-1 sm:grid-cols-4 gap-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="sm:col-span-2">
            <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
              {reviewAttempt.category} · Completed {reviewAttempt.completedAt}
            </p>
            <h1 className="text-xl font-bold mt-1">{reviewAttempt.assessmentTitle}</h1>
          </div>
          <div>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Auto-graded MCQ Score
            </span>
            <p className="text-2xl font-bold font-mono tabular-nums mt-0.5" style={{ color: 'var(--accent-primary)' }}>
              {reviewAttempt.score} / {reviewAttempt.totalQuestions} ({pct}%)
            </p>
            {writtenQuestionCount > 0 && <p className="text-[11px] mt-1" style={{ color: 'var(--text-secondary)' }}>{writtenQuestionCount} written response{writtenQuestionCount === 1 ? '' : 's'} saved · not included in automatic scoring</p>}
          </div>
          <div>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Time Spent
            </span>
            <p className="text-2xl font-bold font-mono tabular-nums mt-0.5">
              {formatTimer(reviewAttempt.timeTakenSeconds)}
            </p>
          </div>
        </section>

        {/* Question-by-Question Review & Explanations */}
        {sourceAssessment && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Answer Review & Explanations</h2>
            {reviewQuestions.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Your result was saved and graded securely. Answer explanations are temporarily unavailable; return to the Assessment Centre and reopen the result after refreshing.
              </p>
            ) : reviewQuestions.map((q, idx) => {
              const userChoice = reviewAttempt.answers[q.id];
              const isWritten = q.questionType === 'text_answer';
              const isCorrect = !isWritten && userChoice === q.correctIndex;
              return (
                <article
                  key={q.id}
                  className="rounded-xl border p-5 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-semibold">
                      {idx + 1}. {q.question}
                    </h3>
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                      style={{
                        color: isWritten ? 'var(--accent-primary)' : isCorrect ? 'var(--status-success)' : 'var(--status-danger)',
                      }}
                    >
                      {isWritten ? <Clock className="w-4 h-4" /> : isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      <span>{isWritten ? 'Written response' : isCorrect ? 'Correct' : 'Incorrect'}</span>
                    </span>
                  </div>

                  {q.codeSnippet && (
                    <pre
                      className="rounded-lg border p-3 text-xs font-mono overflow-x-auto"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                      }}
                    >
                      <code>{q.codeSnippet}</code>
                    </pre>
                  )}

                  <div className="text-xs space-y-1">
                    <p>
                      <span style={{ color: 'var(--text-secondary)' }}>Your answer: </span>
                      <span className="font-semibold">
                        {typeof userChoice === 'number' ? q.options[userChoice] : typeof userChoice === 'string' && userChoice.trim() ? userChoice : 'Not answered'}
                      </span>
                    </p>
                    {isWritten ? (
                      <p><span style={{ color: 'var(--text-secondary)' }}>Suggested answer: </span><span className="font-semibold">{q.sampleAnswer || 'Review the question guidance.'}</span></p>
                    ) : (
                      <p><span style={{ color: 'var(--text-secondary)' }}>Correct answer: </span><span className="font-semibold" style={{ color: 'var(--status-success)' }}>{q.options[q.correctIndex]}</span></p>
                    )}
                  </div>

                  <p
                    className="text-xs leading-relaxed pt-2 border-t"
                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>Explanation: </strong>
                    {q.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // 3. Main Assessment Centre Overview
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Assessment Centre</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
Timed aptitude, technical, programming, and HR assessments with MCQ scoring and written-response practice.
          </p>
        </div>

      </div>

      {selectedCompanyId ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => { setSelectedCompanyId(null); setSelectedCategory('All'); }}
              className="rounded-lg border px-3 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
            >
              <span className="inline-flex items-center gap-1"><ArrowLeft className="w-3.5 h-3.5" /> All Companies</span>
            </button>
            <div>
              <h2 className="text-base font-bold">{selectedCompany?.name || 'Company Assessments'}</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Choose a category to view its assessments.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['All', 'Aptitude', 'Technical MCQ', 'Programming', 'HR'] as const).map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: selectedCategory === category ? 'var(--accent-primary)' : 'var(--border-color)',
                  backgroundColor: selectedCategory === category ? 'var(--accent-primary)' : 'var(--bg-card)',
                  color: selectedCategory === category ? 'var(--accent-contrast)' : 'var(--text-primary)',
                }}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="text-base font-bold">Companies</h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Select a company to explore its assessment categories and tests.</p>
          {companyGroups.length === 0 ? (
            <div className="rounded-xl border p-8 text-center text-sm" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
              No company assessments are available right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {companyGroups.map((company) => {
                const categories = Array.from(new Set(company.assessments.map((assessment) => assessment.category)));
                return (
                  <button
                    key={company.id}
                    type="button"
                    onClick={() => { setSelectedCompanyId(company.id); setSelectedCategory('All'); }}
                    className="rounded-xl border p-5 text-left transition-colors hover:border-[var(--accent-primary)]"
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-base font-bold">{company.name}</h3>
                      <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--accent-primary)' }}>
                        {company.assessments.length} tests
                      </span>
                    </div>
                    <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {categories.join(' · ')}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                      View assessments <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {selectedCompanyId && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {activeList.length === 0 ? (
            <p className="col-span-full rounded-xl border p-6 text-center text-sm" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
              No assessments in this category yet.
            </p>
          ) : activeList.map((asm) => {
            const past = myAttempts.find((a) => a.assessmentId === asm.id);
            return (
              <article
                key={asm.id}
                className="rounded-xl border p-5 flex flex-col justify-between gap-4"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}
              >
                <div className="space-y-2.5">
                  <div className="text-xs font-medium flex items-center gap-2" style={{ color: 'var(--accent-primary)' }}>
                    <span>{asm.category}</span><span aria-hidden="true">·</span><span>{asm.difficulty}</span>
                  </div>
                  <h2 className="text-base font-bold">{asm.title}</h2>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{asm.description}</p>
                  <p className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {asm.questions.length} Questions · {asm.durationMinutes} Minutes
                  </p>
                </div>
                <div className="pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
                  {past ? (
                    <button type="button" onClick={() => setReviewAttempt(past)} className="text-xs font-semibold hover:underline cursor-pointer" style={{ color: 'var(--accent-secondary)' }}>
                      Last: {past.score}/{past.totalQuestions} · Review
                    </button>
                  ) : (
                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Not attempted</span>
                  )}
                  <button
                    type="button"
                    onClick={() => startAssessment(asm)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
                  >
                    <Play className="w-3.5 h-3.5" /><span>{past ? 'Retake' : 'Start Test'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom: Topic-wise Performance Chart + Assessment History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          className="lg:col-span-6 rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Topic-Wise Performance (%)</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Aggregated accuracy across all completed assessment topics
          </p>
          {topicChartData.length === 0 ? (
            <p className="text-xs py-10 text-center" style={{ color: 'var(--text-secondary)' }}>
              Complete an assessment to view topic accuracy breakdown.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topicChartData} margin={{ top: 8, right: 12, left: -16, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                  <XAxis
                    dataKey="topic"
                    stroke={chartAxisColor}
                    fontSize={11}
                    tickLine={false}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                  />
                  <YAxis domain={[0, 100]} stroke={chartAxisColor} fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="accuracy" fill={chartBarColor} radius={[5, 5, 0, 0]} barSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section
          className="lg:col-span-6 rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Previous Assessment History</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Click any attempt to inspect solutions and explanations
          </p>
          {myAttempts.length === 0 ? (
            <p className="text-xs py-10 text-center" style={{ color: 'var(--text-secondary)' }}>
              No completed attempts recorded yet.
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {myAttempts.map((att) => {
                const pct = Math.round((att.score / att.totalQuestions) * 100);
                return (
                  <div
                    key={att.id}
                    className="py-3 flex items-center justify-between gap-3"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{att.assessmentTitle}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        {att.category} · {att.completedAt} · {formatTimer(att.timeTakenSeconds)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className="font-mono tabular-nums text-sm font-bold"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        {att.score}/{att.totalQuestions} ({pct}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => setReviewAttempt(att)}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          borderColor: 'var(--border-color)',
                        }}
                      >
                        Review
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
