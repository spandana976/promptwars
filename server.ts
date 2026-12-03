import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import {
  requireAuth,
  signJwt,
  verifyPassword,
  type AuthenticatedRequest,
} from './src/server/auth.ts';
import {
  createStarterRecord,
  DEMO_EMAIL,
  findUserByEmail,
  findUserById,
  insertUser,
  toWorkspaceData,
  updateUserRecord,
  type StoredUserRecord,
} from './src/server/store.ts';
import { generatePlainText, generateStructuredJson, Type } from './src/server/gemini.ts';
import type {
  AgentMessage,
  CareerPathRecommendation,
  DailyTask,
  InterviewQuestionEval,
  JobOpportunity,
  LearningResource,
  ModuleId,
  ProjectItem,
  QuizQuestion,
  RoadmapMilestone,
} from './src/types/career.ts';

const PORT = Number(process.env.PORT) || 3000;

function formatAiError(error: unknown): { status: number; message: string } {
  const message = error instanceof Error ? error.message : 'AI service error.';
  if (message.includes('GEMINI_API_KEY')) {
    return { status: 503, message };
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, message: 'AI quota reached. Please wait a moment and try again.' };
  }
  if (message.includes('403') || message.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API key is invalid or unauthorized. Please check Settings > Secrets.',
    };
  }
  return { status: 500, message };
}

function summarizeStudentContext(record: StoredUserRecord): string {
  const workspace = toWorkspaceData(record);
  return JSON.stringify({
    profile: {
      name: workspace.profile.name,
      college: workspace.profile.college,
      branch: workspace.profile.branch,
      year: workspace.profile.year,
      targetRole: workspace.profile.targetRole,
      interests: workspace.profile.careerInterests,
      goals: workspace.profile.goals,
    },
    readiness: workspace.readiness,
    digitalTwin: workspace.digitalTwin,
    skills: workspace.skills.map((s) => ({ name: s.name, category: s.category, level: s.level, target: s.targetLevel })),
    activeRoadmap: workspace.roadmap.map((r) => ({ title: r.title, horizon: r.horizon, status: r.status, skillTag: r.skillTag })),
    projects: workspace.projects.map((p) => ({ title: p.title, status: p.status, techStack: p.techStack })),
    resumeScore: workspace.resume.aiScore,
    jobsPipeline: workspace.jobs.map((j) => ({ company: j.company, role: j.role, stage: j.stage, matchScore: j.matchScore })),
    recentInterviews: workspace.interviews.slice(-2).map((i) => ({ role: i.role, company: i.company, score: i.overallScore })),
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // =========================================================================
  // AUTH ROUTES
  // =========================================================================
  app.post('/api/auth/demo', (_req, res) => {
    const demoUser = findUserByEmail(DEMO_EMAIL);
    if (!demoUser) {
      res.status(500).json({ error: 'Demo student profile could not be initialized.' });
      return;
    }
    const token = signJwt(demoUser.id, demoUser.email);
    res.json({
      token,
      workspace: toWorkspaceData(demoUser),
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const college = typeof body.college === 'string' ? body.college.trim() : '';
    const branch = typeof body.branch === 'string' ? body.branch.trim() : '';
    const year = typeof body.year === 'string' ? body.year.trim() : '';
    const targetRole = typeof body.targetRole === 'string' ? body.targetRole.trim() : '';
    const goals = typeof body.goals === 'string' ? body.goals.trim() : '';
    const careerInterests = Array.isArray(body.careerInterests)
      ? body.careerInterests.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : [];

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid student email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (!name || !college || !branch || !year) {
      res.status(400).json({ error: 'Name, college, branch, and academic year are required.' });
      return;
    }
    if (findUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const created = createStarterRecord({
      email,
      password,
      name,
      college,
      branch,
      year,
      targetRole: targetRole || 'Software & AI Engineer',
      careerInterests,
      goals,
    });
    insertUser(created);

    const token = signJwt(created.id, created.email);
    res.status(201).json({
      token,
      workspace: toWorkspaceData(created),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signJwt(user.id, user.email);
    res.json({
      token,
      workspace: toWorkspaceData(user),
    });
  });

  // =========================================================================
  // WORKSPACE & PROFILE ROUTES
  // =========================================================================
  app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.userId ? findUserById(req.userId) : undefined;
    if (!user) {
      res.status(404).json({ error: 'Student workspace not found.' });
      return;
    }
    res.json({ workspace: toWorkspaceData(user) });
  });

  app.patch('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as Record<string, unknown>;
    const updated = updateUserRecord(req.userId!, (record) => {
      const nextProfile = { ...record.profile };
      if (typeof body.name === 'string' && body.name.trim()) nextProfile.name = body.name.trim();
      if (typeof body.college === 'string' && body.college.trim()) nextProfile.college = body.college.trim();
      if (typeof body.branch === 'string' && body.branch.trim()) nextProfile.branch = body.branch.trim();
      if (typeof body.year === 'string' && body.year.trim()) nextProfile.year = body.year.trim();
      if (typeof body.targetRole === 'string' && body.targetRole.trim()) {
        nextProfile.targetRole = body.targetRole.trim();
      }
      if (typeof body.goals === 'string') nextProfile.goals = body.goals.trim();
      if (typeof body.githubUrl === 'string') nextProfile.githubUrl = body.githubUrl.trim();
      if (typeof body.linkedinUrl === 'string') nextProfile.linkedinUrl = body.linkedinUrl.trim();
      if (typeof body.portfolioUrl === 'string') nextProfile.portfolioUrl = body.portfolioUrl.trim();
      if (Array.isArray(body.careerInterests)) {
        nextProfile.careerInterests = body.careerInterests.filter(
          (v): v is string => typeof v === 'string' && v.trim().length > 0
        );
      }
      return { ...record, profile: nextProfile };
    });

    res.json({ workspace: toWorkspaceData(updated) });
  });

  // =========================================================================
  // CONNECTED MODULE CRUD ROUTES
  // =========================================================================
  app.patch('/api/daily-tasks/:taskId', requireAuth, (req: AuthenticatedRequest, res) => {
    const { taskId } = req.params;
    const { completed } = req.body as { completed?: boolean };
    const updated = updateUserRecord(req.userId!, (record) => ({
      ...record,
      dailyTasks: record.dailyTasks.map((t) =>
        t.id === taskId ? { ...t, completed: typeof completed === 'boolean' ? completed : !t.completed } : t
      ),
    }));
    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.post('/api/skills', requireAuth, (req: AuthenticatedRequest, res) => {
    const { name, category, level, targetLevel } = req.body as {
      name?: string;
      category?: StoredUserRecord['skills'][number]['category'];
      level?: number;
      targetLevel?: number;
    };
    if (!name || !name.trim()) {
      res.status(400).json({ error: 'Skill name is required.' });
      return;
    }
    const updated = updateUserRecord(req.userId!, (record) => {
      const existing = record.skills.find((s) => s.name.toLowerCase() === name.trim().toLowerCase());
      if (existing) {
        return {
          ...record,
          skills: record.skills.map((s) =>
            s.id === existing.id
              ? {
                  ...s,
                  level: Math.max(0, Math.min(100, Number(level ?? s.level))),
                  targetLevel: Math.max(10, Math.min(100, Number(targetLevel ?? s.targetLevel))),
                  lastPracticed: 'Today',
                }
              : s
          ),
        };
      }
      return {
        ...record,
        skills: [
          ...record.skills,
          {
            id: `sk-${crypto.randomUUID().slice(0, 6)}`,
            name: name.trim(),
            category: category || 'Full-Stack',
            level: Math.max(0, Math.min(100, Number(level ?? 45))),
            targetLevel: Math.max(10, Math.min(100, Number(targetLevel ?? 85))),
            lastPracticed: 'Today',
          },
        ],
      };
    });
    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.patch('/api/skills/:skillId', requireAuth, (req: AuthenticatedRequest, res) => {
    const { skillId } = req.params;
    const { level, targetLevel } = req.body as { level?: number; targetLevel?: number };
    const updated = updateUserRecord(req.userId!, (record) => ({
      ...record,
      skills: record.skills.map((s) =>
        s.id === skillId
          ? {
              ...s,
              level: typeof level === 'number' ? Math.max(0, Math.min(100, level)) : s.level,
              targetLevel: typeof targetLevel === 'number' ? Math.max(10, Math.min(100, targetLevel)) : s.targetLevel,
              lastPracticed: 'Today',
            }
          : s
      ),
    }));
    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.patch('/api/roadmap/:milestoneId', requireAuth, (req: AuthenticatedRequest, res) => {
    const { milestoneId } = req.params;
    const { status } = req.body as { status?: RoadmapMilestone['status'] };
    const updated = updateUserRecord(req.userId!, (record) => {
      let boostedSkillTag: string | null = null;
      const roadmap = record.roadmap.map((m) => {
        if (m.id !== milestoneId) return m;
        const nextStatus = status || (m.status === 'completed' ? 'in_progress' : 'completed');
        if (nextStatus === 'completed' && m.status !== 'completed') {
          boostedSkillTag = m.skillTag;
        }
        return { ...m, status: nextStatus };
      });
      const skills = boostedSkillTag
        ? record.skills.map((s) =>
            s.name.toLowerCase() === boostedSkillTag!.toLowerCase()
              ? { ...s, level: Math.min(100, s.level + 4), lastPracticed: 'Today' }
              : s
          )
        : record.skills;
      return { ...record, roadmap, skills };
    });
    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.post('/api/roadmap', requireAuth, (req: AuthenticatedRequest, res) => {
    const { title, description, horizon, skillTag, estimatedHours } = req.body as {
      title?: string;
      description?: string;
      horizon?: RoadmapMilestone['horizon'];
      skillTag?: string;
      estimatedHours?: number;
    };
    if (!title?.trim()) {
      res.status(400).json({ error: 'Milestone title is required.' });
      return;
    }
    const updated = updateUserRecord(req.userId!, (record) => ({
      ...record,
      roadmap: [
        ...record.roadmap,
        {
          id: `rm-${crypto.randomUUID().slice(0, 6)}`,
          phase: 'Custom Goal',
          horizon: horizon || 'weekly',
          title: title.trim(),
          description: description?.trim() || 'Added directly to your active learning plan.',
          skillTag: skillTag?.trim() || record.skills[0]?.name || 'Core CS',
          status: 'pending',
          estimatedHours: Math.max(1, Number(estimatedHours ?? 4)),
          orderIndex: record.roadmap.length + 1,
        },
      ],
    }));
    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.patch('/api/resources/:resourceId', requireAuth, (req: AuthenticatedRequest, res) => {
    const { resourceId } = req.params;
    const { completed } = req.body as { completed?: boolean };
    const updated = updateUserRecord(req.userId!, (record) => {
      let targetSkill: string | null = null;
      const learningResources = record.learningResources.map((r) => {
        if (r.id !== resourceId) return r;
        const nextCompleted = typeof completed === 'boolean' ? completed : !r.completed;
        if (nextCompleted && !r.completed) targetSkill = r.skillTag;
        return { ...r, completed: nextCompleted };
      });
      const skills = targetSkill
        ? record.skills.map((s) =>
            s.name.toLowerCase() === targetSkill!.toLowerCase()
              ? { ...s, level: Math.min(100, s.level + 3), lastPracticed: 'Today' }
              : s
          )
        : record.skills;
      return { ...record, learningResources, skills };
    });
    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.post('/api/projects', requireAuth, (req: AuthenticatedRequest, res) => {
    const { title, summary, difficulty, techStack, githubRepo, steps } = req.body as {
      title?: string;
      summary?: string;
      difficulty?: ProjectItem['difficulty'];
      techStack?: string[];
      githubRepo?: string;
      steps?: string[];
    };
    if (!title?.trim() || !summary?.trim()) {
      res.status(400).json({ error: 'Project title and summary are required.' });
      return;
    }
    const newProject: ProjectItem = {
      id: `proj-${crypto.randomUUID().slice(0, 6)}`,
      title: title.trim(),
      summary: summary.trim(),
      difficulty: difficulty || 'Intermediate',
      techStack: Array.isArray(techStack) && techStack.length > 0 ? techStack : ['TypeScript', 'Python'],
      steps:
        Array.isArray(steps) && steps.length > 0
          ? steps.map((s, idx) => ({ id: `ps-${idx}-${Date.now()}`, title: s, done: false }))
          : [
              { id: `ps-1-${Date.now()}`, title: 'Define architecture & data schema', done: false },
              { id: `ps-2-${Date.now()}`, title: 'Build core MVP & test suite', done: false },
              { id: `ps-3-${Date.now()}`, title: 'Document README & push to GitHub', done: false },
            ],
      githubRepo: githubRepo?.trim() || '',
      liveUrl: '',
      status: 'building',
      addedToResume: false,
    };

    const updated = updateUserRecord(req.userId!, (record) => ({
      ...record,
      projects: [newProject, ...record.projects],
    }));
    res.status(201).json({ workspace: toWorkspaceData(updated), project: newProject });
  });

  app.patch('/api/projects/:projectId', requireAuth, (req: AuthenticatedRequest, res) => {
    const { projectId } = req.params;
    const body = req.body as {
      stepId?: string;
      githubRepo?: string;
      liveUrl?: string;
      status?: ProjectItem['status'];
      pushToResume?: boolean;
    };

    const updated = updateUserRecord(req.userId!, (record) => {
      let resumeAddition: string | null = null;
      const projects = record.projects.map((p) => {
        if (p.id !== projectId) return p;
        let nextSteps = p.steps;
        if (body.stepId) {
          nextSteps = p.steps.map((st) => (st.id === body.stepId ? { ...st, done: !st.done } : st));
        }
        const allDone = nextSteps.length > 0 && nextSteps.every((st) => st.done);
        const nextStatus = body.status || (allDone ? 'completed' : p.status);
        let nextAdded = p.addedToResume;
        if (body.pushToResume && !p.addedToResume) {
          nextAdded = true;
          resumeAddition = `${p.title}: ${p.summary} (${p.techStack.join(', ')})`;
        }
        return {
          ...p,
          steps: nextSteps,
          githubRepo: typeof body.githubRepo === 'string' ? body.githubRepo.trim() : p.githubRepo,
          liveUrl: typeof body.liveUrl === 'string' ? body.liveUrl.trim() : p.liveUrl,
          status: nextStatus,
          addedToResume: nextAdded,
        };
      });

      const resume = resumeAddition
        ? {
            ...record.resume,
            projectHighlights: [...record.resume.projectHighlights, resumeAddition],
          }
        : record.resume;

      return { ...record, projects, resume };
    });

    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.patch('/api/opportunities/:oppId', requireAuth, (req: AuthenticatedRequest, res) => {
    const { oppId } = req.params;
    const { status } = req.body as { status?: StoredUserRecord['opportunities'][number]['status'] };
    const updated = updateUserRecord(req.userId!, (record) => ({
      ...record,
      opportunities: record.opportunities.map((o) =>
        o.id === oppId ? { ...o, status: status || 'saved' } : o
      ),
    }));
    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.put('/api/resume', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as Partial<StoredUserRecord['resume']>;
    const updated = updateUserRecord(req.userId!, (record) => ({
      ...record,
      resume: {
        ...record.resume,
        headline: typeof body.headline === 'string' ? body.headline : record.resume.headline,
        summary: typeof body.summary === 'string' ? body.summary : record.resume.summary,
        education: typeof body.education === 'string' ? body.education : record.resume.education,
        experience: Array.isArray(body.experience) ? body.experience : record.resume.experience,
        projectHighlights: Array.isArray(body.projectHighlights)
          ? body.projectHighlights
          : record.resume.projectHighlights,
        certifications: Array.isArray(body.certifications)
          ? body.certifications
          : record.resume.certifications,
        linkedinHeadline:
          typeof body.linkedinHeadline === 'string' ? body.linkedinHeadline : record.resume.linkedinHeadline,
        linkedinAbout: typeof body.linkedinAbout === 'string' ? body.linkedinAbout : record.resume.linkedinAbout,
        portfolioTagline:
          typeof body.portfolioTagline === 'string' ? body.portfolioTagline : record.resume.portfolioTagline,
        portfolioBio: typeof body.portfolioBio === 'string' ? body.portfolioBio : record.resume.portfolioBio,
      },
    }));
    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.post('/api/jobs', requireAuth, (req: AuthenticatedRequest, res) => {
    const { company, role, location, type, compensation, requiredSkills, stage } = req.body as {
      company?: string;
      role?: string;
      location?: string;
      type?: JobOpportunity['type'];
      compensation?: string;
      requiredSkills?: string[];
      stage?: JobOpportunity['stage'];
    };
    if (!company?.trim() || !role?.trim()) {
      res.status(400).json({ error: 'Company and role are required.' });
      return;
    }
    const updated = updateUserRecord(req.userId!, (record) => ({
      ...record,
      jobs: [
        {
          id: `job-${crypto.randomUUID().slice(0, 6)}`,
          company: company.trim(),
          role: role.trim(),
          location: location?.trim() || 'Remote',
          type: type || 'Internship',
          compensation: compensation?.trim() || 'Competitive',
          requiredSkills:
            Array.isArray(requiredSkills) && requiredSkills.length > 0
              ? requiredSkills
              : ['Python', 'Data Structures & Algorithms'],
          matchScore: 70,
          stage: stage || 'saved',
          notes: '',
          appliedAt: stage === 'applied' ? new Date().toISOString().slice(0, 10) : null,
        },
        ...record.jobs,
      ],
    }));
    res.status(201).json({ workspace: toWorkspaceData(updated) });
  });

  app.patch('/api/jobs/:jobId', requireAuth, (req: AuthenticatedRequest, res) => {
    const { jobId } = req.params;
    const { stage, notes } = req.body as { stage?: JobOpportunity['stage']; notes?: string };
    const updated = updateUserRecord(req.userId!, (record) => ({
      ...record,
      jobs: record.jobs.map((j) => {
        if (j.id !== jobId) return j;
        const nextStage = stage || j.stage;
        return {
          ...j,
          stage: nextStage,
          notes: typeof notes === 'string' ? notes : j.notes,
          appliedAt:
            nextStage === 'applied' && !j.appliedAt
              ? new Date().toISOString().slice(0, 10)
              : j.appliedAt,
        };
      }),
    }));
    res.json({ workspace: toWorkspaceData(updated) });
  });

  // =========================================================================
  // REAL GEMINI AI ROUTES (ALL 8 MODULES CONNECTED)
  // =========================================================================

  // 1. Discover — AI Career Recommendation Engine
  app.post('/api/ai/discover', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const { interests, strengths, workStyle, goals } = req.body as {
      interests?: string[];
      strengths?: string;
      workStyle?: string;
      goals?: string;
    };

    try {
      const prompt = `
Analyze this student's Career Digital Twin and new discovery assessment inputs.
Student Profile & Current State: ${summarizeStudentContext(user)}
Assessment Inputs:
- Selected Interests: ${(interests ?? user.profile.careerInterests).join(', ')}
- Self-reported Strengths: ${strengths || 'Analytical problem solving and fast execution'}
- Preferred Work Style: ${workStyle || 'Building practical systems and collaborating in small teams'}
- Career Goals: ${goals || user.profile.goals}

Recommend 3 distinct, realistic technology career paths ranked by fit, identify strengths and concrete skill gaps based on their actual skills list, and provide 4 trending tech careers.
`;

      const aiResult = await generateStructuredJson<{
        strengthsSummary: string;
        growthAreas: string[];
        recommendedPaths: CareerPathRecommendation[];
        trendingCareers: Array<{ title: string; growthRate: string; focusArea: string }>;
      }>(
        prompt,
        'You are CareerOS Discovery Engine. Provide grounded, practical career engineering guidance tailored to university CS/engineering students.',
        {
          type: Type.OBJECT,
          properties: {
            strengthsSummary: { type: Type.STRING },
            growthAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedPaths: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  matchScore: { type: Type.INTEGER },
                  salaryBand: { type: Type.STRING },
                  demandTrend: { type: Type.STRING },
                  whyItFits: { type: Type.STRING },
                  strengthsMatched: { type: Type.ARRAY, items: { type: Type.STRING } },
                  skillGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  firstStep: { type: Type.STRING },
                },
                required: [
                  'title',
                  'matchScore',
                  'salaryBand',
                  'demandTrend',
                  'whyItFits',
                  'strengthsMatched',
                  'skillGaps',
                  'firstStep',
                ],
              },
            },
            trendingCareers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  growthRate: { type: Type.STRING },
                  focusArea: { type: Type.STRING },
                },
                required: ['title', 'growthRate', 'focusArea'],
              },
            },
          },
          required: ['strengthsSummary', 'growthAreas', 'recommendedPaths', 'trendingCareers'],
        }
      );

      const updated = updateUserRecord(req.userId!, (record) => ({
        ...record,
        profile: {
          ...record.profile,
          careerInterests: interests && interests.length > 0 ? interests : record.profile.careerInterests,
          goals: goals?.trim() ? goals.trim() : record.profile.goals,
        },
        discovery: {
          ...aiResult,
          updatedAt: new Date().toISOString(),
        },
      }));

      res.json({ workspace: toWorkspaceData(updated) });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Roadmap — AI Personalized Learning Planner (also connected when adopting a career path!)
  app.post('/api/ai/roadmap', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const { targetRole, focusHorizon, weeklyHours } = req.body as {
      targetRole?: string;
      focusHorizon?: string;
      weeklyHours?: number;
    };
    const nextTargetRole = targetRole?.trim() || user.profile.targetRole;

    try {
      const prompt = `
Generate a 6-milestone personalized learning roadmap for this student targeting "${nextTargetRole}".
Student context: ${summarizeStudentContext(user)}
Available study time: ${weeklyHours ?? 12} hours/week. Focus preference: ${focusHorizon ?? 'balanced daily, weekly, monthly'}.
Include a mix of 'daily', 'weekly', and 'monthly' horizon milestones progressing from beginner/core gap closure to advanced production & interview readiness.
`;
      const aiResult = await generateStructuredJson<{
        milestones: Array<{
          phase: string;
          horizon: 'daily' | 'weekly' | 'monthly';
          title: string;
          description: string;
          skillTag: string;
          estimatedHours: number;
        }>;
      }>(
        prompt,
        'You are CareerOS Roadmap Architect. Return actionable, concrete engineering milestones.',
        {
          type: Type.OBJECT,
          properties: {
            milestones: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  phase: { type: Type.STRING },
                  horizon: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  skillTag: { type: Type.STRING },
                  estimatedHours: { type: Type.INTEGER },
                },
                required: ['phase', 'horizon', 'title', 'description', 'skillTag', 'estimatedHours'],
              },
            },
          },
          required: ['milestones'],
        }
      );

      const mappedMilestones: RoadmapMilestone[] = aiResult.milestones.map((m, idx) => ({
        id: `rm-${crypto.randomUUID().slice(0, 6)}`,
        phase: m.phase,
        horizon: m.horizon === 'daily' || m.horizon === 'weekly' || m.horizon === 'monthly' ? m.horizon : 'weekly',
        title: m.title,
        description: m.description,
        skillTag: m.skillTag,
        status: idx === 0 ? 'in_progress' : 'pending',
        estimatedHours: Math.max(1, m.estimatedHours),
        orderIndex: idx + 1,
      }));

      const updated = updateUserRecord(req.userId!, (record) => ({
        ...record,
        profile: { ...record.profile, targetRole: nextTargetRole },
        roadmap: mappedMilestones,
      }));

      res.json({ workspace: toWorkspaceData(updated) });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Learn & Upskill — AI Skill Quiz + Study Plan
  app.post('/api/ai/skill-quiz', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const { skillName } = req.body as { skillName?: string };
    const targetSkill = skillName?.trim() || user.skills[0]?.name || 'Python';

    try {
      const prompt = `
Create a 4-question practical technical assessment quiz for "${targetSkill}" calibrated for a ${user.profile.year} student targeting "${user.profile.targetRole}".
Each question must have 4 concise answer options, the zero-based correctIndex, and a crisp 1-sentence explanation.
`;
      const result = await generateStructuredJson<{ questions: QuizQuestion[] }>(
        prompt,
        'You are CareerOS Technical Assessor. Create realistic, non-trivial engineering multiple-choice questions.',
        {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
                required: ['id', 'prompt', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['questions'],
        }
      );

      res.json({ skillName: targetSkill, questions: result.questions });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/skill-quiz/submit', requireAuth, (req: AuthenticatedRequest, res) => {
    const { skillName, scorePercent } = req.body as { skillName?: string; scorePercent?: number };
    if (!skillName || typeof scorePercent !== 'number') {
      res.status(400).json({ error: 'Skill name and quiz score are required.' });
      return;
    }

    const updated = updateUserRecord(req.userId!, (record) => {
      const boost = scorePercent >= 75 ? 6 : scorePercent >= 50 ? 3 : 1;
      const skills = record.skills.map((s) =>
        s.name.toLowerCase() === skillName.toLowerCase()
          ? { ...s, level: Math.min(100, Math.max(s.level + boost, Math.round(scorePercent * 0.85))), lastPracticed: 'Today' }
          : s
      );
      return { ...record, skills };
    });

    res.json({ workspace: toWorkspaceData(updated) });
  });

  app.post('/api/ai/study-plan', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const { skillName, hoursPerWeek } = req.body as { skillName?: string; hoursPerWeek?: number };
    const focusSkill = skillName?.trim() || toWorkspaceData(user).digitalTwin.criticalGaps[0]?.skill || 'Python';

    try {
      const prompt = `
Generate a focused 2-week study plan and 2 recommended learning resources for skill "${focusSkill}".
Student context: ${summarizeStudentContext(user)}
Weekly commitment: ${hoursPerWeek ?? 8} hours.
`;
      const result = await generateStructuredJson<{
        planSummary: string;
        sessions: Array<{ dayRange: string; focus: string; deliverable: string }>;
        resources: Array<{
          title: string;
          provider: string;
          format: 'Course' | 'Interactive Lab' | 'Documentation' | 'Practice Set';
          duration: string;
          level: 'Beginner' | 'Intermediate' | 'Advanced';
        }>;
      }>(
        prompt,
        'You are CareerOS Learning Planner.',
        {
          type: Type.OBJECT,
          properties: {
            planSummary: { type: Type.STRING },
            sessions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dayRange: { type: Type.STRING },
                  focus: { type: Type.STRING },
                  deliverable: { type: Type.STRING },
                },
                required: ['dayRange', 'focus', 'deliverable'],
              },
            },
            resources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  provider: { type: Type.STRING },
                  format: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  level: { type: Type.STRING },
                },
                required: ['title', 'provider', 'format', 'duration', 'level'],
              },
            },
          },
          required: ['planSummary', 'sessions', 'resources'],
        }
      );

      const updated = updateUserRecord(req.userId!, (record) => {
        const added: LearningResource[] = result.resources.map((r) => ({
          id: `lr-${crypto.randomUUID().slice(0, 6)}`,
          title: r.title,
          provider: r.provider,
          skillTag: focusSkill,
          format:
            r.format === 'Course' || r.format === 'Interactive Lab' || r.format === 'Documentation' || r.format === 'Practice Set'
              ? r.format
              : 'Course',
          duration: r.duration,
          level: r.level === 'Beginner' || r.level === 'Intermediate' || r.level === 'Advanced' ? r.level : 'Intermediate',
          completed: false,
        }));
        return {
          ...record,
          learningResources: [...added, ...record.learningResources].slice(0, 10),
        };
      });

      res.json({
        planSummary: result.planSummary,
        sessions: result.sessions,
        workspace: toWorkspaceData(updated),
      });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Build & Showcase — AI Project Generator
  app.post('/api/ai/project-idea', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const { focusSkill, difficulty } = req.body as { focusSkill?: string; difficulty?: ProjectItem['difficulty'] };

    try {
      const prompt = `
Generate 1 original, portfolio-worthy software engineering project tailored to this student's Digital Twin.
Student context: ${summarizeStudentContext(user)}
Focus Skill: ${focusSkill || 'Target role core gap'}
Requested Difficulty: ${difficulty || 'Intermediate'}
Return a concrete project title, crisp summary explaining measurable engineering value, tech stack (3-5 technologies), and 4 step-by-step build milestones.
`;
      const result = await generateStructuredJson<{
        title: string;
        summary: string;
        difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
        techStack: string[];
        steps: string[];
      }>(
        prompt,
        'You are CareerOS Project Architect. Propose real, shippable engineering projects—never generic to-do lists.',
        {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            difficulty: { type: Type.STRING },
            techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
            steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['title', 'summary', 'difficulty', 'techStack', 'steps'],
        }
      );

      const newProject: ProjectItem = {
        id: `proj-${crypto.randomUUID().slice(0, 6)}`,
        title: result.title,
        summary: result.summary,
        difficulty:
          result.difficulty === 'Beginner' || result.difficulty === 'Intermediate' || result.difficulty === 'Advanced'
            ? result.difficulty
            : 'Intermediate',
        techStack: result.techStack,
        steps: result.steps.map((s, idx) => ({ id: `ps-${idx}-${Date.now()}`, title: s, done: false })),
        githubRepo: '',
        liveUrl: '',
        status: 'idea',
        addedToResume: false,
      };

      const updated = updateUserRecord(req.userId!, (record) => ({
        ...record,
        projects: [newProject, ...record.projects],
      }));

      res.json({ workspace: toWorkspaceData(updated), project: newProject });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. Professional Identity — AI Resume & LinkedIn Analyzer
  app.post('/api/ai/analyze-identity', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    try {
      const prompt = `
Review this student's resume, LinkedIn, portfolio copy, and target role.
Student context: ${summarizeStudentContext(user)}
Current Resume & Brand Copy: ${JSON.stringify(user.resume)}

Score the professional profile out of 100, provide 3 concrete improvement suggestions, an upgraded resume summary, and an upgraded LinkedIn headline.
`;
      const result = await generateStructuredJson<{
        aiScore: number;
        feedback: string[];
        improvedSummary: string;
        improvedLinkedinHeadline: string;
      }>(
        prompt,
        'You are CareerOS Executive Career Editor. Focus on measurable engineering outcomes and ATS clarity.',
        {
          type: Type.OBJECT,
          properties: {
            aiScore: { type: Type.INTEGER },
            feedback: { type: Type.ARRAY, items: { type: Type.STRING } },
            improvedSummary: { type: Type.STRING },
            improvedLinkedinHeadline: { type: Type.STRING },
          },
          required: ['aiScore', 'feedback', 'improvedSummary', 'improvedLinkedinHeadline'],
        }
      );

      const updated = updateUserRecord(req.userId!, (record) => ({
        ...record,
        resume: {
          ...record.resume,
          aiScore: Math.max(40, Math.min(99, result.aiScore)),
          aiFeedback: result.feedback,
          lastAnalyzedAt: new Date().toISOString(),
        },
      }));

      res.json({
        improvedSummary: result.improvedSummary,
        improvedLinkedinHeadline: result.improvedLinkedinHeadline,
        workspace: toWorkspaceData(updated),
      });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 7. Internships & Jobs — AI Interview Coach
  app.post('/api/ai/interview-start', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const { company, role, difficulty } = req.body as {
      company?: string;
      role?: string;
      difficulty?: 'Standard' | 'Rigorous';
    };

    try {
      const targetCompany = company?.trim() || 'Tech Partner';
      const targetRole = role?.trim() || user.profile.targetRole;
      const prompt = `
Generate 3 realistic mock interview questions (2 technical/system questions + 1 behavioral/project deep-dive) for a "${targetRole}" candidate at "${targetCompany}" (${difficulty ?? 'Standard'} difficulty).
Student background: ${summarizeStudentContext(user)}
`;
      const result = await generateStructuredJson<{ questions: string[] }>(
        prompt,
        'You are CareerOS Interview Coach. Ask concise, realistic engineering interview questions.',
        {
          type: Type.OBJECT,
          properties: {
            questions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['questions'],
        }
      );

      res.json({ questions: result.questions, company: targetCompany, role: targetRole });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/interview-evaluate', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const { company, role, difficulty, qaPairs } = req.body as {
      company?: string;
      role?: string;
      difficulty?: 'Standard' | 'Rigorous';
      qaPairs?: Array<{ question: string; answer: string }>;
    };

    if (!Array.isArray(qaPairs) || qaPairs.length === 0) {
      res.status(400).json({ error: 'Interview questions and answers are required.' });
      return;
    }

    try {
      const prompt = `
Evaluate this student's mock interview answers for "${role ?? user.profile.targetRole}" at "${company ?? 'Target Company'}".
Q&A Pairs: ${JSON.stringify(qaPairs)}
Provide a score (0-100) and constructive feedback per question, an overallScore (0-100), and a concise summaryFeedback.
`;
      const result = await generateStructuredJson<{
        evaluations: InterviewQuestionEval[];
        overallScore: number;
        summaryFeedback: string;
      }>(
        prompt,
        'You are CareerOS Technical Interviewer. Grade rigorously yet constructively with actionable technical pointers.',
        {
          type: Type.OBJECT,
          properties: {
            evaluations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  answer: { type: Type.STRING },
                  score: { type: Type.INTEGER },
                  feedback: { type: Type.STRING },
                },
                required: ['question', 'answer', 'score', 'feedback'],
              },
            },
            overallScore: { type: Type.INTEGER },
            summaryFeedback: { type: Type.STRING },
          },
          required: ['evaluations', 'overallScore', 'summaryFeedback'],
        }
      );

      const session: StoredUserRecord['interviews'][number] = {
        id: `int-${crypto.randomUUID().slice(0, 6)}`,
        company: company?.trim() || 'Target Company',
        role: role?.trim() || user.profile.targetRole,
        difficulty: difficulty === 'Rigorous' ? 'Rigorous' : 'Standard',
        questions: result.evaluations,
        overallScore: Math.max(0, Math.min(100, result.overallScore)),
        summaryFeedback: result.summaryFeedback,
        createdAt: new Date().toISOString(),
      };

      const updated = updateUserRecord(req.userId!, (record) => ({
        ...record,
        interviews: [session, ...record.interviews],
      }));

      res.json({ session, workspace: toWorkspaceData(updated) });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 8. "What Should I Do Today?" — AI 3 Personalized Daily Tasks
  app.post('/api/ai/daily-tasks', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    try {
      const prompt = `
Generate exactly 3 high-impact personalized tasks for this student to complete TODAY ("What Should I Do Today?").
Student context: ${summarizeStudentContext(user)}
Each task must map to one moduleTarget from: 'discover' | 'roadmap' | 'learn' | 'build' | 'opportunities' | 'identity' | 'jobs' | 'agent'.
Explain the concrete rationale tied to their gaps, active projects, or upcoming interviews.
`;
      const result = await generateStructuredJson<{
        tasks: Array<{
          title: string;
          moduleTarget: ModuleId;
          rationale: string;
          impactPoints: number;
        }>;
      }>(
        prompt,
        'You are CareerOS Daily Coach. Recommend specific, achievable 30–60 minute career actions.',
        {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  moduleTarget: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                  impactPoints: { type: Type.INTEGER },
                },
                required: ['title', 'moduleTarget', 'rationale', 'impactPoints'],
              },
            },
          },
          required: ['tasks'],
        }
      );

      const today = new Date().toISOString().slice(0, 10);
      const validModules: ModuleId[] = [
        'discover',
        'roadmap',
        'learn',
        'build',
        'opportunities',
        'identity',
        'jobs',
        'agent',
      ];
      const mapped: DailyTask[] = result.tasks.slice(0, 3).map((t) => ({
        id: `dt-${crypto.randomUUID().slice(0, 6)}`,
        date: today,
        title: t.title,
        moduleTarget: validModules.includes(t.moduleTarget) ? t.moduleTarget : 'learn',
        rationale: t.rationale,
        impactPoints: Math.max(2, Math.min(8, t.impactPoints)),
        completed: false,
      }));

      const updated = updateUserRecord(req.userId!, (record) => ({
        ...record,
        dailyTasks: mapped,
      }));

      res.json({ workspace: toWorkspaceData(updated) });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 8. AI Career Agent — Full-context Orchestrator
  app.post('/api/ai/agent', requireAuth, async (req: AuthenticatedRequest, res) => {
    const user = findUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const { message } = req.body as { message?: string };
    if (!message?.trim()) {
      res.status(400).json({ error: 'Please enter a message for the AI Career Agent.' });
      return;
    }

    try {
      const recentHistory = user.agentMessages
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Student' : 'Agent'}: ${m.content}`)
        .join('\n');

      const prompt = `
Student's Live CareerOS Digital Twin & Workspace:
${summarizeStudentContext(user)}

Recent Conversation:
${recentHistory}

Student Question / Request:
"${message.trim()}"

Respond concisely and practically (2-4 clear sentences or compact action bullets) referencing their real skills, projects, roadmap, or applications. Also choose the single best next-step moduleTarget ('discover' | 'roadmap' | 'learn' | 'build' | 'opportunities' | 'identity' | 'jobs') and short button label.
`;
      const result = await generateStructuredJson<{
        reply: string;
        actionLabel: string;
        actionModule: ModuleId;
      }>(
        prompt,
        'You are the CareerOS AI Career Agent connecting Discovery, Roadmap, Learn, Build, Opportunities, Identity, and Jobs into one unified strategy.',
        {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            actionLabel: { type: Type.STRING },
            actionModule: { type: Type.STRING },
          },
          required: ['reply', 'actionLabel', 'actionModule'],
        }
      );

      const validModules: ModuleId[] = [
        'dashboard',
        'discover',
        'roadmap',
        'learn',
        'build',
        'opportunities',
        'identity',
        'jobs',
      ];
      const actionModule = validModules.includes(result.actionModule) ? result.actionModule : 'roadmap';

      const userMsg: AgentMessage = {
        id: `msg-${crypto.randomUUID().slice(0, 6)}`,
        role: 'user',
        content: message.trim(),
        createdAt: new Date().toISOString(),
      };
      const assistantMsg: AgentMessage = {
        id: `msg-${crypto.randomUUID().slice(0, 6)}`,
        role: 'assistant',
        content: result.reply,
        suggestedAction: {
          label: result.actionLabel,
          moduleTarget: actionModule,
        },
        createdAt: new Date().toISOString(),
      };

      const updated = updateUserRecord(req.userId!, (record) => ({
        ...record,
        agentMessages: [...record.agentMessages, userMsg, assistantMsg].slice(-30),
      }));

      res.json({ workspace: toWorkspaceData(updated), reply: assistantMsg });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // =========================================================================
  // VITE / STATIC SERVING
  // =========================================================================
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) {
        next();
        return;
      }
      try {
        const htmlPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  }

  // Keep generatePlainText imported cleanly if needed later
  void generatePlainText;

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerOS server:', err);
  process.exit(1);
});
