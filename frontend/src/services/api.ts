import axios from 'axios';
import type { 
  AnalysisResult, 
  ImprovementResponse, 
  PlagiarismResponse, 
  CompanyResponse, 
  ApiResponse,
  Company,
  Course
} from '@/types';

// API Base URL - Environment variable with local fallback
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Accept': 'application/json',
  },
  timeout: 30000, // Reduced to 30s; 60s is often too long for user UX
});

// Interceptor for debugging in development
if (import.meta.env.DEV) {
  api.interceptors.request.use((config) => {
    console.log(`🚀 SkillSage: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  });
}

/**
 * 1. Analyze Resume
 * Handles the initial PDF parsing and domain detection
 */
export const analyzeResume = async (file: File): Promise<ApiResponse<AnalysisResult>> => {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/api/analyze-resume', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    
    // Safety check: ensure we extract the nested 'data' if the backend wraps it
    const payload = (response.data as any).data || response.data;
    return { data: payload, status: 'success' };
  } catch (error: any) {
    return {
      error: error.response?.data?.message || error.response?.data?.detail || 'Failed to analyze resume',
      status: 'error',
    };
  }
};

/**
 * 2. Get Resume Improvements
 */
export const getResumeImprovements = async (
  file: File,
  domain?: string
): Promise<ApiResponse<ImprovementResponse>> => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    if (domain) formData.append('domain', domain);

    const response = await api.post('/api/improve-resume', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    
    const payload = (response.data as any).data || response.data;
    return { data: payload, status: 'success' };
  } catch (error: any) {
    return {
      error: error.response?.data?.detail || 'Failed to get suggestions',
      status: 'error',
    };
  }
};

/**
 * 3. Check Uniqueness
 */
export const checkUniqueness = async (file: File): Promise<ApiResponse<PlagiarismResponse>> => {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/api/check-plagiarism', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    
    const payload = (response.data as any).data || response.data;
    return { data: payload, status: 'success' };
  } catch (error: any) {
    return {
      error: error.response?.data?.detail || 'Failed to check uniqueness',
      status: 'error',
    };
  }
};

/**
 * 4. Get Companies by Domain
 * Enhanced Logo Cleaner for high-fidelity branding
 */
export const getCompaniesByDomain = async (
  domain: string,
  limit: number = 8
): Promise<ApiResponse<CompanyResponse>> => {
  try {
    const response = await api.get<CompanyResponse>(`/api/companies/${encodeURIComponent(domain)}`, {
      params: { limit },
    });
    
    const data = (response.data as any).data || response.data;

    if (data?.companies) {
      data.companies = data.companies.map((company: Company) => {
        // ENHANCED LOGIC: Cleans legal suffixes while preserving multi-word brands (e.g. "Google Cloud")
        const brandCleaned = company.name
          .toLowerCase()
          .replace(/\b(pvt|ltd|inc|india|solutions|technologies|limited|llc|corp|systems|private)\b\.?/gi, '')
          .trim();
        
        // Grab first word for Logo.dev search
        const queryName = brandCleaned.split(' ')[0];
        const logoUrl = `https://img.logo.dev/${queryName}.com?size=128&fallback=monogram`;

        return { ...company, logo: logoUrl };
      });
    }

    return { data, status: 'success' };
  } catch (error: any) {
    return {
      error: error.response?.data?.detail || 'Failed to fetch companies',
      status: 'error',
    };
  }
};

/**
 * 5. Get Recommended Courses
 */
export const getRecommendedCourses = async (
  domain: string,
  limit: number = 6
): Promise<ApiResponse<Course[]>> => {
  try {
    const response = await api.get('/api/courses/all', {
      params: { domain, limit },
    });
    
    const data = (response.data as any).data || response.data;
    const courses = Array.isArray(data) ? data : data.courses || [];
    
    return { data: courses, status: 'success' };
  } catch (error: any) {
    return {
      error: error.response?.data?.detail || 'Failed to fetch courses',
      status: 'error',
    };
  }
};

/**
 * 6. Health Check
 */
export const healthCheck = async (): Promise<ApiResponse<any>> => {
  try {
    const response = await api.get('/api/health');
    return { data: response.data, status: 'success' };
  } catch {
    return { error: 'Backend Offline', status: 'error' };
  }
};

export default api;