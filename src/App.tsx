import React, { useEffect, useState } from 'react';
import {
  Bot,
  Briefcase,
  Compass,
  FolderGit2,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  Map,
  Menu,
  Moon,
  Sun,
  Trophy,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { authApi, setAuthToken } from './lib/api.ts';
import type { ModuleId, WorkspaceData } from './types/career.ts';
import { AuthModal } from './components/AuthModal.tsx';
import { OverviewDashboard } from './components/OverviewDashboard.tsx';
import { DiscoverModule } from './components/DiscoverModule.tsx';
import { RoadmapModule } from './components/RoadmapModule.tsx';
import { LearnModule } from './components/LearnModule.tsx';
import { BuildModule } from './components/BuildModule.tsx';
import { OpportunitiesModule } from './components/OpportunitiesModule.tsx';
import { IdentityModule } from './components/IdentityModule.tsx';
import { JobsModule } from './components/JobsModule.tsx';
import { AgentPanel } from './components/AgentPanel.tsx';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'discover', label: '01. Discover', icon: Compass },
  { id: 'roadmap', label: '02. Roadmap', icon: Map },
  { id: 'learn', label: '03. Learn & Upskill', icon: GraduationCap },
  { id: 'build', label: '04. Build & Showcase', icon: FolderGit2 },
  { id: 'opportunities', label: '05. Opportunities', icon: Trophy },
  { id: 'identity', label: '06. Identity', icon: UserCheck },
  { id: 'jobs', label: '07. Internships & Jobs', icon: Briefcase },
  { id: 'agent', label: '08. AI Career Agent', icon: Bot },
];

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [agentDrawerOpen, setAgentDrawerOpen] = useState(false);
  const [agentPrefill, setAgentPrefill] = useState<string | undefined>(undefined);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const loadDemoSession = async () => {
    setLoading(true);
    setInitError(null);
    try {
      const res = await authApi.demoLogin();
      setAuthToken(res.token);
      setWorkspace(res.workspace);
    } catch (err) {
      setInitError(err instanceof Error ? err.message : 'Unable to connect to CareerOS.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDemoSession();
  }, []);

  const handleOpenAgent = (prefill?: string) => {
    if (prefill) {
      setAgentPrefill(prefill);
    }
    setAgentDrawerOpen(true);
  };

  const handleNavigate = (module: ModuleId) => {
    setActiveModule(module);
    setMobileMenuOpen(false);
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeModule)?.label ?? 'Overview';

  if (loading && !workspace) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        <p className="text-sm font-medium">Loading CareerOS workspace...</p>
      </div>
    );
  }

  if (initError && !workspace) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Could not initialize CareerOS
          </h1>
          <p className="text-sm text-red-600 dark:text-red-400">{initError}</p>
          <button
            type="button"
            onClick={loadDemoSession}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!workspace) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap"
          >
            CareerOS
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="CareerOS Modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Student Digital Twin Summary + Account Controls */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Readiness Score</span>
            <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
              {workspace.readiness.overall}/100
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${workspace.readiness.overall}%` }}
            />
          </div>

          <div className="pt-2 flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('register');
                setAuthModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Switch / Register
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }}
              aria-label="Sign in to another student account"
              className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="text-lg font-bold tracking-tight">CareerOS</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAuthModalMode('register');
                  setAuthModalOpen(true);
                }}
                className="w-full py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                Sign In / Register Student
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract (Breadcrumb Left — Student Context — Primary Action + Theme Toggle Right) */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
                CareerOS
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
            <span className="truncate">{workspace.profile.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums whitespace-nowrap">
              {workspace.readiness.overall}/100 Readiness
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => handleOpenAgent()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5" />
              AI Agent
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-8 max-w-[1320px] w-full mx-auto">
          {activeModule === 'dashboard' && (
            <OverviewDashboard
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={handleNavigate}
              onOpenAgent={handleOpenAgent}
            />
          )}
          {activeModule === 'discover' && (
            <DiscoverModule
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'roadmap' && (
            <RoadmapModule
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'learn' && (
            <LearnModule
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'build' && (
            <BuildModule
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'opportunities' && (
            <OpportunitiesModule
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onOpenAgent={handleOpenAgent}
            />
          )}
          {activeModule === 'identity' && (
            <IdentityModule workspace={workspace} onWorkspaceUpdate={setWorkspace} />
          )}
          {activeModule === 'jobs' && (
            <JobsModule
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'agent' && (
            <AgentPanel
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={handleNavigate}
              prefillPrompt={agentPrefill}
              onClearPrefill={() => setAgentPrefill(undefined)}
              variant="page"
            />
          )}
        </main>
      </div>

      {/* Quick Slide-Over AI Career Agent Drawer */}
      {agentDrawerOpen && activeModule !== 'agent' && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setAgentDrawerOpen(false)}
          />
          <div className="relative w-full max-w-md h-full border-l border-slate-200 dark:border-slate-800 shadow-2xl z-10">
            <AgentPanel
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onNavigate={handleNavigate}
              prefillPrompt={agentPrefill}
              onClearPrefill={() => setAgentPrefill(undefined)}
              variant="drawer"
              onCloseDrawer={() => setAgentDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Student Auth Modal */}
      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(nextWorkspace) => {
          setWorkspace(nextWorkspace);
          setActiveModule('dashboard');
        }}
      />
    </div>
  );
}
