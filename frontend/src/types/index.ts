// ==============================================================================
// SkillSage AI - Type Definitions
// ==============================================================================

// --- Analysis Types ---
export interface AnalysisResult {
  domain: string;
  confidence: number;
  skills: string[];
  contact_info?: Record<string, string>;
  readability?: ReadabilityScore;
  processing_time?: number;
  
  /** * FIX FOR ts(2339): These optional fields allow the frontend to 
   * handle errors and metadata sent from models.py 
   */
  error?: string;         
  model_used?: boolean;   
}

export interface ReadabilityScore {
  score: number;
  grade_level: string;
  suggestions: string[];
}

// --- Company Types ---
export interface Company {
  name: string;
  logo: string;
  website: string;
  location: string;
  size: string;
  description: string;
  openRoles: number;
  remoteFriendly?: boolean;
  rating?: number;
}

export interface CompanyResponse {
  companies: Company[];
  total_count: number;
  domain: string;
}

// --- Course Types ---
export interface Course {
  id: string;
  title: string;
  platform: string;
  duration: string;
  // 'Mixed Levels' added to support Udemy data
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Mixed Levels'; 
  link: string;
  rating?: number;
  students?: string;
  image?: string;
  price?: string;
  certificate?: boolean;
}

export interface CoursesResponse {
  free: Course[];
  paid: Course[];
}

// --- Resume Improvement Types ---
export interface ImprovementSuggestion {
  category: 'skills' | 'experience' | 'format' | 'keywords';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  suggestion: string;
  impact: string;
}

export interface ImprovementResponse {
  overall_score: number;
  suggestions: ImprovementSuggestion[];
  categories_analyzed: string[];
}

// --- Uniqueness & Plagiarism Types ---
export interface UniquenessMatch {
  text: string;
  similarity: number;
  source: string;
  category: 'high' | 'medium' | 'low';
}

export interface UniquenessResult {
  overallScore: number;
  matches: UniquenessMatch[];
  totalChecked: number;
  cleanSentences: number;
  flaggedSentences: number;
  recommendations?: string[];
}

export interface PlagiarismResponse {
  overall_score: number;
  matches: UniquenessMatch[];
  total_matches: number;
  recommendations: string[];
}

// --- API Wrapper Type ---
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
  status: 'success' | 'error';
}

// --- Domain Types ---
// Matches the Weighted Skill Matrix in models.py
export type Domain = 
  | 'Linux Administrator'
  | 'Mobile Developer'
  | 'Software Engineering'
  | 'Data Science'
  | 'Frontend'
  | 'Backend'
  | 'Unknown' // Used for invalid documents
  | 'Design'
  | 'Operations';

// --- Navigation & UI Types ---
export interface NavItem {
  label: string;
  href: string;
  icon?: string;
}

export interface DashboardStats {
  resumesAnalyzed: number;
  accuracy: number;
  companies: number;
  satisfaction: number;
}