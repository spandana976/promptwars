import React, { useState } from 'react';
import { CheckCircle2, Circle, ExternalLink, FolderGit2, Loader2, Plus, Sparkles } from 'lucide-react';
import { aiApi, workspaceApi } from '../lib/api.ts';
import type { ModuleId, ProjectItem, WorkspaceData } from '../types/career.ts';

interface BuildModuleProps {
  workspace: WorkspaceData;
  onWorkspaceUpdate: (next: WorkspaceData) => void;
  onNavigate: (module: ModuleId) => void;
}

export const BuildModule: React.FC<BuildModuleProps> = ({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
}) => {
  const [focusSkill, setFocusSkill] = useState(
    workspace.digitalTwin.criticalGaps[0]?.skill || workspace.skills[0]?.name || 'Python'
  );
  const [difficulty, setDifficulty] = useState<ProjectItem['difficulty']>('Intermediate');
  const [generating, setGenerating] = useState(false);

  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualSummary, setManualSummary] = useState('');
  const [manualStack, setManualStack] = useState('TypeScript, Python, React');
  const [manualRepo, setManualRepo] = useState('');

  const [repoDrafts, setRepoDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const handleGenerateProject = async () => {
    setError(null);
    setGenerating(true);
    try {
      const res = await aiApi.generateProjectIdea(focusSkill, difficulty);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate project idea.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await workspaceApi.createProject({
        title: manualTitle,
        summary: manualSummary,
        difficulty,
        techStack: manualStack
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        githubRepo: manualRepo,
      });
      onWorkspaceUpdate(res.workspace);
      setManualTitle('');
      setManualSummary('');
      setManualRepo('');
      setShowManualForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save project.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            04. Build & Showcase
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Generate AI-scoped portfolio projects, track build milestones, link GitHub repositories, and push completed work directly into your Resume.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('identity')}
          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
        >
          Preview Portfolio & Resume →
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* AI Project Generator Toolbar */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Focus Skill / Gap to Target
              </label>
              <select
                value={focusSkill}
                onChange={(e) => setFocusSkill(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {workspace.skills.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} ({s.level}%)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Project Complexity
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as ProjectItem['difficulty'])}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateProject}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate AI Project Idea
            </button>
            <button
              type="button"
              onClick={() => setShowManualForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Custom Build
            </button>
          </div>
        </div>

        {showManualForm && (
          <form
            onSubmit={handleCreateManual}
            className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <input
              type="text"
              required
              placeholder="Project title"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
            <input
              type="url"
              placeholder="GitHub repository URL (optional)"
              value={manualRepo}
              onChange={(e) => setManualRepo(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              placeholder="Tech stack (comma separated)"
              value={manualStack}
              onChange={(e) => setManualStack(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="One-sentence engineering summary"
                value={manualSummary}
                onChange={(e) => setManualSummary(e.target.value)}
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 whitespace-nowrap"
              >
                Save
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Project Portfolio Grid */}
      {workspace.projects.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Your portfolio showcase is empty
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Generate an AI project matched to your target role or add an existing GitHub repository above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {workspace.projects.map((project) => {
            const doneSteps = project.steps.filter((s) => s.done).length;
            const repoInput = repoDrafts[project.id] ?? project.githubRepo;

            return (
              <article
                key={project.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-44 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
                    {project.imageUrl ? (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 flex flex-col items-center justify-center p-6 text-center">
                        <FolderGit2 className="w-8 h-8 text-blue-400 mb-2" />
                        <span className="text-xs font-mono text-slate-300">
                          {project.techStack.slice(0, 3).join(' / ')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {project.difficulty} · <span className="capitalize">{project.status}</span>
                      </span>
                      <span className="font-mono tabular-nums">
                        {doneSteps}/{project.steps.length} steps
                      </span>
                    </div>

                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                      {project.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {project.summary}
                    </p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-3">
                      {project.techStack.join(' · ')}
                    </p>

                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                        Development Milestones
                      </span>
                      {project.steps.map((step) => (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() =>
                            workspaceApi
                              .updateProject(project.id, { stepId: step.id })
                              .then((res) => onWorkspaceUpdate(res.workspace))
                          }
                          className="w-full text-left flex items-start gap-2.5 text-xs py-1 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          {step.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <span className={step.done ? 'line-through text-slate-400' : ''}>
                            {step.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      placeholder="https://github.com/username/repo"
                      value={repoInput}
                      onChange={(e) =>
                        setRepoDrafts((prev) => ({ ...prev, [project.id]: e.target.value }))
                      }
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        workspaceApi
                          .updateProject(project.id, { githubRepo: repoInput })
                          .then((res) => onWorkspaceUpdate(res.workspace))
                      }
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Save Repo
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    {project.githubRepo ? (
                      <a
                        href={project.githubRepo}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-blue-600"
                      >
                        GitHub Repo <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-slate-400">No GitHub repo linked yet</span>
                    )}

                    <button
                      type="button"
                      disabled={project.addedToResume}
                      onClick={() =>
                        workspaceApi
                          .updateProject(project.id, { pushToResume: true })
                          .then((res) => onWorkspaceUpdate(res.workspace))
                      }
                      className={`font-medium whitespace-nowrap ${
                        project.addedToResume
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-blue-600 dark:text-blue-400 hover:underline'
                      }`}
                    >
                      {project.addedToResume ? 'Synced to Resume ✓' : 'Add to Resume →'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
