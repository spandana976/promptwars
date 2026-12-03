import React, { useState } from 'react';
import { CheckCircle2, Circle, Clock, Loader2, Plus, Sparkles } from 'lucide-react';
import { aiApi, workspaceApi } from '../lib/api.ts';
import type { ModuleId, RoadmapMilestone, WorkspaceData } from '../types/career.ts';

interface RoadmapModuleProps {
  workspace: WorkspaceData;
  onWorkspaceUpdate: (next: WorkspaceData) => void;
  onNavigate: (module: ModuleId) => void;
}

export const RoadmapModule: React.FC<RoadmapModuleProps> = ({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}) => {
  const [horizonFilter, setHorizonFilter] = useState<'all' | 'daily' | 'weekly' | 'monthly'>('all');
  const [targetRole, setTargetRole] = useState(workspace.profile.targetRole);
  const [weeklyHours, setWeeklyHours] = useState(12);
  const [generating, setGenerating] = useState(false);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [customHorizon, setCustomHorizon] = useState<RoadmapMilestone['horizon']>('weekly');
  const [customSkillTag, setCustomSkillTag] = useState(workspace.skills[0]?.name || 'Python');
  const [error, setError] = useState<string | null>(null);

  const filtered = workspace.roadmap.filter((m) =>
    horizonFilter === 'all' ? true : m.horizon === horizonFilter
  );

  const completedCount = workspace.roadmap.filter((m) => m.status === 'completed').length;
  const completionPct =
    workspace.roadmap.length > 0 ? Math.round((completedCount / workspace.roadmap.length) * 100) : 0;

  const handleGenerateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGenerating(true);
    try {
      const res = await aiApi.generateRoadmap({
        targetRole,
        weeklyHours,
        focusHorizon: horizonFilter === 'all' ? 'daily, weekly, and monthly' : horizonFilter,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCycleStatus = async (milestone: RoadmapMilestone) => {
    setError(null);
    const nextStatus: RoadmapMilestone['status'] =
      milestone.status === 'pending'
        ? 'in_progress'
        : milestone.status === 'in_progress'
        ? 'completed'
        : 'pending';
    try {
      const res = await workspaceApi.toggleRoadmapMilestone(milestone.id, nextStatus);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update milestone.');
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    setError(null);
    try {
      const res = await workspaceApi.addRoadmapMilestone({
        title: customTitle,
        description: customDescription,
        horizon: customHorizon,
        skillTag: customSkillTag,
        estimatedHours: 4,
      });
      onWorkspaceUpdate(res.workspace);
      setCustomTitle('');
      setCustomDescription('');
      setAddingCustom(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add milestone.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            02. Personalized Roadmap
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Structured progression across daily, weekly, and monthly milestones. Completing milestones boosts your Digital Twin skills.
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">Overall Completion</span>
          <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {completionPct}%
          </span>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* AI Personalized Learning Planner Bar */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
        <form onSubmit={handleGenerateRoadmap} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Target Role for Roadmap
            </label>
            <input
              type="text"
              required
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Weekly Study Hours
            </label>
            <input
              type="number"
              min={2}
              max={60}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="md:col-span-4 flex items-center gap-2">
            <button
              type="submit"
              disabled={generating}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate AI Roadmap
            </button>
            <button
              type="button"
              onClick={() => setAddingCustom((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Goal
            </button>
          </div>
        </form>

        {addingCustom && (
          <form
            onSubmit={handleAddCustom}
            className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <div className="md:col-span-4">
              <input
                type="text"
                required
                placeholder="Milestone title"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="md:col-span-4">
              <input
                type="text"
                placeholder="Description or deliverable"
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="md:col-span-2">
              <select
                value={customHorizon}
                onChange={(e) => setCustomHorizon(e.target.value as RoadmapMilestone['horizon'])}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full px-3 py-2 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 whitespace-nowrap"
              >
                Save Goal
              </button>
            </div>
            <div className="md:col-span-4">
              <select
                value={customSkillTag}
                onChange={(e) => setCustomSkillTag(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {workspace.skills.map((s) => (
                  <option key={s.id} value={s.name}>
                    Linked Skill: {s.name}
                  </option>
                ))}
              </select>
            </div>
          </form>
        )}
      </section>

      {/* Filter Segmented Control + Milestone List */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          {(['all', 'daily', 'weekly', 'monthly'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setHorizonFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                horizonFilter === tab
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab === 'all' ? 'All Horizons' : `${tab} Goals`}
            </button>
          ))}
        </div>

        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {completedCount} of {workspace.roadmap.length} milestones completed
        </span>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No milestones in this horizon yet. Generate an AI roadmap or add a custom goal above.
          </div>
        ) : (
          filtered.map((item, idx) => (
            <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => handleCycleStatus(item)}
                  aria-label={`Cycle status for ${item.title}`}
                  className="mt-0.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
                >
                  {item.status === 'completed' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : item.status === 'in_progress' ? (
                    <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">0{idx + 1}.</span>
                    <span>{item.phase}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{item.horizon}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.estimatedHours}h est.</span>
                  </div>
                  <h3
                    className={`text-base font-semibold mt-1 ${
                      item.status === 'completed'
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{item.description}</p>
                  <div className="flex flex-wrap items-center gap-4 mt-2.5 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Skill: <strong className="font-medium text-slate-700 dark:text-slate-300">{item.skillTag}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('learn')}
                      className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Practice in Learn & Upskill →
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 sm:ml-4">
                <select
                  value={item.status}
                  onChange={(e) =>
                    workspaceApi
                      .toggleRoadmapMilestone(item.id, e.target.value as RoadmapMilestone['status'])
                      .then((res) => onWorkspaceUpdate(res.workspace))
                  }
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
