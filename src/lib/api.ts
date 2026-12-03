import type {
  JobOpportunity,
  ModuleId,
  ProjectItem,
  QuizQuestion,
  ResumeData,
  RoadmapMilestone,
  SkillItem,
  StudentProfile,
  WorkspaceData,
} from '../types/career.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error('Server returned an unexpected response.');
    }
  }

  if (!res.ok) {
    const errMsg =
      typeof parsed.error === 'string' && parsed.error
        ? parsed.error
        : `Request failed with status ${res.status}`;
    throw new Error(errMsg);
  }

  return parsed as T;
}

export interface AuthResponse {
  token: string;
  workspace: WorkspaceData;
}

export const authApi = {
  demoLogin: () => apiRequest<AuthResponse>('/api/auth/demo', { method: 'POST' }),
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: {
    email: string;
    password: string;
    name: string;
    college: string;
    branch: string;
    year: string;
    targetRole: string;
    careerInterests: string[];
    goals: string;
  }) =>
    apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const workspaceApi = {
  getWorkspace: () => apiRequest<{ workspace: WorkspaceData }>('/api/workspace'),
  updateProfile: (payload: Partial<StudentProfile>) =>
    apiRequest<{ workspace: WorkspaceData }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  toggleDailyTask: (taskId: string, completed?: boolean) =>
    apiRequest<{ workspace: WorkspaceData }>(`/api/daily-tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    }),
  upsertSkill: (payload: {
    name: string;
    category: SkillItem['category'];
    level: number;
    targetLevel: number;
  }) =>
    apiRequest<{ workspace: WorkspaceData }>('/api/skills', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSkill: (skillId: string, payload: { level?: number; targetLevel?: number }) =>
    apiRequest<{ workspace: WorkspaceData }>(`/api/skills/${skillId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  toggleRoadmapMilestone: (milestoneId: string, status?: RoadmapMilestone['status']) =>
    apiRequest<{ workspace: WorkspaceData }>(`/api/roadmap/${milestoneId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  addRoadmapMilestone: (payload: {
    title: string;
    description: string;
    horizon: RoadmapMilestone['horizon'];
    skillTag: string;
    estimatedHours: number;
  }) =>
    apiRequest<{ workspace: WorkspaceData }>('/api/roadmap', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleResource: (resourceId: string, completed?: boolean) =>
    apiRequest<{ workspace: WorkspaceData }>(`/api/resources/${resourceId}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    }),
  createProject: (payload: {
    title: string;
    summary: string;
    difficulty: ProjectItem['difficulty'];
    techStack: string[];
    githubRepo?: string;
    steps?: string[];
  }) =>
    apiRequest<{ workspace: WorkspaceData; project: ProjectItem }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProject: (
    projectId: string,
    payload: {
      stepId?: string;
      githubRepo?: string;
      liveUrl?: string;
      status?: ProjectItem['status'];
      pushToResume?: boolean;
    }
  ) =>
    apiRequest<{ workspace: WorkspaceData }>(`/api/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateOpportunityStatus: (oppId: string, status: 'recommended' | 'saved' | 'applied') =>
    apiRequest<{ workspace: WorkspaceData }>(`/api/opportunities/${oppId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  saveResume: (payload: Partial<ResumeData>) =>
    apiRequest<{ workspace: WorkspaceData }>('/api/resume', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  addJob: (payload: {
    company: string;
    role: string;
    location: string;
    type: JobOpportunity['type'];
    compensation: string;
    requiredSkills: string[];
    stage: JobOpportunity['stage'];
  }) =>
    apiRequest<{ workspace: WorkspaceData }>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateJob: (jobId: string, payload: { stage?: JobOpportunity['stage']; notes?: string }) =>
    apiRequest<{ workspace: WorkspaceData }>(`/api/jobs/${jobId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export const aiApi = {
  runDiscovery: (payload: {
    interests: string[];
    strengths: string;
    workStyle: string;
    goals: string;
  }) =>
    apiRequest<{ workspace: WorkspaceData }>('/api/ai/discover', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generateRoadmap: (payload: {
    targetRole: string;
    focusHorizon?: string;
    weeklyHours?: number;
  }) =>
    apiRequest<{ workspace: WorkspaceData }>('/api/ai/roadmap', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generateQuiz: (skillName: string) =>
    apiRequest<{ skillName: string; questions: QuizQuestion[] }>('/api/ai/skill-quiz', {
      method: 'POST',
      body: JSON.stringify({ skillName }),
    }),
  submitQuizScore: (skillName: string, scorePercent: number) =>
    apiRequest<{ workspace: WorkspaceData }>('/api/ai/skill-quiz/submit', {
      method: 'POST',
      body: JSON.stringify({ skillName, scorePercent }),
    }),
  generateStudyPlan: (skillName: string, hoursPerWeek = 8) =>
    apiRequest<{
      planSummary: string;
      sessions: Array<{ dayRange: string; focus: string; deliverable: string }>;
      workspace: WorkspaceData;
    }>('/api/ai/study-plan', {
      method: 'POST',
      body: JSON.stringify({ skillName, hoursPerWeek }),
    }),
  generateProjectIdea: (focusSkill: string, difficulty: ProjectItem['difficulty']) =>
    apiRequest<{ workspace: WorkspaceData; project: ProjectItem }>('/api/ai/project-idea', {
      method: 'POST',
      body: JSON.stringify({ focusSkill, difficulty }),
    }),
  analyzeIdentity: () =>
    apiRequest<{
      improvedSummary: string;
      improvedLinkedinHeadline: string;
      workspace: WorkspaceData;
    }>('/api/ai/analyze-identity', { method: 'POST' }),
  startInterview: (payload: {
    company: string;
    role: string;
    difficulty: 'Standard' | 'Rigorous';
  }) =>
    apiRequest<{ questions: string[]; company: string; role: string }>('/api/ai/interview-start', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  evaluateInterview: (payload: {
    company: string;
    role: string;
    difficulty: 'Standard' | 'Rigorous';
    qaPairs: Array<{ question: string; answer: string }>;
  }) =>
    apiRequest<{ workspace: WorkspaceData }>('/api/ai/interview-evaluate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  refreshDailyTasks: () =>
    apiRequest<{ workspace: WorkspaceData }>('/api/ai/daily-tasks', { method: 'POST' }),
  askAgent: (message: string) =>
    apiRequest<{
      workspace: WorkspaceData;
      reply: {
        id: string;
        role: 'assistant';
        content: string;
        suggestedAction?: { label: string; moduleTarget: ModuleId };
      };
    }>('/api/ai/agent', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};
