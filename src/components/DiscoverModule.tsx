import React, { useState } from 'react';
import { ArrowRight, Compass, Loader2, TrendingUp, Check } from 'lucide-react';
import { aiApi } from '../lib/api.ts';
import type { ModuleId, WorkspaceData } from '../types/career.ts';

interface DiscoverModuleProps {
  workspace: WorkspaceData;
  onWorkspaceUpdate: (next: WorkspaceData) => void;
  onNavigate: (module: ModuleId) => void;
}

const INTEREST_OPTIONS = [
  'Machine Learning',
  'LLM Systems',
  'Distributed Backend',
  'Full-Stack Product',
  'Cloud & DevOps',
  'Developer Tools',
  'Data Engineering',
  'Cybersecurity',
  'Mobile Engineering',
];

export const DiscoverModule: React.FC<DiscoverModuleProps> = ({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}) => {
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    workspace.profile.careerInterests
  );
  const [strengths, setStrengths] = useState(
    'Strong Python/TypeScript coding and debugging complex data flows.'
  );
  const [workStyle, setWorkStyle] = useState(
    'Hands-on system building with fast iteration and measurable benchmarks.'
  );
  const [goals, setGoals] = useState(workspace.profile.goals);
  const [runningAssessment, setRunningAssessment] = useState(false);
  const [adoptingPath, setAdoptingPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((item) => item !== interest) : [...prev, interest]
    );
  };

  const handleRunDiscovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setRunningAssessment(true);
    try {
      const res = await aiApi.runDiscovery({
        interests: selectedInterests,
        strengths,
        workStyle,
        goals,
      });
      onWorkspaceUpdate(res.workspace);
      setSuccessMsg('Career Discovery updated from your Digital Twin and assessment inputs.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run career discovery.');
    } finally {
      setRunningAssessment(false);
    }
  };

  const handleAdoptPath = async (roleTitle: string) => {
    setError(null);
    setAdoptingPath(roleTitle);
    try {
      const res = await aiApi.generateRoadmap({
        targetRole: roleTitle,
        weeklyHours: 12,
      });
      onWorkspaceUpdate(res.workspace);
      onNavigate('roadmap');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to adopt career path.');
    } finally {
      setAdoptingPath(null);
    }
  };

  const { discovery } = workspace;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            01. Discover Your Path
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Assess interests and strengths, uncover skill gaps, and adopt a target path into your active roadmap.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Current Target: {workspace.profile.targetRole}
        </span>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-700 dark:text-emerald-300">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Assessment Form */}
        <section className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              AI Interest & Strengths Assessment
            </h2>
          </div>

          <form onSubmit={handleRunDiscovery} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Select Career Interests
              </label>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((interest) => {
                  const active = selectedInterests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleInterest(interest)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Technical Strengths
              </label>
              <textarea
                rows={2}
                value={strengths}
                onChange={(e) => setStrengths(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Preferred Engineering Environment
              </label>
              <input
                type="text"
                value={workStyle}
                onChange={(e) => setWorkStyle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                12-Month Career Goal
              </label>
              <textarea
                rows={2}
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={runningAssessment}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {runningAssessment && <Loader2 className="w-4 h-4 animate-spin" />}
              Run AI Career Discovery
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Profile Synthesis
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {discovery.strengthsSummary}
            </p>
            <div>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block mb-1">
                Priority Growth Areas
              </span>
              <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400 list-disc pl-4">
                {discovery.growthAreas.map((area) => (
                  <li key={area}>{area}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Recommended Career Paths + Trending Tech Careers */}
        <div className="lg:col-span-7 space-y-6">
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recommended Career Paths
            </h2>
            <div className="space-y-4">
              {discovery.recommendedPaths.map((path) => {
                const isAdopted =
                  workspace.profile.targetRole.toLowerCase() === path.title.toLowerCase();
                return (
                  <article
                    key={path.title}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                          {path.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                          {path.matchScore}% Match · {path.demandTrend} · {path.salaryBand}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={adoptingPath === path.title}
                        onClick={() => handleAdoptPath(path.title)}
                        className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          isAdopted
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                      >
                        {adoptingPath === path.title ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" />
                        )}
                        {isAdopted ? 'Regenerate Roadmap' : 'Adopt Path & Build Roadmap'}
                      </button>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                      {path.whyItFits}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                          Matched Strengths
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {path.strengthsMatched.join(' · ')}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                          Gaps to Close
                        </span>
                        <span className="text-amber-700 dark:text-amber-400">
                          {path.skillGaps.join(' · ')}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                      <span className="font-medium text-slate-700 dark:text-slate-300">First Step: </span>
                      {path.firstStep}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Trending Technology Careers
              </h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {discovery.trendingCareers.map((item) => (
                <div
                  key={item.title}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.focusArea}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      {item.growthRate} demand
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdoptPath(item.title)}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      Generate Roadmap →
                    </button>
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
