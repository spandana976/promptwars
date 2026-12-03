import React, { useState } from 'react';
import { Calendar, ExternalLink, Search } from 'lucide-react';
import { workspaceApi } from '../lib/api.ts';
import type { OpportunityItem, WorkspaceData } from '../types/career.ts';

interface OpportunitiesModuleProps {
  workspace: WorkspaceData;
  onWorkspaceUpdate: (next: WorkspaceData) => void;
  onOpenAgent: (prefill: string) => void;
}

const HERO_LAB_IMAGE = '/src/assets/images/hackathon_innovation_lab_1796277631538.jpg';

export const OpportunitiesModule: React.FC<OpportunitiesModuleProps> = ({
  workspace,
  onWorkspaceUpdate,
  onOpenAgent,
}) => {
  const [typeFilter, setTypeFilter] = useState<'All' | OpportunityItem['type']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = workspace.opportunities.filter((opp) => {
    const matchesType = typeFilter === 'All' || opp.type === typeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      opp.title.toLowerCase().includes(q) ||
      opp.organizer.toLowerCase().includes(q) ||
      opp.tags.some((t) => t.toLowerCase().includes(q));
    return matchesType && matchesSearch;
  });

  const handleStatusChange = async (
    oppId: string,
    status: OpportunityItem['status']
  ) => {
    setUpdatingId(oppId);
    try {
      const res = await workspaceApi.updateOpportunityStatus(oppId, status);
      onWorkspaceUpdate(res.workspace);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Banner with Measured Scrim */}
      <section className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-52 bg-slate-900">
        <img
          src={HERO_LAB_IMAGE}
          alt="University engineering innovation studio"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20" />
        <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-end">
          <p className="text-xs font-medium text-blue-300">
            05. Opportunities · Matched to {workspace.profile.targetRole}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1 text-balance">
            Hackathons, Open-Source & Fellowships
          </h1>
          <p className="text-sm text-slate-200 mt-1 max-w-2xl">
            Compete, ship in public, and earn verified engineering credentials aligned with your active roadmap.
          </p>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          {(['All', 'Hackathon', 'Open Source', 'Workshop', 'Scholarship'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                typeFilter === tab
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by title, organizer, or tag"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Opportunities Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No opportunities match your filter. Try switching categories or clearing your search query.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((opp) => (
            <article
              key={opp.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {opp.type} · {opp.mode}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                    {opp.matchScore}% Match
                  </span>
                </div>

                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                  {opp.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Hosted by {opp.organizer}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                  {opp.description}
                </p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-3">
                  {opp.tags.join(' · ')}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  Due {opp.deadline}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAgent(
                        `Help me prepare a winning submission or pitch for "${opp.title}" (${opp.type}) using my current skills and projects.`
                      )
                    }
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Prep With Agent
                  </button>

                  <button
                    type="button"
                    disabled={updatingId === opp.id}
                    onClick={() =>
                      handleStatusChange(opp.id, opp.status === 'applied' ? 'saved' : 'applied')
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      opp.status === 'applied'
                        ? 'bg-emerald-600 text-white'
                        : opp.status === 'saved'
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {opp.status === 'applied'
                      ? 'Registered ✓'
                      : opp.status === 'saved'
                      ? 'Mark Registered'
                      : 'Save & Track'}
                  </button>

                  <a
                    href={opp.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open external link for ${opp.title}`}
                    className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
