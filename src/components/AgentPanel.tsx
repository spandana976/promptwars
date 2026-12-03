import React, { useEffect, useState } from 'react';
import { ArrowRight, Loader2, Send, X } from 'lucide-react';
import { aiApi } from '../lib/api.ts';
import type { ModuleId, WorkspaceData } from '../types/career.ts';

interface AgentPanelProps {
  workspace: WorkspaceData;
  onWorkspaceUpdate: (next: WorkspaceData) => void;
  onNavigate: (module: ModuleId) => void;
  prefillPrompt?: string;
  onClearPrefill?: () => void;
  variant?: 'page' | 'drawer';
  onCloseDrawer?: () => void;
}

const QUICK_PROMPTS = [
  'What is holding back my Career Readiness Score right now?',
  'Which skill gap should I close first this week?',
  'Recommend a project + hackathon combo for my target role.',
];

export const AgentPanel: React.FC<AgentPanelProps> = ({
  workspace,
  onWorkspaceUpdate,
  onNavigate,
  prefillPrompt,
  onClearPrefill,
  variant = 'page',
  onCloseDrawer,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onClearPrefill?.();
    }
  }, [prefillPrompt, onClearPrefill]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setError(null);
    setSending(true);
    setInput('');
    try {
      const res = await aiApi.askAgent(trimmed);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Career Agent could not respond.');
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div
      className={`flex flex-col ${
        variant === 'drawer'
          ? 'h-full bg-white dark:bg-slate-900'
          : 'rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 h-[calc(100vh-11rem)] min-h-[540px]'
      }`}
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            08. AI Career Agent
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Connected to your Digital Twin ({workspace.readiness.overall}/100 readiness ·{' '}
            {workspace.profile.targetRole})
          </p>
        </div>
        {variant === 'drawer' && onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close AI Career Agent drawer"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {workspace.agentMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
              }`}
            >
              {msg.content}
            </div>
            {msg.role === 'assistant' && msg.suggestedAction && (
              <button
                type="button"
                onClick={() => {
                  onNavigate(msg.suggestedAction!.moduleTarget);
                  if (variant === 'drawer') onCloseDrawer?.();
                }}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                {msg.suggestedAction.label}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
            Analyzing your Digital Twin and roadmap...
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
      </div>

      {/* Quick Prompts + Input */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              disabled={sending}
              className="px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your roadmap, skill gaps, resume, or interviews..."
            className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message to AI Career Agent"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
