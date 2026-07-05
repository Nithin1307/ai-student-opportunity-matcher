// ==================== User Types ====================
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  profileStrength: number;
  aiMatchScore: number;
  createdAt: string;
  preferences: UserPreferences;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  notifications: NotificationPreferences;
  privacy: PrivacySettings;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  newOpportunities: boolean;
  deadlineReminders: boolean;
  profileUpdates: boolean;
  weeklyDigest: boolean;
}

export interface PrivacySettings {
  profileVisibility: 'public' | 'private' | 'connections';
  showEmail: boolean;
  showPhone: boolean;
  dataSharing: boolean;
}

// ==================== Profile Types ====================
export interface StudentProfile {
  id: string;
  userId: string;
  skills: Skill[];
  interests: string[];
  education: Education[];
  certifications: Certification[];
  projects: Project[];
  languages: Language[];
  experience: Experience[];
  preferredCareerDomain: string[];
  preferredLocation: string[];
  graduationYear: number;
  resumeUrl?: string;
  aiSummary?: string;
  updatedAt?: string;
}

export interface Skill {
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  category: string;
}

export interface Education {
  institution: string;
  degree: string;
  field: string;
  startYear: number;
  endYear?: number;
  gpa?: number;
}

export interface Certification {
  name: string;
  issuer: string;
  date: string;
  url?: string;
}

export interface Project {
  title: string;
  description: string;
  technologies: string[];
  url?: string;
  githubUrl?: string;
  startDate: string;
  endDate?: string;
}

export interface Experience {
  company: string;
  role: string;
  duration: string;
  description?: string;
}

export interface Language {
  name: string;
  proficiency: 'basic' | 'conversational' | 'fluent' | 'native';
}

// ==================== Opportunity Types ====================
export type OpportunityCategory = 
  | 'internship'
  | 'research'
  | 'scholarship'
  | 'hackathon'
  | 'fellowship'
  | 'competition';

export interface Opportunity {
  id: string;
  title: string;
  organization: string;
  organizationLogo?: string;
  category: OpportunityCategory;
  description: string;
  skillsRequired: string[];
  eligibility: string;
  deadline: string;
  duration: string;
  stipend?: string;
  location: string;
  remote: boolean;
  tags: string[];
  applyUrl: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  status: 'active' | 'closing-soon' | 'expired' | 'new' | 'trending';
  createdAt?: string;
  updatedAt?: string;
  views?: number;
  applications?: number;
}

// ==================== Recommendation Types ====================
export interface Recommendation {
  id: string;
  opportunity: Opportunity;
  matchScore: MatchScore;
  aiExplanation: string;
  matchingSkills: string[];
  relevantProjects: string[];
  missingSkills: string[];
  preparationSuggestions: string[];
  saved: boolean;
  applied: boolean;
}

export interface MatchScore {
  overall: number;
  skills: number;
  projects: number;
  interests: number;
  education: number;
  experience: number;
}

// ==================== Skill Gap Types ====================
export interface SkillGapAnalysis {
  id: string;
  userId: string;
  currentMatchScore: number;
  missingSkills: SkillGap[];
  recommendedCourses: Course[];
  suggestedProjects: ProjectSuggestion[];
  estimatedLearningTime: string;
  difficultyLevel: 'beginner' | 'intermediate' | 'advanced';
  roadmap: RoadmapStep[];
  generatedAt: string;
}

export interface SkillGap {
  skill: string;
  importance: 'critical' | 'recommended' | 'nice-to-have';
  currentLevel: string;
  requiredLevel: string;
}

export interface Course {
  title: string;
  platform: string;
  url: string;
  duration: string;
  difficulty: string;
  rating: number;
  price: string;
}

export interface ProjectSuggestion {
  title: string;
  description: string;
  technologies: string[];
  difficulty: string;
  estimatedTime: string;
  learningOutcomes: string[];
}

export interface RoadmapStep {
  step: number;
  title: string;
  description: string;
  duration: string;
  resources: string[];
  milestone: string;
}

// ==================== Notification Types ====================
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string;
}

export type NotificationType = 
  | 'new-opportunity'
  | 'deadline-reminder'
  | 'profile-update'
  | 'resume-analyzed'
  | 'match-update'
  | 'system';

// ==================== Dashboard Types ====================
export interface DashboardStats {
  profileStrength: number;
  aiMatchScore: number;
  newOpportunities: number;
  deadlinesThisWeek: number;
  savedOpportunities: number;
  appliedOpportunities: number;
  recentRecommendations: Recommendation[];
  upcomingDeadlines: Opportunity[];
}