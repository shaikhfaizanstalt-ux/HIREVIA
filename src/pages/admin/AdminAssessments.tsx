import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';
import { AssessmentCategory, DifficultyLevel } from '../../types';

export const AdminAssessments: React.FC = () => {
  const { assessments, toggleAssessmentActive, addAssessment, pushToast } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AssessmentCategory>('Technical MCQ');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [duration, setDuration] = useState('10');
  const [description, setDescription] = useState('');
  const [qText, setQText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !qText.trim() || !optA.trim() || !optB.trim()) {
      pushToast('Provide an assessment title, question prompt, and answer options.', 'error');
      return;
    }
    setIsSaving(true);
    const saved = await addAssessment({
      title: title.trim(),
      category,
      difficulty,
      durationMinutes: Number(duration) || 10,
      description: description.trim() || 'Custom platform benchmark assessment.',
      isActive: true,
      questions: [
        {
          id: `q-custom-${Date.now()}`,
          topic: category,
          question: qText.trim(),
          options: [
            optA.trim(),
            optB.trim(),
            optC.trim() || 'None of the above',
            optD.trim() || 'All of the above',
          ],
          correctIndex,
          explanation: explanation.trim() || 'Verified by platform assessment review.',
        },
      ],
    });
    setIsSaving(false);
    if (!saved) return;
    setModalOpen(false);
    setTitle('');
    setQText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setExplanation('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manage Assessments</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Publish, pause, or add aptitude and technical benchmarks available in the Student Assessment Centre.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>New Assessment</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {assessments.map((asm) => (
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
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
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
            className="w-full max-w-xl rounded-xl border p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            <div
              className="flex items-center justify-between pb-3 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h2 className="text-lg font-bold">Create Platform Assessment</h2>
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

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. SQL Query Optimization Quiz"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AssessmentCategory)}
                    className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  >
                    <option value="Aptitude">Aptitude</option>
                    <option value="Technical MCQ">Technical MCQ</option>
                    <option value="Programming">Programming</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Difficulty
                  </label>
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
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Minutes
                  </label>
                  <input
                    type="number"
                    min="2"
                    max="90"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-xs tabular-nums outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description of tested concepts"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="pt-2 border-t space-y-3" style={{ borderColor: 'var(--border-color)' }}>
                <p className="text-xs font-bold">Starter Question</p>
                <input
                  type="text"
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Question prompt"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={optA}
                    onChange={(e) => setOptA(e.target.value)}
                    placeholder="Option A"
                    className="rounded-lg border px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                  <input
                    type="text"
                    value={optB}
                    onChange={(e) => setOptB(e.target.value)}
                    placeholder="Option B"
                    className="rounded-lg border px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                  <input
                    type="text"
                    value={optC}
                    onChange={(e) => setOptC(e.target.value)}
                    placeholder="Option C"
                    className="rounded-lg border px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                  <input
                    type="text"
                    value={optD}
                    onChange={(e) => setOptD(e.target.value)}
                    placeholder="Option D"
                    className="rounded-lg border px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Correct Option
                    </label>
                    <select
                      value={correctIndex}
                      onChange={(e) => setCorrectIndex(Number(e.target.value))}
                      className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                      style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                    >
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Explanation
                    </label>
                    <input
                      type="text"
                      value={explanation}
                      onChange={(e) => setExplanation(e.target.value)}
                      placeholder="Why this answer is correct"
                      className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                      style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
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
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  {isSaving ? 'Publishing…' : 'Publish Assessment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
