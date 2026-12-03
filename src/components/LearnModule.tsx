import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Circle, Loader2, Plus, BrainCircuit } from 'lucide-react';
import { aiApi, workspaceApi } from '../lib/api.ts';
import type { ModuleId, QuizQuestion, SkillItem, WorkspaceData } from '../types/career.ts';

interface LearnModuleProps {
  workspace: WorkspaceData;
  onWorkspaceUpdate: (next: WorkspaceData) => void;
  onNavigate: (module: ModuleId) => void;
}

export const LearnModule: React.FC<LearnModuleProps> = ({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}) => {
  const [selectedSkill, setSelectedSkill] = useState(workspace.skills[0]?.name || 'Python');
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[] | null>(null);
  const [quizSkill, setQuizSkill] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmittedScore, setQuizSubmittedScore] = useState<number | null>(null);

  const [studyPlanLoading, setStudyPlanLoading] = useState(false);
  const [studyPlan, setStudyPlan] = useState<{
    planSummary: string;
    sessions: Array<{ dayRange: string; focus: string; deliverable: string }>;
  } | null>(null);

  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState<SkillItem['category']>('AI & Data');
  const [error, setError] = useState<string | null>(null);

  const handleStartQuiz = async (skillName: string) => {
    setError(null);
    setQuizLoading(true);
    setQuizSubmittedScore(null);
    setAnswers({});
    setQuizSkill(skillName);
    try {
      const res = await aiApi.generateQuiz(skillName);
      setQuizQuestions(res.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate skill quiz.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!quizQuestions || quizQuestions.length === 0) return;
    let correct = 0;
    for (const q of quizQuestions) {
      if (answers[q.id] === q.correctIndex) correct += 1;
    }
    const scorePercent = Math.round((correct / quizQuestions.length) * 100);
    setQuizSubmittedScore(scorePercent);
    try {
      const res = await aiApi.submitQuizScore(quizSkill, scorePercent);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save quiz score.');
    }
  };

  const handleGenerateStudyPlan = async () => {
    setError(null);
    setStudyPlanLoading(true);
    try {
      const res = await aiApi.generateStudyPlan(selectedSkill, 8);
      setStudyPlan({ planSummary: res.planSummary, sessions: res.sessions });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate study plan.');
    } finally {
      setStudyPlanLoading(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    setError(null);
    try {
      const res = await workspaceApi.upsertSkill({
        name: newSkillName,
        category: newSkillCategory,
        level: 40,
        targetLevel: 85,
      });
      onWorkspaceUpdate(res.workspace);
      setNewSkillName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add skill.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            03. Learn & Upskill
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Analyze skill gaps, take AI-generated technical quizzes to boost your Digital Twin, and follow curated study plans.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('build')}
          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
        >
          Apply Skills in Build & Showcase →
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Interactive Skill Quiz Panel (if active) */}
      {(quizLoading || quizQuestions) && (
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-800 p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Technical Quiz: {quizSkill}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Passing updates your skill proficiency and recalculates your Career Readiness Score.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuizQuestions(null);
                setQuizSubmittedScore(null);
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            >
              Close Quiz
            </button>
          </div>

          {quizLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              Generating adaptive questions for {quizSkill}...
            </div>
          ) : (
            quizQuestions && (
              <div className="space-y-5">
                {quizQuestions.map((q, qIdx) => (
                  <div
                    key={q.id}
                    className="pt-4 first:pt-0 border-t first:border-t-0 border-slate-100 dark:border-slate-800"
                  >
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-3">
                      {qIdx + 1}. {q.prompt}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const selected = answers[q.id] === optIdx;
                        const isCorrect = quizSubmittedScore !== null && q.correctIndex === optIdx;
                        const isWrongSelection =
                          quizSubmittedScore !== null && selected && q.correctIndex !== optIdx;

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={quizSubmittedScore !== null}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`text-left px-3.5 py-2.5 text-xs rounded-lg border transition-colors ${
                              isCorrect
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                                : isWrongSelection
                                ? 'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-800 dark:text-red-200'
                                : selected
                                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200'
                                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmittedScore !== null && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{q.explanation}</p>
                    )}
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {quizSubmittedScore !== null ? (
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                      Score: {quizSubmittedScore}% — Skill level updated in your Career Digital Twin.
                    </p>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Answered {Object.keys(answers).length} of {quizQuestions.length}
                    </span>
                  )}

                  {quizSubmittedScore === null && (
                    <button
                      type="button"
                      onClick={handleSubmitQuiz}
                      disabled={Object.keys(answers).length < quizQuestions.length}
                      className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 whitespace-nowrap"
                    >
                      Submit & Score Quiz
                    </button>
                  )}
                </div>
              </div>
            )
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Skill Gap Matrix */}
        <section className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Skill Gap Matrix
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select any skill to run a technical quiz or generate an AI study plan
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {workspace.skills.map((skill) => {
              const gap = Math.max(0, skill.targetLevel - skill.level);
              return (
                <div key={skill.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {skill.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                        {skill.category} · Practiced {skill.lastPracticed}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {skill.level}% / {skill.targetLevel}%
                        {gap > 0 ? ` (−${gap})` : ' (Met)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStartQuiz(skill.name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <BrainCircuit className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        Quiz
                      </button>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all"
                      style={{ width: `${skill.level}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddSkill} className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Track new skill (e.g., FastAPI, System Design)"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              className="flex-1 min-w-48 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
            <select
              value={newSkillCategory}
              onChange={(e) => setNewSkillCategory(e.target.value as SkillItem['category'])}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              <option value="AI & Data">AI & Data</option>
              <option value="Full-Stack">Full-Stack</option>
              <option value="Core CS">Core CS</option>
              <option value="Cloud & Infra">Cloud & Infra</option>
              <option value="Soft Skills">Soft Skills</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Skill
            </button>
          </form>
        </section>

        {/* AI Study Planner + Curated Resources */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              AI Study Plan Generator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Build a 2-week sprint and automatically add tailored courses to your queue.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <select
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {workspace.skills.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} ({s.level}% / {s.targetLevel}%)
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={studyPlanLoading}
                onClick={handleGenerateStudyPlan}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap disabled:opacity-60"
              >
                {studyPlanLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Generate Plan
              </button>
            </div>

            {studyPlan && (
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">{studyPlan.planSummary}</p>
                <div className="space-y-2">
                  {studyPlan.sessions.map((s) => (
                    <div key={s.dayRange} className="text-xs">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {s.dayRange}:{' '}
                      </span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">{s.focus}</span>
                      <span className="text-slate-500 dark:text-slate-400"> — {s.deliverable}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recommended Courses & Practice
              </h2>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {workspace.learningResources.map((resItem) => (
                <div key={resItem.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      workspaceApi
                        .toggleResource(resItem.id, !resItem.completed)
                        .then((r) => onWorkspaceUpdate(r.workspace))
                    }
                    className="mt-0.5 text-slate-400 hover:text-blue-600 shrink-0"
                    aria-label={`Toggle completion for ${resItem.title}`}
                  >
                    {resItem.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        resItem.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {resItem.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {resItem.provider} · {resItem.format} · {resItem.duration} · {resItem.skillTag}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
