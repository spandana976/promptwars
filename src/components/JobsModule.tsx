import React, { useState } from 'react';
import { Briefcase, Loader2, MessageSquare, Plus } from 'lucide-react';
import { aiApi, workspaceApi } from '../lib/api.ts';
import type { JobOpportunity, ModuleId, WorkspaceData } from '../types/career.ts';

interface JobsModuleProps {
  workspace: WorkspaceData;
  onWorkspaceUpdate: (next: WorkspaceData) => void;
  onNavigate: (module: ModuleId) => void;
}

export const JobsModule: React.FC<JobsModuleProps> = ({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}) => {
  const [stageFilter, setStageFilter] = useState<'all' | JobOpportunity['stage']>('all');
  const [showAddJob, setShowAddJob] = useState(false);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('Remote / Hybrid');
  const [compensation, setCompensation] = useState('₹75,000 / mo');
  const [requiredSkillsText, setRequiredSkillsText] = useState('Python, PyTorch, Data Structures & Algorithms');

  // AI Interview Coach State
  const [interviewCompany, setInterviewCompany] = useState(workspace.jobs[0]?.company || 'Vectora AI');
  const [interviewRole, setInterviewRole] = useState(
    workspace.jobs[0]?.role || workspace.profile.targetRole
  );
  const [difficulty, setDifficulty] = useState<'Standard' | 'Rigorous'>('Standard');
  const [startingInterview, setStartingInterview] = useState(false);
  const [evaluatingInterview, setEvaluatingInterview] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<string[] | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const filteredJobs = workspace.jobs
    .filter((j) => (stageFilter === 'all' ? true : j.stage === stageFilter))
    .sort((a, b) => b.matchScore - a.matchScore);

  const handleAddJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await workspaceApi.addJob({
        company,
        role,
        location,
        type: 'Internship',
        compensation,
        requiredSkills: requiredSkillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        stage: 'saved',
      });
      onWorkspaceUpdate(res.workspace);
      setCompany('');
      setRole('');
      setShowAddJob(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add job.');
    }
  };

  const handleStartMockInterview = async (targetCompany?: string, targetRole?: string) => {
    const c = targetCompany ?? interviewCompany;
    const r = targetRole ?? interviewRole;
    setInterviewCompany(c);
    setInterviewRole(r);
    setError(null);
    setStartingInterview(true);
    try {
      const res = await aiApi.startInterview({ company: c, role: r, difficulty });
      setActiveQuestions(res.questions);
      setAnswers(res.questions.map(() => ''));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start mock interview.');
    } finally {
      setStartingInterview(false);
    }
  };

  const handleEvaluateInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestions) return;
    setError(null);
    setEvaluatingInterview(true);
    try {
      const qaPairs = activeQuestions.map((q, idx) => ({
        question: q,
        answer: answers[idx] || 'No response provided.',
      }));
      const res = await aiApi.evaluateInterview({
        company: interviewCompany,
        role: interviewRole,
        difficulty,
        qaPairs,
      });
      onWorkspaceUpdate(res.workspace);
      setActiveQuestions(null);
      setAnswers([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate interview.');
    } finally {
      setEvaluatingInterview(false);
    }
  };

  const getMissingSkills = (required: string[]) =>
    required.filter((req) => {
      const match = workspace.skills.find(
        (s) =>
          s.name.toLowerCase() === req.toLowerCase() ||
          s.name.toLowerCase().includes(req.toLowerCase())
      );
      return !match || match.level < match.targetLevel - 10;
    });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            07. Internships & Jobs
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Skill-matched opportunities ranked from your Digital Twin, application pipeline tracker, and AI Interview Coach.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddJob((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Track External Role
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {showAddJob && (
        <form
          onSubmit={handleAddJob}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <input
            type="text"
            required
            placeholder="Company name"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            required
            placeholder="Role title"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            placeholder="Compensation"
            value={compensation}
            onChange={(e) => setCompensation(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            placeholder="Required skills (comma separated)"
            value={requiredSkillsText}
            onChange={(e) => setRequiredSkillsText(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap"
          >
            Add to Pipeline
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Skill-Matched Pipeline */}
        <div className="xl:col-span-7 space-y-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['all', 'recommended', 'saved', 'applied', 'interview', 'offer'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                  stageFilter === st
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredJobs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No roles in this stage yet.
              </div>
            ) : (
              filteredJobs.map((job) => {
                const missing = getMissingSkills(job.requiredSkills);
                return (
                  <div key={job.id} className="p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <Briefcase className="w-3.5 h-3.5" />
                          <span>{job.company}</span>
                          <span aria-hidden="true">·</span>
                          <span>{job.location}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{job.compensation}</span>
                        </div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                          {job.role}
                        </h2>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                          {job.matchScore}% Match
                        </span>
                        <select
                          value={job.stage}
                          onChange={(e) =>
                            workspaceApi
                              .updateJob(job.id, { stage: e.target.value as JobOpportunity['stage'] })
                              .then((res) => onWorkspaceUpdate(res.workspace))
                          }
                          className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 capitalize"
                        >
                          <option value="recommended">Recommended</option>
                          <option value="saved">Saved</option>
                          <option value="applied">Applied</option>
                          <option value="interview">Interview</option>
                          <option value="offer">Offer</option>
                        </select>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Required: {job.requiredSkills.join(' · ')}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                      {missing.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => onNavigate('learn')}
                          className="text-amber-700 dark:text-amber-400 hover:underline text-left"
                        >
                          Skill Gap: Strengthen {missing.join(', ')} in Learn & Upskill →
                        </button>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          All target skill benchmarks met
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleStartMockInterview(job.company, job.role)}
                        className="font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                      >
                        Practice Mock Interview →
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* AI Interview Coach */}
        <section className="xl:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                AI Interview Coach
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Role-specific technical & behavioral rounds scored into your Readiness Score
              </p>
            </div>
          </div>

          {!activeQuestions ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    value={interviewCompany}
                    onChange={(e) => setInterviewCompany(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Difficulty
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as 'Standard' | 'Rigorous')}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Standard">Standard Intern Round</option>
                    <option value="Rigorous">Rigorous Systems Round</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Target Role
                </label>
                <input
                  type="text"
                  value={interviewRole}
                  onChange={(e) => setInterviewRole(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                disabled={startingInterview}
                onClick={() => handleStartMockInterview()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 whitespace-nowrap"
              >
                {startingInterview && <Loader2 className="w-4 h-4 animate-spin" />}
                Start 3-Question Mock Interview
              </button>
            </div>
          ) : (
            <form onSubmit={handleEvaluateInterview} className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {interviewCompany} · {interviewRole}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveQuestions(null)}
                  className="hover:underline"
                >
                  Cancel
                </button>
              </div>
              {activeQuestions.map((q, idx) => (
                <div key={q} className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-800 dark:text-slate-200">
                    Q{idx + 1}. {q}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={answers[idx] || ''}
                    onChange={(e) => {
                      const next = [...answers];
                      next[idx] = e.target.value;
                      setAnswers(next);
                    }}
                    placeholder="Write your structured engineering answer..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              ))}
              <button
                type="submit"
                disabled={evaluatingInterview}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 whitespace-nowrap"
              >
                {evaluatingInterview && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit & Get AI Feedback
              </button>
            </form>
          )}

          {/* Past Interview Feedback */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Recent Interview Evaluations
            </h3>
            {workspace.interviews.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete your first mock interview above to benchmark readiness.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {workspace.interviews.slice(0, 3).map((session) => (
                  <div key={session.id} className="py-3 first:pt-0 last:pb-0 text-xs space-y-1">
                    <div className="flex items-center justify-between font-medium text-slate-900 dark:text-slate-100">
                      <span>
                        {session.company} · {session.role}
                      </span>
                      <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                        {session.overallScore}/100
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      {session.summaryFeedback}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
