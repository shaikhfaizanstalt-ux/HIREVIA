import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';
import { AssessmentCategory, DifficultyLevel } from '../../types';

interface DraftQuestion {
  question: string;
  questionType: 'multiple_choice' | 'text_answer';
  sampleAnswer: string;
  codeSnippet: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

const createDraftQuestion = (): DraftQuestion => ({
  question: '',
  questionType: 'multiple_choice',
  sampleAnswer: '',
  codeSnippet: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
});

export const RecruiterManageAssessments: React.FC = () => {
  const { assessments, toggleAssessmentActive, addAssessment, pushToast, activeCompany } = useApp();
  const companyAssessments = assessments.filter((assessment) => assessment.companyId === activeCompany.id);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AssessmentCategory>('Technical MCQ');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [duration, setDuration] = useState('10');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<DraftQuestion[]>([createDraftQuestion()]);
  const [isSaving, setIsSaving] = useState(false);

  const updateQuestion = (index: number, patch: Partial<DraftQuestion>) => {
    setQuestions((current) => current.map((question, questionIndex) =>
      questionIndex === index ? { ...question, ...patch } : question
    ));
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    setQuestions((current) => current.map((question, index) => {
      if (index !== questionIndex) return question;
      const options = [...question.options] as DraftQuestion['options'];
      options[optionIndex] = value;
      return { ...question, options };
    }));
  };

  const resetForm = () => {
    setTitle('');
    setCategory('Technical MCQ');
    setDifficulty('Intermediate');
    setDuration('10');
    setDescription('');
    setQuestions([createDraftQuestion()]);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const minutes = Number(duration);
    if (!title.trim()) {
      pushToast('Enter an assessment title.', 'error');
      return;
    }
    if (!Number.isInteger(minutes) || minutes < 2 || minutes > 90) {
      pushToast('Assessment duration must be between 2 and 90 minutes.', 'error');
      return;
    }
    const incompleteIndex = questions.findIndex((question) =>
      !question.question.trim() || (question.questionType === 'multiple_choice' && question.options.some((option) => !option.trim())) || (question.questionType === 'text_answer' && !question.sampleAnswer.trim())
    );
    if (incompleteIndex !== -1) {
      pushToast(`Complete the question and its required answer fields for Question ${incompleteIndex + 1}.`, 'error');
      return;
    }

    setIsSaving(true);
    const saved = await addAssessment({
      title: title.trim(),
      category,
      difficulty,
      durationMinutes: minutes,
      description: description.trim() || 'Company assessment.',
      isActive: true,
      questions: questions.map((question, index) => ({
        id: `q-custom-${Date.now()}-${index}`,
        topic: category,
        question: question.question.trim(),
        questionType: question.questionType,
        sampleAnswer: question.questionType === 'text_answer' ? question.sampleAnswer.trim() : undefined,
        codeSnippet: question.codeSnippet.trim() ? question.codeSnippet : undefined,
        options: question.options.map((option) => option.trim()),
        correctIndex: question.correctIndex,
        explanation: question.explanation.trim() || 'No explanation provided.',
      })),
    });
    setIsSaving(false);
    if (!saved) return;
    setModalOpen(false);
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manage Company Assessments</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Create and manage assessments published under your registered company.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          disabled={!activeCompany.id}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
        >
          <Plus className="w-4 h-4" />
          <span>New Assessment</span>
        </button>
      </div>

      {!activeCompany.id && (
        <div className="rounded-xl border p-5 text-sm" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
          Your registered company could not be loaded. Please refresh the page or contact an administrator.
        </div>
      )}

      {companyAssessments.length === 0 && activeCompany.id && (
        <div className="rounded-xl border p-8 text-center" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <h2 className="text-base font-semibold">No assessments yet</h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Create your first assessment for {activeCompany.name}.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {companyAssessments.map((asm) => (
          <article
            key={asm.id}
            className="rounded-xl border p-5 flex flex-col justify-between gap-4"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                  {asm.category} · {asm.difficulty}
                </span>
                <StatusIndicator status={asm.isActive ? 'Active' : 'Suspended'} />
              </div>
              <h2 className="text-base font-bold">{asm.title}</h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {asm.description}
              </p>
              <p className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {asm.questions.length} Questions · {asm.durationMinutes} min
              </p>
            </div>
            <div className="pt-3 border-t flex justify-end" style={{ borderColor: 'var(--border-color)' }}>
              <button
                type="button"
                onClick={() => toggleAssessmentActive(asm.id)}
                className="rounded-lg border px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
              >
                {asm.isActive ? 'Pause Assessment' : 'Activate Assessment'}
              </button>
            </div>
          </article>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div
            className="w-full max-w-2xl rounded-xl border p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border-color)' }}>
              <div>
                <h2 className="text-lg font-bold">Create Company Assessment</h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  This assessment will be published under {activeCompany.name || 'your registered company'}. Add all questions before publishing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close assessment form"
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. SQL Query Optimization Quiz"
                  required
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AssessmentCategory)}
                    className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  >
                    <option value="Aptitude">Aptitude</option>
                    <option value="Technical MCQ">Technical MCQ</option>
                    <option value="Programming">Programming</option>
                    <option value="HR">HR</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Minutes</label>
                  <input
                    type="number"
                    min="2"
                    max="90"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    required
                    className="w-full rounded-lg border px-3 py-2 text-xs tabular-nums outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description of tested concepts"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold">Questions ({questions.length})</h3>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      Add multiple-choice questions or written-response questions.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuestions((current) => [...current, createDraftQuestion()])}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer"
                    style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Question
                  </button>
                </div>

                {questions.map((question, questionIndex) => (
                  <section
                    key={questionIndex}
                    className="rounded-lg border p-3 sm:p-4 space-y-3"
                    style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold">Question {questionIndex + 1}</h4>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setQuestions((current) => current.filter((_, index) => index !== questionIndex))}
                          aria-label={`Remove question ${questionIndex + 1}`}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs cursor-pointer"
                          style={{ color: 'var(--danger, #dc6464)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Question prompt</label>
                      <textarea
                        value={question.question}
                        onChange={(e) => updateQuestion(questionIndex, { question: e.target.value })}
                        placeholder="Enter the question"
                        rows={2}
                        required
                        className="w-full rounded-lg border px-3 py-2 text-sm outline-none resize-y"
                        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Answer format</label>
                      <select value={question.questionType} onChange={(e) => updateQuestion(questionIndex, { questionType: e.target.value as DraftQuestion['questionType'] })} className="w-full rounded-lg border px-3 py-2 text-xs outline-none" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                        <option value="multiple_choice">Multiple choice (one correct option)</option>
                        <option value="text_answer">Written response (student types an answer)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Code snippet (optional)</label>
                      <textarea value={question.codeSnippet} onChange={(e) => updateQuestion(questionIndex, { codeSnippet: e.target.value })} placeholder={"def add(a, b):\n    return a + b\n\nprint(add(5, 3))"} rows={6} spellCheck={false} aria-label={`Question ${questionIndex + 1} code snippet`} className="w-full rounded-lg border px-3 py-2 text-xs font-mono leading-relaxed outline-none resize-y whitespace-pre" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', tabSize: 4 }} />
                    </div>
                    {question.questionType === 'multiple_choice' ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {question.options.map((option, optionIndex) => (
                        <input
                          key={optionIndex}
                          type="text"
                          value={option}
                          onChange={(e) => updateOption(questionIndex, optionIndex, e.target.value)}
                          placeholder={`Option ${String.fromCharCode(65 + optionIndex)}`}
                          aria-label={`Question ${questionIndex + 1}, option ${String.fromCharCode(65 + optionIndex)}`}
                          required
                          className="rounded-lg border px-3 py-2 text-xs outline-none"
                          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        />
                      ))}
                    </div> : <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Suggested answer / evaluation guidance</label>
                      <textarea value={question.sampleAnswer} onChange={(e) => updateQuestion(questionIndex, { sampleAnswer: e.target.value })} rows={3} required placeholder="What a strong answer should cover" className="w-full rounded-lg border px-3 py-2 text-xs outline-none resize-y" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }} />
                      <p className="mt-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>Shown in the student's review as guidance; written responses are not automatically graded.</p>
                    </div>}
                    {question.questionType === 'multiple_choice' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Correct Option</label>
                        <select
                          value={question.correctIndex}
                          onChange={(e) => updateQuestion(questionIndex, { correctIndex: Number(e.target.value) })}
                          className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        >
                          <option value={0}>Option A</option>
                          <option value={1}>Option B</option>
                          <option value={2}>Option C</option>
                          <option value={3}>Option D</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Explanation (optional)</label>
                        <input
                          type="text"
                          value={question.explanation}
                          onChange={(e) => updateQuestion(questionIndex, { explanation: e.target.value })}
                          placeholder="Why this answer is correct"
                          className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                        />
                      </div>
                    </div>}
                  </section>
                ))}
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg px-5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}
                >
                  {isSaving ? 'Publishing…' : `Publish Assessment · ${questions.length} Question${questions.length === 1 ? '' : 's'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
