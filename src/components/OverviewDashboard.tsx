import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Loader2,
  RefreshCw,
  Edit3,
  Save,
} from 'lucide-react';
import { aiApi, workspaceApi } from '../lib/api.ts';
import type { ModuleId, WorkspaceData } from '../types/career.ts';

interface OverviewDashboardProps {
  workspace: WorkspaceData;
  onWorkspaceUpdate: (next: WorkspaceData) => void;
  onNavigate: (module: ModuleId) => void;
  onOpenAgent: (prefill?: string) => void;
}

const MODULE_LABELS: Record<ModuleId, string> = {
  dashboard: 'Overview',
  discover: 'Discover',
  roadmap: 'Roadmap',
  learn: 'Learn & Upskill',
  build: 'Build & Showcase',
  opportunities: 'Opportunities',
  identity: 'Professional Identity',
  jobs: 'Internships & Jobs',
  agent: 'AI Career Agent',
};

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
  onOpenAgent,
}) => {
  const [refreshingTasks, setRefreshingTasks] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: workspace.profile.name,
    college: workspace.profile.college,
    branch: workspace.profile.branch,
    year: workspace.profile.year,
    targetRole: workspace.profile.targetRole,
    goals: workspace.profile.goals,
  });

  const { profile, readiness, digitalTwin, dailyTasks, skills, roadmap, projects, opportunities, jobs } =
    workspace;

  const completedMilestones = roadmap.filter((m) => m.status === 'completed').length;
  const roadmapPct = roadmap.length > 0 ? Math.round((completedMilestones / roadmap.length) * 100) : 0;

  const predictionChartData = [
    ...readiness.history,
    { label: '+4 Wks', score: digitalTwin.predictedReadinessIn4Weeks },
    { label: '+8 Wks', score: digitalTwin.predictedReadinessIn8Weeks },
  ];

  const skillChartData = skills.slice(0, 6).map((s) => ({
    name: s.name.length > 14 ? `${s.name.slice(0, 12)}…` : s.name,
    fullName: s.name,
    current: s.level,
    target: s.targetLevel,
  }));

  const handleToggleTask = async (taskId: string, current: boolean) => {
    setTogglingTaskId(taskId);
    setTaskError(null);
    try {
      const res = await workspaceApi.toggleDailyTask(taskId, !current);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : 'Failed to update task.');
    } finally {
      setTogglingTaskId(null);
    }
  };

  const handleRefreshDailyTasks = async () => {
    setRefreshingTasks(true);
    setTaskError(null);
    try {
      const res = await aiApi.refreshDailyTasks();
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : 'Could not refresh today’s tasks.');
    } finally {
      setRefreshingTasks(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await workspaceApi.updateProfile(profileForm);
      onWorkspaceUpdate(res.workspace);
      setEditingProfile(false);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Student Profile & Welcome Header */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0 flex items-center justify-center text-lg font-semibold text-slate-600 dark:text-slate-300">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                profile.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Career Operating System · Active Journey
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5 text-balance">
                Welcome back, {profile.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                <span>{profile.college}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.branch}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.year}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Target: {profile.targetRole}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setProfileForm({
                  name: profile.name,
                  college: profile.college,
                  branch: profile.branch,
                  year: profile.year,
                  targetRole: profile.targetRole,
                  goals: profile.goals,
                });
                setEditingProfile((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {editingProfile ? 'Cancel Edit' : 'Edit Profile'}
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenAgent(
                  `Review my Career Digital Twin and suggest my highest-impact action for ${profile.targetRole} today.`
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
            >
              Ask AI Career Agent
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Name
              </label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                College
              </label>
              <input
                type="text"
                required
                value={profileForm.college}
                onChange={(e) => setProfileForm({ ...profileForm, college: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Target Role
              </label>
              <input
                type="text"
                required
                value={profileForm.targetRole}
                onChange={(e) => setProfileForm({ ...profileForm, targetRole: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Branch
              </label>
              <input
                type="text"
                required
                value={profileForm.branch}
                onChange={(e) => setProfileForm({ ...profileForm, branch: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Year
              </label>
              <input
                type="text"
                required
                value={profileForm.year}
                onChange={(e) => setProfileForm({ ...profileForm, year: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity w-full sm:w-auto whitespace-nowrap"
              >
                {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Profile
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Primary Focal Row: Career Readiness Score + What Should I Do Today */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Career Readiness Score + Progress Predictor */}
        <section className="xl:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Career Readiness Score
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Weighted dynamically from skills, roadmap velocity, projects, identity, and interviews
                </p>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {readiness.overall}
                </span>
                <span className="text-sm font-mono text-slate-400 dark:text-slate-500">/ 100</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
              {[
                { label: 'Skills', val: readiness.skillsMastery },
                { label: 'Roadmap', val: readiness.roadmapVelocity },
                { label: 'Projects', val: readiness.projectPortfolio },
                { label: 'Identity', val: readiness.identityQuality },
                { label: 'Interviews', val: readiness.interviewReadiness },
              ].map((dim) => (
                <div key={dim.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 dark:text-slate-400">{dim.label}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                      {dim.val}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                      style={{ width: `${dim.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Readiness Trajectory & AI Progress Predictor
              </span>
              <span className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400">
                Projected +8 wks: {digitalTwin.predictedReadinessIn8Weeks}/100
              </span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={predictionChartData} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="readinessFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #1E293B',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#readinessFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* What Should I Do Today? */}
        <section className="xl:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  What Should I Do Today?
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Three AI-prioritized actions linked directly to your modules
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefreshDailyTasks}
                disabled={refreshingTasks}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {refreshingTasks ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                Refresh Plan
              </button>
            </div>

            {taskError && (
              <div className="mt-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                {taskError}
              </div>
            )}

            <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
              {dailyTasks.map((task) => (
                <div key={task.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
                  <button
                    type="button"
                    disabled={togglingTaskId === task.id}
                    onClick={() => handleToggleTask(task.id, task.completed)}
                    aria-label={task.completed ? 'Mark task incomplete' : 'Mark task completed'}
                    className="mt-0.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        task.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{task.rationale}</p>
                    <div className="flex items-center justify-between gap-2 mt-2 text-xs">
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        +{task.impactPoints} pts · {MODULE_LABELS[task.moduleTarget]}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate(task.moduleTarget)}
                        className="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                      >
                        Open {MODULE_LABELS[task.moduleTarget]}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">
              {dailyTasks.filter((t) => t.completed).length}/{dailyTasks.length} completed today
            </span>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
            >
              View Full Roadmap →
            </button>
          </div>
        </section>
      </div>

      {/* Career Digital Twin + Skills Progress Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Career Digital Twin */}
        <section className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Career Digital Twin
              </h2>
              <span className="text-xs font-mono font-medium text-blue-600 dark:text-blue-400">
                {digitalTwin.readinessTier}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {digitalTwin.archetype} · Live synthesis across all 8 modules
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Verified Strengths
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {digitalTwin.topStrengths.join(' · ')}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Critical Skill Gaps
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('learn')}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Close Gaps →
                  </button>
                </div>
                <div className="space-y-2.5">
                  {digitalTwin.criticalGaps.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      All tracked skills currently meet or exceed target levels.
                    </p>
                  ) : (
                    digitalTwin.criticalGaps.map((gap) => (
                      <div key={gap.skill}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-700 dark:text-slate-300">{gap.skill}</span>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {gap.current}% / {gap.target}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-500"
                            style={{ width: `${gap.current}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Verified Artifacts</span>
                  <span className="text-lg font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {digitalTwin.verifiedProjectsCount} projects
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Active Pipeline</span>
                  <span className="text-lg font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {digitalTwin.activeApplicationsCount} roles
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">Next Roadmap Milestone</span>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
              {digitalTwin.nextMilestoneTitle}
            </p>
          </div>
        </section>

        {/* Skills Progress Chart */}
        <section className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Skills Mastery vs Target Benchmark
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Updated automatically when you pass skill quizzes or complete roadmap milestones
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('learn')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Take Skill Assessment →
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillChartData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid #1E293B',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="current" name="Current Level" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="target" name="Target Level" fill="#94A3B8" fillOpacity={0.35} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Connected Module Snapshots: Roadmap, Projects, Opportunities, Jobs */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* Learning Roadmap Snapshot */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Learning Roadmap</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {roadmapPct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-3 overflow-hidden">
              <div className="h-full bg-blue-600 rounded-full" style={{ width: `${roadmapPct}%` }} />
            </div>
            <ul className="mt-4 space-y-2.5 text-xs">
              {roadmap.slice(0, 3).map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-2">
                  <span className="text-slate-700 dark:text-slate-300 line-clamp-1">{m.title}</span>
                  <span className="font-mono text-slate-400 shrink-0 capitalize">{m.status.replace('_', ' ')}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline text-left"
          >
            Manage {roadmap.length} Milestones →
          </button>
        </section>

        {/* Recommended Projects Snapshot */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Build & Showcase</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {projects.length} builds
              </span>
            </div>
            <ul className="mt-4 space-y-3 text-xs">
              {projects.length === 0 ? (
                <li className="text-slate-500 dark:text-slate-400">
                  No projects yet. Generate an AI project matched to your skills.
                </li>
              ) : (
                projects.slice(0, 2).map((p) => (
                  <li key={p.id}>
                    <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{p.title}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {p.techStack.slice(0, 3).join(' · ')}
                    </p>
                  </li>
                ))
              )}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('build')}
            className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline text-left"
          >
            Open Project Studio →
          </button>
        </section>

        {/* Upcoming Opportunities Snapshot */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Opportunities</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {opportunities.length} curated
              </span>
            </div>
            <ul className="mt-4 space-y-3 text-xs">
              {opportunities.slice(0, 2).map((o) => (
                <li key={o.id}>
                  <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{o.title}</p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                    {o.type} · Due {o.deadline}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('opportunities')}
            className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline text-left"
          >
            Explore Hackathons & Events →
          </button>
        </section>

        {/* Job & Internship Matches Snapshot */}
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Job Matches</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {jobs.length} tracked
              </span>
            </div>
            <ul className="mt-4 space-y-3 text-xs">
              {[...jobs]
                .sort((a, b) => b.matchScore - a.matchScore)
                .slice(0, 2)
                .map((j) => (
                  <li key={j.id} className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{j.role}</p>
                      <p className="text-slate-500 dark:text-slate-400">{j.company}</p>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                      {j.matchScore}%
                    </span>
                  </li>
                ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('jobs')}
            className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline text-left"
          >
            Open Tracker & Mock Interview →
          </button>
        </section>
      </div>
    </div>
  );
};
