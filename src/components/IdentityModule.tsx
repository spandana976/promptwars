import React, { useState } from 'react';
import { Check, Loader2, Save, Sparkles } from 'lucide-react';
import { aiApi, workspaceApi } from '../lib/api.ts';
import type { ResumeData, WorkspaceData } from '../types/career.ts';

interface IdentityModuleProps {
  workspace: WorkspaceData;
  onWorkspaceUpdate: (next: WorkspaceData) => void;
}

export const IdentityModule: React.FC<IdentityModuleProps> = ({
  workspace,
  onWorkspaceUpdate,
}) => {
  const [form, setForm] = useState<ResumeData>(workspace.resume);
  const [links, setLinks] = useState({
    githubUrl: workspace.profile.githubUrl,
    linkedinUrl: workspace.profile.linkedinUrl,
    portfolioUrl: workspace.profile.portfolioUrl,
  });
  const [previewTab, setPreviewTab] = useState<'resume' | 'portfolio' | 'linkedin'>('resume');
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<{
    improvedSummary: string;
    improvedLinkedinHeadline: string;
  } | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);
    setSaving(true);
    try {
      await workspaceApi.updateProfile(links);
      const res = await workspaceApi.saveResume(form);
      onWorkspaceUpdate(res.workspace);
      setForm(res.workspace.resume);
      setSavedNotice('Resume, LinkedIn copy, and portfolio links saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save professional identity.');
    } finally {
      setSaving(false);
    }
  };

  const handleRunAudit = async () => {
    setError(null);
    setAnalyzing(true);
    try {
      const res = await aiApi.analyzeIdentity();
      onWorkspaceUpdate(res.workspace);
      setForm(res.workspace.resume);
      setAiSuggestion({
        improvedSummary: res.improvedSummary,
        improvedLinkedinHeadline: res.improvedLinkedinHeadline,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze resume and brand.');
    } finally {
      setAnalyzing(false);
    }
  };

  const applyAiUpgrade = async () => {
    if (!aiSuggestion) return;
    const upgraded: ResumeData = {
      ...form,
      summary: aiSuggestion.improvedSummary,
      linkedinHeadline: aiSuggestion.improvedLinkedinHeadline,
    };
    setForm(upgraded);
    const res = await workspaceApi.saveResume(upgraded);
    onWorkspaceUpdate(res.workspace);
    setAiSuggestion(null);
    setSavedNotice('Applied AI resume summary & LinkedIn headline.');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            06. Professional Identity
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Craft your ATS-ready resume, optimize LinkedIn positioning, and preview your live portfolio page.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right">
            <span className="text-xs text-slate-500 dark:text-slate-400 block">Profile Score</span>
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {workspace.resume.aiScore}/100
            </span>
          </div>
          <button
            type="button"
            disabled={analyzing}
            onClick={handleRunAudit}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Run AI Identity Audit
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-700 dark:text-emerald-300">
          {savedNotice}
        </div>
      )}

      {/* AI Audit Feedback & 1-Click Rewrite */}
      {(workspace.resume.aiFeedback.length > 0 || aiSuggestion) && (
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              AI Resume & Brand Critique
            </h2>
            {aiSuggestion && (
              <button
                type="button"
                onClick={applyAiUpgrade}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Apply AI Rewrites
              </button>
            )}
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
            {workspace.resume.aiFeedback.map((fb) => (
              <li key={fb}>{fb}</li>
            ))}
          </ul>
          {aiSuggestion && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Suggested Resume Summary
                </span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {aiSuggestion.improvedSummary}
                </p>
              </div>
              <div>
                <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Suggested LinkedIn Headline
                </span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {aiSuggestion.improvedLinkedinHeadline}
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Editor Column */}
        <form
          onSubmit={handleSaveAll}
          className="xl:col-span-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Identity & Resume Editor
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Resume Headline
            </label>
            <input
              type="text"
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Professional Summary
            </label>
            <textarea
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Education Line
            </label>
            <input
              type="text"
              value={form.education}
              onChange={(e) => setForm({ ...form, education: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Project Highlights (one bullet per line)
            </label>
            <textarea
              rows={3}
              value={form.projectHighlights.join('\n')}
              onChange={(e) =>
                setForm({
                  ...form,
                  projectHighlights: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              LinkedIn Headline
            </label>
            <input
              type="text"
              value={form.linkedinHeadline}
              onChange={(e) => setForm({ ...form, linkedinHeadline: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Portfolio Tagline
            </label>
            <input
              type="text"
              value={form.portfolioTagline}
              onChange={(e) => setForm({ ...form, portfolioTagline: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                GitHub URL
              </label>
              <input
                type="url"
                value={links.githubUrl}
                onChange={(e) => setLinks({ ...links, githubUrl: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={links.linkedinUrl}
                onChange={(e) => setLinks({ ...links, linkedinUrl: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Portfolio URL
              </label>
              <input
                type="url"
                value={links.portfolioUrl}
                onChange={(e) => setLinks({ ...links, portfolioUrl: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
          </div>
        </form>

        {/* Live Preview Column */}
        <section className="xl:col-span-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Live Identity Preview
            </h2>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['resume', 'portfolio', 'linkedin'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPreviewTab(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                    previewTab === tab
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {previewTab === 'resume' && (
            <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 space-y-5 text-sm">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {workspace.profile.name}
                </h3>
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mt-0.5">
                  {form.headline}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {[workspace.profile.email, links.githubUrl, links.linkedinUrl, links.portfolioUrl]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Summary
                </h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{form.summary}</p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Education
                </h4>
                <p className="text-xs text-slate-800 dark:text-slate-200">{form.education}</p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Technical Skills
                </h4>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {workspace.skills.map((s) => s.name).join(' · ')}
                </p>
              </div>

              {form.experience.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Experience
                  </h4>
                  {form.experience.map((exp) => (
                    <div key={exp.id} className="mb-3 last:mb-0">
                      <div className="flex justify-between text-xs font-medium text-slate-900 dark:text-slate-100">
                        <span>
                          {exp.role} — {exp.organization}
                        </span>
                        <span className="text-slate-500">{exp.period}</span>
                      </div>
                      <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                        {exp.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Projects
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {form.projectHighlights.length === 0 ? (
                    <li>Push projects from Build & Showcase to populate this section.</li>
                  ) : (
                    form.projectHighlights.map((p) => <li key={p}>{p}</li>)
                  )}
                </ul>
              </div>
            </div>
          )}

          {previewTab === 'portfolio' && (
            <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 space-y-6">
              <div>
                <p className="text-xs font-mono text-blue-400">{workspace.profile.name}</p>
                <h3 className="text-2xl font-bold mt-1 text-balance">{form.portfolioTagline}</h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{form.portfolioBio}</p>
              </div>
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <span className="text-xs font-semibold text-slate-400 block">Selected Works</span>
                {workspace.projects.length === 0 ? (
                  <p className="text-xs text-slate-400">No projects published yet.</p>
                ) : (
                  workspace.projects.map((p) => (
                    <div key={p.id} className="pb-3 border-b border-slate-800 last:border-b-0">
                      <p className="text-sm font-semibold">{p.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{p.summary}</p>
                      <p className="text-xs font-mono text-blue-400 mt-1">
                        {p.techStack.join(' · ')}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {previewTab === 'linkedin' && (
            <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {workspace.profile.name}
                </h3>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-0.5">
                  {form.linkedinHeadline}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {workspace.profile.college} · {workspace.profile.branch}
                </p>
              </div>
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-500 mb-1">About</h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {form.linkedinAbout}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
