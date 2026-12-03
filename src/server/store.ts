import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AgentMessage,
  CareerDigitalTwin,
  DailyTask,
  DiscoveryAssessment,
  InterviewSession,
  JobOpportunity,
  LearningResource,
  OpportunityItem,
  ProjectItem,
  ReadinessBreakdown,
  ResumeData,
  RoadmapMilestone,
  SkillItem,
  StudentProfile,
  WorkspaceData,
} from '../types/career.ts';
import { hashPassword } from './auth.ts';

export interface StoredUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  profile: StudentProfile;
  skills: SkillItem[];
  roadmap: RoadmapMilestone[];
  learningResources: LearningResource[];
  projects: ProjectItem[];
  opportunities: OpportunityItem[];
  resume: ResumeData;
  jobs: JobOpportunity[];
  interviews: InterviewSession[];
  dailyTasks: DailyTask[];
  agentMessages: AgentMessage[];
  discovery: DiscoveryAssessment;
  readinessHistory: Array<{ label: string; score: number }>;
}

interface DatabaseFile {
  users: StoredUserRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'careeros-db.json');

export const DEMO_EMAIL = 'aarav@altaschool.tech';

const AVATAR_IMAGE = '/src/assets/images/avatar_student_profile_1796277629704.jpg';
const NEURAL_PROJECT_IMAGE = '/src/assets/images/project_neural_analytics_1796277631460.jpg';
const CLOUD_PROJECT_IMAGE = '/src/assets/images/project_cloud_mesh_1796277630429.jpg';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function createDemoRecord(): StoredUserRecord {
  const userId = 'student-demo-aarav';
  const today = todayIsoDate();

  return {
    id: userId,
    email: DEMO_EMAIL,
    passwordHash: hashPassword('CareerOS-Demo-2026'),
    profile: {
      id: userId,
      email: DEMO_EMAIL,
      name: 'Aarav Sharma',
      college: 'Alta Institute of Technology',
      branch: 'B.Tech Computer Science & Engineering',
      year: '3rd Year (Junior)',
      targetRole: 'AI/ML Systems Engineer',
      careerInterests: ['Machine Learning', 'LLM Systems', 'Distributed Backend', 'Developer Tools'],
      goals: 'Secure a summer 2027 AI/ML Engineering internship and ship two production-grade open-source AI systems.',
      githubUrl: 'https://github.com/aarav-sharma-dev',
      linkedinUrl: 'https://linkedin.com/in/aarav-sharma-cs',
      portfolioUrl: 'https://aaravsharma.dev',
      avatarUrl: AVATAR_IMAGE,
      createdAt: '2026-09-12T08:30:00.000Z',
    },
    skills: [
      { id: 'sk-1', name: 'Python', category: 'AI & Data', level: 84, targetLevel: 90, lastPracticed: '2 days ago' },
      { id: 'sk-2', name: 'PyTorch', category: 'AI & Data', level: 68, targetLevel: 85, lastPracticed: '3 days ago' },
      { id: 'sk-3', name: 'TypeScript', category: 'Full-Stack', level: 82, targetLevel: 85, lastPracticed: 'Today' },
      { id: 'sk-4', name: 'Data Structures & Algorithms', category: 'Core CS', level: 74, targetLevel: 90, lastPracticed: 'Yesterday' },
      { id: 'sk-5', name: 'SQL & Data Modeling', category: 'Core CS', level: 76, targetLevel: 85, lastPracticed: '4 days ago' },
      { id: 'sk-6', name: 'Docker & Kubernetes', category: 'Cloud & Infra', level: 54, targetLevel: 80, lastPracticed: '6 days ago' },
      { id: 'sk-7', name: 'RAG & Vector Search', category: 'AI & Data', level: 62, targetLevel: 85, lastPracticed: 'Yesterday' },
      { id: 'sk-8', name: 'Technical Communication', category: 'Soft Skills', level: 78, targetLevel: 85, lastPracticed: '3 days ago' },
    ],
    roadmap: [
      {
        id: 'rm-1',
        phase: 'Phase 1 · Core Foundations',
        horizon: 'monthly',
        title: 'Master PyTorch Autograd, Datasets & Training Loops',
        description: 'Implement custom training loops, mixed-precision tuning, and learning-rate schedulers from scratch.',
        skillTag: 'PyTorch',
        status: 'completed',
        estimatedHours: 14,
        orderIndex: 1,
      },
      {
        id: 'rm-2',
        phase: 'Phase 2 · Applied AI Systems',
        horizon: 'weekly',
        title: 'Build Hybrid Retrieval + Reranking Pipeline',
        description: 'Combine dense vector embeddings with BM25 lexical scoring and evaluate precision@5 on real technical docs.',
        skillTag: 'RAG & Vector Search',
        status: 'in_progress',
        estimatedHours: 10,
        orderIndex: 2,
      },
      {
        id: 'rm-3',
        phase: 'Phase 2 · Applied AI Systems',
        horizon: 'daily',
        title: 'Solve 3 Graph & Dynamic Programming Problems',
        description: 'Practice BFS/DFS shortest-path variations and memoization patterns for upcoming OA screens.',
        skillTag: 'Data Structures & Algorithms',
        status: 'in_progress',
        estimatedHours: 2,
        orderIndex: 3,
      },
      {
        id: 'rm-4',
        phase: 'Phase 3 · Production Deployment',
        horizon: 'weekly',
        title: 'Containerize FastAPI Inference Service with Docker',
        description: 'Package model inference server with multi-stage Dockerfile, health checks, and latency telemetry.',
        skillTag: 'Docker & Kubernetes',
        status: 'pending',
        estimatedHours: 8,
        orderIndex: 4,
      },
      {
        id: 'rm-5',
        phase: 'Phase 4 · Interview & Offer Readiness',
        horizon: 'monthly',
        title: 'Complete 3 System Design & ML Case Mock Interviews',
        description: 'Practice scoping latency SLAs, offline vs online metrics, and model drift monitoring.',
        skillTag: 'Technical Communication',
        status: 'pending',
        estimatedHours: 6,
        orderIndex: 5,
      },
    ],
    learningResources: [
      {
        id: 'lr-1',
        title: 'Deep Learning Systems: Transformers & Optimization',
        provider: 'Stanford CS224N / OpenCourse',
        skillTag: 'PyTorch',
        format: 'Course',
        duration: '6h 30m',
        level: 'Intermediate',
        completed: true,
      },
      {
        id: 'lr-2',
        title: 'Evaluating Retrieval-Augmented Generation Pipelines',
        provider: 'Alta AI Engineering Lab',
        skillTag: 'RAG & Vector Search',
        format: 'Interactive Lab',
        duration: '2h 15m',
        level: 'Intermediate',
        completed: false,
      },
      {
        id: 'lr-3',
        title: 'Production Containers for ML Inference Workloads',
        provider: 'Cloud Native Academy',
        skillTag: 'Docker & Kubernetes',
        format: 'Course',
        duration: '4h 00m',
        level: 'Beginner',
        completed: false,
      },
      {
        id: 'lr-4',
        title: 'Dynamic Programming & Graph Patterns Intensive',
        provider: 'AlgoForge Practice',
        skillTag: 'Data Structures & Algorithms',
        format: 'Practice Set',
        duration: '3h 45m',
        level: 'Intermediate',
        completed: false,
      },
    ],
    projects: [
      {
        id: 'proj-1',
        title: 'PulseEval: Automated RAG Benchmark Suite',
        summary: 'CLI and dashboard for measuring hallucination rate, citation faithfulness, and p95 latency across embedding models.',
        difficulty: 'Intermediate',
        techStack: ['Python', 'PyTorch', 'TypeScript', 'RAG & Vector Search'],
        steps: [
          { id: 'ps-1', title: 'Design golden Q&A evaluation dataset schema', done: true },
          { id: 'ps-2', title: 'Implement hybrid BM25 + dense retriever module', done: true },
          { id: 'ps-3', title: 'Add faithfulness scorer and export JSON benchmark report', done: false },
          { id: 'ps-4', title: 'Publish README with reproducible latency benchmarks', done: false },
        ],
        githubRepo: 'https://github.com/aarav-sharma-dev/pulse-eval',
        liveUrl: 'https://pulseeval.aaravsharma.dev',
        imageUrl: NEURAL_PROJECT_IMAGE,
        status: 'building',
        addedToResume: true,
      },
      {
        id: 'proj-2',
        title: 'EdgeMesh: Containerized Model Router',
        summary: 'Lightweight API gateway routing inference requests between local quantized weights and cloud endpoints based on complexity.',
        difficulty: 'Advanced',
        techStack: ['TypeScript', 'Docker & Kubernetes', 'Python', 'SQL & Data Modeling'],
        steps: [
          { id: 'ps-5', title: 'Define request complexity classifier interface', done: true },
          { id: 'ps-6', title: 'Build weighted round-robin worker pool', done: true },
          { id: 'ps-7', title: 'Write multi-stage Dockerfile and compose stack', done: true },
        ],
        githubRepo: 'https://github.com/aarav-sharma-dev/edgemesh-router',
        liveUrl: '',
        imageUrl: CLOUD_PROJECT_IMAGE,
        status: 'completed',
        addedToResume: true,
      },
    ],
    opportunities: [
      {
        id: 'opp-1',
        title: 'Global AI Systems Hackathon 2026',
        type: 'Hackathon',
        organizer: 'AltaSchool & OpenCompute Guild',
        deadline: '2026-12-18',
        mode: 'Hybrid',
        matchScore: 94,
        tags: ['LLM Agents', 'PyTorch', 'Evaluation'],
        url: 'https://altaschool.tech/hackathons/ai-systems',
        status: 'saved',
        description: '48-hour build sprint focused on verifiable AI tooling, retrieval evaluation, and latency-efficient inference.',
      },
      {
        id: 'opp-2',
        title: 'vLLM & Open Inference Contributor Sprint',
        type: 'Open Source',
        organizer: 'OpenML Maintainers',
        deadline: '2026-12-28',
        mode: 'Remote',
        matchScore: 86,
        tags: ['Python', 'PyTorch', 'Docker & Kubernetes'],
        url: 'https://github.com/topics/llm-inference',
        status: 'recommended',
        description: 'Mentored first-PR program tackling batching telemetry, quantization tests, and CI container benchmarks.',
      },
      {
        id: 'opp-3',
        title: 'Applied Systems Engineering Fellowship',
        type: 'Scholarship',
        organizer: 'Foundry Research Foundation',
        deadline: '2027-01-10',
        mode: 'Remote',
        matchScore: 88,
        tags: ['AI & Data', 'Research', 'Undergraduate'],
        url: 'https://foundryresearch.org/fellowship',
        status: 'recommended',
        description: '$3,500 stipend and senior engineer mentorship for 3rd-year undergraduates shipping open technical artifacts.',
      },
      {
        id: 'opp-4',
        title: 'Production Kubernetes for ML Engineers Workshop',
        type: 'Workshop',
        organizer: 'CloudScale Community',
        deadline: '2026-12-12',
        mode: 'Remote',
        matchScore: 91,
        tags: ['Docker & Kubernetes', 'MLOps'],
        url: 'https://cloudscale.dev/workshops/k8s-ml',
        status: 'applied',
        description: 'Hands-on 3-hour workshop covering GPU scheduling, autoscaling inference pods, and cold-start optimization.',
      },
    ],
    resume: {
      headline: 'B.Tech CSE Junior · AI/ML Systems & Full-Stack Engineering',
      summary:
        'Third-year Computer Science undergraduate building measurable AI retrieval pipelines, low-latency inference routers, and TypeScript developer platforms.',
      education: 'Alta Institute of Technology — B.Tech in Computer Science & Engineering (2024–2028) · CGPA 8.9/10',
      experience: [
        {
          id: 'exp-1',
          role: 'Undergraduate Research Assistant (NLP Lab)',
          organization: 'Alta AI Systems Group',
          period: 'May 2026 – Present',
          highlights: [
            'Reduced RAG hallucination rate by 24% by implementing a hybrid BM25 + cross-encoder reranking evaluation harness in Python.',
            'Built automated benchmark scripts tracking p95 query latency across 1,200 domain queries.',
          ],
        },
      ],
      projectHighlights: [
        'PulseEval: Built an evaluation CLI & dashboard measuring citation faithfulness and latency across embedding models (Python, PyTorch, TypeScript).',
        'EdgeMesh: Engineered a containerized model inference router reducing cloud API spend by 38% via complexity-based routing.',
      ],
      certifications: [
        'DeepLearning.AI — Improving Deep Neural Networks & Hyperparameter Tuning',
        'AWS Cloud Practitioner Essentials',
      ],
      linkedinHeadline: 'CS Junior @ Alta Institute | Building Reliable AI Systems, RAG Evaluation & Cloud Inference',
      linkedinAbout:
        'I bridge applied machine learning and solid backend engineering. Currently researching retrieval evaluation metrics and preparing for Summer 2027 AI/ML Engineering internships.',
      portfolioTagline: 'Designing observable AI systems and developer infrastructure.',
      portfolioBio:
        'Computer Science undergraduate focused on turning experimental ML prototypes into fast, testable, production-grade software.',
      aiScore: 79,
      aiFeedback: [
        'Quantify dataset scale and baseline accuracy in your EdgeMesh project bullet.',
        'Add Docker/Kubernetes deployment metrics once your inference container milestone is complete.',
        'Mirror target job keywords ("PyTorch", "distributed inference", "CI/CD") in your top summary.',
      ],
      lastAnalyzedAt: '2026-11-30T14:00:00.000Z',
    },
    jobs: [
      {
        id: 'job-1',
        company: 'Vectora AI',
        role: 'AI/ML Engineering Intern (Summer 2027)',
        location: 'Bengaluru / Hybrid',
        type: 'Internship',
        compensation: '₹85,000 / mo',
        requiredSkills: ['Python', 'PyTorch', 'RAG & Vector Search', 'Data Structures & Algorithms'],
        matchScore: 86,
        stage: 'applied',
        notes: 'Applied with PulseEval GitHub link. Online assessment expected next week.',
        appliedAt: '2026-11-28',
      },
      {
        id: 'job-2',
        company: 'ScaleStack Cloud',
        role: 'Backend & Inference Infrastructure Intern',
        location: 'Remote',
        type: 'Internship',
        compensation: '₹75,000 / mo',
        requiredSkills: ['TypeScript', 'Docker & Kubernetes', 'SQL & Data Modeling', 'Python'],
        matchScore: 78,
        stage: 'interview',
        notes: 'Technical round scheduled for Dec 9. Focus on container networking & rate limiting.',
        appliedAt: '2026-11-22',
      },
      {
        id: 'job-3',
        company: 'Kinetix Labs',
        role: 'Applied Machine Learning Intern',
        location: 'Hyderabad / Hybrid',
        type: 'Internship',
        compensation: '₹90,000 / mo',
        requiredSkills: ['Python', 'PyTorch', 'Docker & Kubernetes', 'Data Structures & Algorithms'],
        matchScore: 74,
        stage: 'saved',
        notes: 'Great fit after completing the Docker inference milestone.',
        appliedAt: null,
      },
      {
        id: 'job-4',
        company: 'Northstar Data Systems',
        role: 'Software Engineer Intern — Search & Relevance',
        location: 'Pune / On-site',
        type: 'Internship',
        compensation: '₹80,000 / mo',
        requiredSkills: ['Python', 'SQL & Data Modeling', 'RAG & Vector Search', 'Data Structures & Algorithms'],
        matchScore: 81,
        stage: 'recommended',
        notes: '',
        appliedAt: null,
      },
    ],
    interviews: [
      {
        id: 'int-1',
        role: 'AI/ML Engineering Intern',
        company: 'Vectora AI',
        difficulty: 'Standard',
        questions: [
          {
            question: 'How would you diagnose and reduce high latency in a Retrieval-Augmented Generation pipeline?',
            answer:
              'I would profile embedding generation, vector index lookup, and LLM time-to-first-token separately, then cache frequent query embeddings and tune HNSW efSearch.',
            score: 82,
            feedback: 'Strong stage-by-stage latency breakdown. Mention streaming responses and reranker batching to push this to 90+.',
          },
        ],
        overallScore: 82,
        summaryFeedback: 'Solid systems intuition and clear communication; deepen quantitative trade-offs on index recall vs latency.',
        createdAt: '2026-11-29T16:15:00.000Z',
      },
    ],
    dailyTasks: [
      {
        id: 'dt-1',
        date: today,
        title: 'Complete the RAG Evaluation interactive lab to close your vector search gap',
        moduleTarget: 'learn',
        rationale: 'RAG & Vector Search is 23 points below your AI/ML Systems Engineer target.',
        impactPoints: 4,
        completed: false,
      },
      {
        id: 'dt-2',
        date: today,
        title: 'Finish faithfulness scorer step in PulseEval and sync to Resume',
        moduleTarget: 'build',
        rationale: 'Shipping step 3 moves PulseEval to 75% completion ahead of Vectora AI OA.',
        impactPoints: 5,
        completed: false,
      },
      {
        id: 'dt-3',
        date: today,
        title: 'Run a 3-question container networking mock interview for ScaleStack Cloud',
        moduleTarget: 'jobs',
        rationale: 'ScaleStack technical round is upcoming and Docker/K8s is currently your lowest skill.',
        impactPoints: 5,
        completed: false,
      },
    ],
    agentMessages: [
      {
        id: 'msg-1',
        role: 'assistant',
        content:
          'Welcome back, Aarav. Your Career Digital Twin shows strong momentum in Python and TypeScript, while Docker & Kubernetes (54%) and RAG evaluation (62%) are the two highest-leverage levers for your ScaleStack interview and Vectora AI application.',
        suggestedAction: {
          label: 'Practice Docker & RAG Quiz',
          moduleTarget: 'learn',
        },
        createdAt: '2026-12-01T09:00:00.000Z',
      },
    ],
    discovery: {
      strengthsSummary:
        'Strong foundational coding in Python and TypeScript combined with real undergraduate research in NLP retrieval evaluation.',
      growthAreas: [
        'Container orchestration & cloud deployment (Docker/Kubernetes)',
        'End-to-end ML inference benchmarking',
        'Timed algorithmic problem solving under interview constraints',
      ],
      recommendedPaths: [
        {
          title: 'AI/ML Systems Engineer',
          matchScore: 92,
          salaryBand: '₹18L – ₹32L (Entry) / ₹80k+ Intern',
          demandTrend: '+38% YoY hiring growth',
          whyItFits: 'Combines your Python/PyTorch foundation with your TypeScript systems mindset and RAG research.',
          strengthsMatched: ['Python', 'TypeScript', 'RAG & Vector Search'],
          skillGaps: ['Docker & Kubernetes', 'PyTorch Optimization'],
          firstStep: 'Containerize your PulseEval inference service and publish latency benchmarks.',
        },
        {
          title: 'Full-Stack AI Product Engineer',
          matchScore: 87,
          salaryBand: '₹15L – ₹26L (Entry)',
          demandTrend: '+31% YoY hiring growth',
          whyItFits: 'Leverages your high TypeScript proficiency alongside applied LLM orchestration.',
          strengthsMatched: ['TypeScript', 'SQL & Data Modeling', 'Technical Communication'],
          skillGaps: ['RAG & Vector Search', 'Docker & Kubernetes'],
          firstStep: 'Ship a streaming evaluation UI for PulseEval with live trace inspection.',
        },
        {
          title: 'Cloud & MLOps Infrastructure Engineer',
          matchScore: 76,
          salaryBand: '₹16L – ₹28L (Entry)',
          demandTrend: '+27% YoY hiring growth',
          whyItFits: 'Builds on your EdgeMesh router project and systems debugging focus.',
          strengthsMatched: ['Python', 'SQL & Data Modeling'],
          skillGaps: ['Docker & Kubernetes', 'Data Structures & Algorithms'],
          firstStep: 'Complete the Production Kubernetes for ML Engineers workshop.',
        },
      ],
      trendingCareers: [
        { title: 'AI/ML Systems Engineer', growthRate: '+38%', focusArea: 'Inference, RAG & Evaluation' },
        { title: 'Applied LLM Product Engineer', growthRate: '+31%', focusArea: 'Agentic Workflows & UX' },
        { title: 'MLOps & Platform Engineer', growthRate: '+27%', focusArea: 'Kubernetes, Telemetry & GPUs' },
        { title: 'Data & Vector Infrastructure Engineer', growthRate: '+24%', focusArea: 'Streaming & Retrieval Engines' },
      ],
      updatedAt: '2026-11-30T10:00:00.000Z',
    },
    readinessHistory: [
      { label: 'Wk 1', score: 52 },
      { label: 'Wk 2', score: 58 },
      { label: 'Wk 3', score: 63 },
      { label: 'Wk 4', score: 67 },
      { label: 'Wk 5', score: 71 },
      { label: 'Now', score: 75 },
    ],
  };
}

export function createStarterRecord(params: {
  email: string;
  password: string;
  name: string;
  college: string;
  branch: string;
  year: string;
  targetRole: string;
  careerInterests: string[];
  goals: string;
}): StoredUserRecord {
  const userId = `student-${crypto.randomUUID().slice(0, 8)}`;
  const today = todayIsoDate();
  const targetRole = params.targetRole.trim() || 'Software & AI Engineer';
  const interests = params.careerInterests.length > 0 ? params.careerInterests : ['Full-Stack Engineering', 'AI Systems'];

  return {
    id: userId,
    email: params.email.toLowerCase().trim(),
    passwordHash: hashPassword(params.password),
    profile: {
      id: userId,
      email: params.email.toLowerCase().trim(),
      name: params.name.trim(),
      college: params.college.trim(),
      branch: params.branch.trim(),
      year: params.year.trim(),
      targetRole,
      careerInterests: interests,
      goals: params.goals.trim() || `Prepare for ${targetRole} internships and build a standout engineering portfolio.`,
      githubUrl: '',
      linkedinUrl: '',
      portfolioUrl: '',
      avatarUrl: AVATAR_IMAGE,
      createdAt: new Date().toISOString(),
    },
    skills: [
      { id: 'sk-1', name: 'Data Structures & Algorithms', category: 'Core CS', level: 48, targetLevel: 85, lastPracticed: 'Today' },
      { id: 'sk-2', name: 'Python', category: 'AI & Data', level: 55, targetLevel: 85, lastPracticed: 'Today' },
      { id: 'sk-3', name: 'TypeScript', category: 'Full-Stack', level: 50, targetLevel: 85, lastPracticed: 'Today' },
      { id: 'sk-4', name: 'SQL & Data Modeling', category: 'Core CS', level: 45, targetLevel: 80, lastPracticed: 'Today' },
      { id: 'sk-5', name: 'Docker & Cloud Basics', category: 'Cloud & Infra', level: 30, targetLevel: 75, lastPracticed: 'Not started' },
      { id: 'sk-6', name: 'Technical Communication', category: 'Soft Skills', level: 60, targetLevel: 85, lastPracticed: 'Today' },
    ],
    roadmap: [
      {
        id: 'rm-1',
        phase: 'Phase 1 · Discovery & Baseline',
        horizon: 'daily',
        title: `Run AI Career Discovery for ${targetRole}`,
        description: 'Validate your interests, strengths, and missing core competencies.',
        skillTag: 'Technical Communication',
        status: 'in_progress',
        estimatedHours: 1,
        orderIndex: 1,
      },
      {
        id: 'rm-2',
        phase: 'Phase 2 · Core Engineering Depth',
        horizon: 'weekly',
        title: 'Complete Core Algorithms & SQL Practice Track',
        description: 'Build speed on arrays, hash maps, trees, and relational queries.',
        skillTag: 'Data Structures & Algorithms',
        status: 'pending',
        estimatedHours: 8,
        orderIndex: 2,
      },
      {
        id: 'rm-3',
        phase: 'Phase 3 · Portfolio Artifact',
        horizon: 'monthly',
        title: `Ship Flagship ${targetRole} Project`,
        description: 'Generate an AI-scoped project and publish documented milestones to GitHub.',
        skillTag: 'Python',
        status: 'pending',
        estimatedHours: 16,
        orderIndex: 3,
      },
    ],
    learningResources: [
      {
        id: 'lr-1',
        title: 'Core Algorithms & Problem-Solving Patterns',
        provider: 'AlgoForge Practice',
        skillTag: 'Data Structures & Algorithms',
        format: 'Practice Set',
        duration: '3h 30m',
        level: 'Beginner',
        completed: false,
      },
      {
        id: 'lr-2',
        title: 'Modern Python & TypeScript Backend Engineering',
        provider: 'Alta Engineering Core',
        skillTag: 'TypeScript',
        format: 'Course',
        duration: '5h 00m',
        level: 'Beginner',
        completed: false,
      },
    ],
    projects: [],
    opportunities: [
      {
        id: 'opp-1',
        title: 'Global AI Systems Hackathon 2026',
        type: 'Hackathon',
        organizer: 'AltaSchool & OpenCompute Guild',
        deadline: '2026-12-18',
        mode: 'Hybrid',
        matchScore: 82,
        tags: interests.slice(0, 3),
        url: 'https://altaschool.tech/hackathons/ai-systems',
        status: 'recommended',
        description: '48-hour build sprint for university builders shipping practical software tools.',
      },
    ],
    resume: {
      headline: `${params.branch} · Aspiring ${targetRole}`,
      summary: `${params.year} student at ${params.college} focused on ${interests.join(', ')}.`,
      education: `${params.college} — ${params.branch} (${params.year})`,
      experience: [],
      projectHighlights: [],
      certifications: [],
      linkedinHeadline: `${params.branch} Student @ ${params.college} | ${targetRole}`,
      linkedinAbout: params.goals || `Exploring ${interests.join(', ')} and building hands-on engineering projects.`,
      portfolioTagline: `Building toward ${targetRole}.`,
      portfolioBio: `${params.year} undergraduate at ${params.college}.`,
      aiScore: 42,
      aiFeedback: [
        'Add your GitHub and LinkedIn links in Profile or Identity.',
        'Generate and complete at least one portfolio project to add measurable impact bullets.',
      ],
      lastAnalyzedAt: null,
    },
    jobs: [
      {
        id: 'job-1',
        company: 'Northstar Data Systems',
        role: `${targetRole} Intern`,
        location: 'Remote / Hybrid',
        type: 'Internship',
        compensation: '₹65,000 / mo',
        requiredSkills: ['Python', 'TypeScript', 'SQL & Data Modeling', 'Data Structures & Algorithms'],
        matchScore: 52,
        stage: 'recommended',
        notes: '',
        appliedAt: null,
      },
    ],
    interviews: [],
    dailyTasks: [
      {
        id: 'dt-1',
        date: today,
        title: `Complete your AI Career Discovery assessment for ${targetRole}`,
        moduleTarget: 'discover',
        rationale: 'Calibrates your Career Digital Twin and personalized skill targets.',
        impactPoints: 5,
        completed: false,
      },
      {
        id: 'dt-2',
        date: today,
        title: 'Take a baseline Skill Quiz in Learn & Upskill',
        moduleTarget: 'learn',
        rationale: 'Measures your real proficiency to prioritize high-impact study modules.',
        impactPoints: 4,
        completed: false,
      },
      {
        id: 'dt-3',
        date: today,
        title: 'Generate your first portfolio project idea in Build & Showcase',
        moduleTarget: 'build',
        rationale: 'Hands-on projects carry 20% of your Career Readiness Score.',
        impactPoints: 5,
        completed: false,
      },
    ],
    agentMessages: [
      {
        id: 'msg-1',
        role: 'assistant',
        content: `Welcome to CareerOS, ${params.name}! I have initialized your Career Digital Twin for ${targetRole}. Start by running an AI Career Discovery scan or generating your tailored learning roadmap.`,
        suggestedAction: {
          label: 'Run Career Discovery',
          moduleTarget: 'discover',
        },
        createdAt: new Date().toISOString(),
      },
    ],
    discovery: {
      strengthsSummary: `Academic foundation in ${params.branch} with strong motivation toward ${targetRole}.`,
      growthAreas: ['Production portfolio artifacts', 'Timed interview readiness', 'Cloud deployment skills'],
      recommendedPaths: [
        {
          title: targetRole,
          matchScore: 86,
          salaryBand: '₹14L – ₹28L (Entry)',
          demandTrend: '+30% YoY hiring growth',
          whyItFits: `Directly aligned with your ${params.branch} background and stated goal.`,
          strengthsMatched: ['Python', 'Technical Communication'],
          skillGaps: ['Docker & Cloud Basics', 'Data Structures & Algorithms'],
          firstStep: 'Run a full AI Discovery analysis to get custom role recommendations.',
        },
      ],
      trendingCareers: [
        { title: 'AI/ML Systems Engineer', growthRate: '+38%', focusArea: 'Inference, RAG & Evaluation' },
        { title: 'Full-Stack Product Engineer', growthRate: '+29%', focusArea: 'TypeScript, APIs & UX' },
      ],
      updatedAt: new Date().toISOString(),
    },
    readinessHistory: [
      { label: 'Start', score: 42 },
      { label: 'Now', score: 46 },
    ],
  };
}

function readDb(): DatabaseFile {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial: DatabaseFile = { users: [createDemoRecord()] };
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseFile;
    if (!parsed || !Array.isArray(parsed.users) || parsed.users.length === 0) {
      const initial: DatabaseFile = { users: [createDemoRecord()] };
      writeDb(initial);
      return initial;
    }
    return parsed;
  } catch {
    const initial: DatabaseFile = { users: [createDemoRecord()] };
    writeDb(initial);
    return initial;
  }
}

function writeDb(db: DatabaseFile): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function findUserByEmail(email: string): StoredUserRecord | undefined {
  const db = readDb();
  const normalized = email.toLowerCase().trim();
  return db.users.find((u) => u.email.toLowerCase() === normalized);
}

export function findUserById(userId: string): StoredUserRecord | undefined {
  const db = readDb();
  return db.users.find((u) => u.id === userId);
}

export function insertUser(user: StoredUserRecord): StoredUserRecord {
  const db = readDb();
  db.users.push(user);
  writeDb(db);
  return user;
}

export function updateUserRecord(
  userId: string,
  updater: (record: StoredUserRecord) => StoredUserRecord
): StoredUserRecord {
  const db = readDb();
  const index = db.users.findIndex((u) => u.id === userId);
  if (index === -1) {
    throw new Error('Student record not found.');
  }
  const updated = updater(db.users[index]);
  db.users[index] = updated;
  writeDb(db);
  return updated;
}

function computeSkillOverlapMatch(requiredSkills: string[], studentSkills: SkillItem[]): number {
  if (requiredSkills.length === 0) return 75;
  let totalRatio = 0;
  for (const reqSkill of requiredSkills) {
    const normalizedReq = reqSkill.toLowerCase();
    const match = studentSkills.find(
      (s) =>
        s.name.toLowerCase() === normalizedReq ||
        s.name.toLowerCase().includes(normalizedReq) ||
        normalizedReq.includes(s.name.toLowerCase())
    );
    if (match) {
      totalRatio += Math.min(1, match.level / Math.max(1, match.targetLevel));
    } else {
      totalRatio += 0.35;
    }
  }
  return Math.round((totalRatio / requiredSkills.length) * 100);
}

export function computeReadinessAndTwin(record: StoredUserRecord): {
  readiness: ReadinessBreakdown;
  digitalTwin: CareerDigitalTwin;
  jobs: JobOpportunity[];
} {
  // 1. Skills mastery (25%)
  const skillsMastery =
    record.skills.length > 0
      ? Math.round(
          record.skills.reduce((sum, s) => sum + Math.min(100, (s.level / Math.max(1, s.targetLevel)) * 100), 0) /
            record.skills.length
        )
      : 40;

  // 2. Roadmap velocity (20%)
  const roadmapVelocity =
    record.roadmap.length > 0
      ? Math.round(
          record.roadmap.reduce((sum, m) => {
            if (m.status === 'completed') return sum + 100;
            if (m.status === 'in_progress') return sum + 50;
            return sum;
          }, 0) / record.roadmap.length
        )
      : 20;

  // 3. Project portfolio (20%)
  const projectPortfolio =
    record.projects.length > 0
      ? Math.min(
          100,
          Math.round(
            record.projects.reduce((sum, p) => {
              const stepProgress =
                p.steps.length > 0 ? p.steps.filter((st) => st.done).length / p.steps.length : 0.4;
              const repoBonus = p.githubRepo ? 15 : 0;
              const statusBase = p.status === 'completed' ? 90 : p.status === 'building' ? 65 : 35;
              return sum + Math.min(100, statusBase * 0.6 + stepProgress * 30 + repoBonus);
            }, 0) / Math.max(2, record.projects.length)
          ) + (record.projects.length >= 2 ? 15 : 0)
        )
      : 15;

  // 4. Professional identity quality (15%)
  const profileLinksCount = [
    record.profile.githubUrl,
    record.profile.linkedinUrl,
    record.profile.portfolioUrl,
  ].filter((u) => Boolean(u && u.trim())).length;
  const resumeSectionsScore =
    (record.resume.summary.trim().length > 20 ? 20 : 5) +
    (record.resume.experience.length > 0 ? 25 : 0) +
    (record.resume.projectHighlights.length > 0 ? 25 : 0) +
    profileLinksCount * 10;
  const identityQuality = Math.min(
    100,
    Math.round(record.resume.aiScore * 0.55 + Math.min(100, resumeSectionsScore) * 0.45)
  );

  // 5. Interview & application readiness (20%)
  const avgInterview =
    record.interviews.length > 0
      ? record.interviews.reduce((sum, i) => sum + i.overallScore, 0) / record.interviews.length
      : 45;
  const activeApps = record.jobs.filter((j) =>
    ['applied', 'interview', 'offer'].includes(j.stage)
  ).length;
  const interviewReadiness = Math.min(100, Math.round(avgInterview * 0.78 + Math.min(22, activeApps * 8)));

  const overall = Math.round(
    skillsMastery * 0.25 +
      roadmapVelocity * 0.2 +
      projectPortfolio * 0.2 +
      identityQuality * 0.15 +
      interviewReadiness * 0.2
  );

  const history = [...record.readinessHistory];
  if (history.length > 0) {
    history[history.length - 1] = { label: 'Now', score: overall };
  } else {
    history.push({ label: 'Now', score: overall });
  }

  const sortedByStrength = [...record.skills].sort((a, b) => b.level - a.level);
  const sortedByGap = [...record.skills]
    .map((s) => ({ skill: s.name, current: s.level, target: s.targetLevel, gap: s.targetLevel - s.level }))
    .filter((g) => g.gap > 0)
    .sort((a, b) => b.gap - a.gap);

  const tier: CareerDigitalTwin['readinessTier'] =
    overall >= 85
      ? 'Offer Competitive'
      : overall >= 70
      ? 'Interview Ready'
      : overall >= 50
      ? 'Emerging Builder'
      : 'Foundation';

  const nextMilestone =
    record.roadmap.find((m) => m.status === 'in_progress') ??
    record.roadmap.find((m) => m.status === 'pending');

  const completedTasksCount = record.dailyTasks.filter((t) => t.completed).length;
  const velocityBoost = 5 + completedTasksCount * 2;

  const jobs = record.jobs.map((job) => ({
    ...job,
    matchScore: computeSkillOverlapMatch(job.requiredSkills, record.skills),
  }));

  return {
    readiness: {
      overall,
      skillsMastery,
      roadmapVelocity,
      projectPortfolio,
      identityQuality,
      interviewReadiness,
      history,
    },
    digitalTwin: {
      archetype: `${record.profile.targetRole} Candidate`,
      readinessTier: tier,
      topStrengths: sortedByStrength.slice(0, 3).map((s) => `${s.name} (${s.level}%)`),
      criticalGaps: sortedByGap.slice(0, 3).map(({ skill, current, target }) => ({ skill, current, target })),
      verifiedProjectsCount: record.projects.filter((p) => p.status === 'completed' || Boolean(p.githubRepo)).length,
      activeApplicationsCount: activeApps,
      nextMilestoneTitle: nextMilestone ? nextMilestone.title : 'All current milestones completed',
      predictedReadinessIn4Weeks: Math.min(98, overall + velocityBoost),
      predictedReadinessIn8Weeks: Math.min(99, overall + velocityBoost * 2),
    },
    jobs,
  };
}

export function toWorkspaceData(record: StoredUserRecord): WorkspaceData {
  const { readiness, digitalTwin, jobs } = computeReadinessAndTwin(record);
  return {
    profile: record.profile,
    skills: record.skills,
    roadmap: [...record.roadmap].sort((a, b) => a.orderIndex - b.orderIndex),
    learningResources: record.learningResources,
    projects: record.projects,
    opportunities: record.opportunities,
    resume: record.resume,
    jobs,
    interviews: record.interviews,
    dailyTasks: record.dailyTasks,
    agentMessages: record.agentMessages,
    discovery: record.discovery,
    readiness,
    digitalTwin,
  };
}
