export type ModuleId =
  | 'dashboard'
  | 'discover'
  | 'roadmap'
  | 'learn'
  | 'build'
  | 'opportunities'
  | 'identity'
  | 'jobs'
  | 'agent';

export interface StudentProfile {
  id: string;
  email: string;
  name: string;
  college: string;
  branch: string;
  year: string;
  targetRole: string;
  careerInterests: string[];
  goals: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  avatarUrl: string;
  createdAt: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: 'Core CS' | 'AI & Data' | 'Full-Stack' | 'Cloud & Infra' | 'Soft Skills';
  level: number;
  targetLevel: number;
  lastPracticed: string;
}

export interface RoadmapMilestone {
  id: string;
  phase: string;
  horizon: 'daily' | 'weekly' | 'monthly';
  title: string;
  description: string;
  skillTag: string;
  status: 'pending' | 'in_progress' | 'completed';
  estimatedHours: number;
  orderIndex: number;
}

export interface ProjectStep {
  id: string;
  title: string;
  done: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  summary: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  techStack: string[];
  steps: ProjectStep[];
  githubRepo: string;
  liveUrl: string;
  imageUrl?: string;
  status: 'idea' | 'building' | 'completed';
  addedToResume: boolean;
}

export interface OpportunityItem {
  id: string;
  title: string;
  type: 'Hackathon' | 'Workshop' | 'Open Source' | 'Scholarship';
  organizer: string;
  deadline: string;
  mode: 'Remote' | 'Hybrid' | 'In-Person';
  matchScore: number;
  tags: string[];
  url: string;
  status: 'recommended' | 'saved' | 'applied';
  description: string;
}

export interface ResumeExperience {
  id: string;
  role: string;
  organization: string;
  period: string;
  highlights: string[];
}

export interface ResumeData {
  headline: string;
  summary: string;
  education: string;
  experience: ResumeExperience[];
  projectHighlights: string[];
  certifications: string[];
  linkedinHeadline: string;
  linkedinAbout: string;
  portfolioTagline: string;
  portfolioBio: string;
  aiScore: number;
  aiFeedback: string[];
  lastAnalyzedAt: string | null;
}

export interface JobOpportunity {
  id: string;
  company: string;
  role: string;
  location: string;
  type: 'Internship' | 'Full-Time';
  compensation: string;
  requiredSkills: string[];
  matchScore: number;
  stage: 'recommended' | 'saved' | 'applied' | 'interview' | 'offer';
  notes: string;
  appliedAt: string | null;
}

export interface InterviewQuestionEval {
  question: string;
  answer: string;
  score: number;
  feedback: string;
}

export interface InterviewSession {
  id: string;
  role: string;
  company: string;
  difficulty: 'Standard' | 'Rigorous';
  questions: InterviewQuestionEval[];
  overallScore: number;
  summaryFeedback: string;
  createdAt: string;
}

export interface DailyTask {
  id: string;
  date: string;
  title: string;
  moduleTarget: ModuleId;
  rationale: string;
  impactPoints: number;
  completed: boolean;
}

export interface AgentAction {
  label: string;
  moduleTarget: ModuleId;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  suggestedAction?: AgentAction;
  createdAt: string;
}

export interface CareerPathRecommendation {
  title: string;
  matchScore: number;
  salaryBand: string;
  demandTrend: string;
  whyItFits: string;
  strengthsMatched: string[];
  skillGaps: string[];
  firstStep: string;
}

export interface DiscoveryAssessment {
  recommendedPaths: CareerPathRecommendation[];
  strengthsSummary: string;
  growthAreas: string[];
  trendingCareers: Array<{
    title: string;
    growthRate: string;
    focusArea: string;
  }>;
  updatedAt: string;
}

export interface ReadinessBreakdown {
  overall: number;
  skillsMastery: number;
  roadmapVelocity: number;
  projectPortfolio: number;
  identityQuality: number;
  interviewReadiness: number;
  history: Array<{
    label: string;
    score: number;
  }>;
}

export interface CareerDigitalTwin {
  archetype: string;
  readinessTier: 'Foundation' | 'Emerging Builder' | 'Interview Ready' | 'Offer Competitive';
  topStrengths: string[];
  criticalGaps: Array<{
    skill: string;
    current: number;
    target: number;
  }>;
  verifiedProjectsCount: number;
  activeApplicationsCount: number;
  nextMilestoneTitle: string;
  predictedReadinessIn4Weeks: number;
  predictedReadinessIn8Weeks: number;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  skillTag: string;
  format: 'Course' | 'Interactive Lab' | 'Documentation' | 'Practice Set';
  duration: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  completed: boolean;
}

export interface WorkspaceData {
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
  readiness: ReadinessBreakdown;
  digitalTwin: CareerDigitalTwin;
}
