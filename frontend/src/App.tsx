import { useState, useRef, useCallback } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { AlertCircle, RefreshCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

// --- Section Components ---
import Navbar from '@/components/Navbar';
import Hero from '@/components/sections/Hero';
import FileUpload from '@/components/sections/FileUpload';
import DomainClassification from '@/components/sections/DomainClassification';
import CompanySuggestions from '@/components/sections/CompanySuggestions';
import RecommendedCourses from '@/components/sections/RecommendedCourses';
import ResumeImprovement from '@/components/sections/ResumeImprovement';
import UniquenessChecker from '@/components/sections/UniquenessChecker';
import CareerChatbot from '@/components/sections/CareerChatbot';
import Footer from '@/components/sections/Footer';

// --- Types ---
import type { AnalysisResult, ImprovementSuggestion, UniquenessResult, Company } from '@/types';

// --- Data & API ---
import { mockCompanies, mockImprovements, mockUniquenessResult } from '@/data/mockData';
import { 
  analyzeResume, 
  getResumeImprovements, 
  checkUniqueness, 
  getCompaniesByDomain 
} from '@/services/api';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: false },
  },
});

function App() {
  const { toast } = useToast();
  const uploadSectionRef = useRef<HTMLDivElement>(null);

  // --- STATE MANAGEMENT ---
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(false);
  
  const [improvementSuggestions, setImprovementSuggestions] = useState<ImprovementSuggestion[]>([]);
  const [isGeneratingImprovements, setIsGeneratingImprovements] = useState(false);
  
  const [uniquenessResult, setUniquenessResult] = useState<UniquenessResult | null>(null);
  const [isCheckingUniqueness, setIsCheckingUniqueness] = useState(false);

  // --- HELPERS ---
  const scrollToUpload = useCallback(() => {
    uploadSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const resetProjectState = () => {
    setAnalysisResult(null);
    setAnalysisError(null);
    setCompanies([]);
    setImprovementSuggestions([]);
    setUniquenessResult(null);
  };

  // --- 1. FETCH COMPANIES ---
  const fetchCompanies = async (domain: string) => {
    if (!domain || domain === "Unknown") return;

    setIsLoadingCompanies(true);
    try {
      const response = await getCompaniesByDomain(domain, 8);
      const fetched = response.data?.companies ?? [];

      if (response.status === 'success' && fetched.length > 0) {
        setCompanies(fetched);
      } else {
        const fallback = mockCompanies[domain] || mockCompanies['Software Engineering'];
        setCompanies(fallback.slice(0, 8));
      }
    } catch (error) {
      const fallback = mockCompanies[domain] || mockCompanies['Software Engineering'];
      setCompanies(fallback.slice(0, 8));
    } finally {
      setIsLoadingCompanies(false);
    }
  };

  // --- 2. MAIN ANALYSIS HANDLER (Strict Validation Gate) ---
  const handleFileUpload = async (file: File) => {
    setUploadedFile(file);
    setIsAnalyzing(true);
    resetProjectState();

    try {
      const response = await analyzeResume(file);

      if (response.status === 'success' && response.data) {
        const result = response.data;

        // --- THE GATEKEEPER ---
        // If domain is Unknown, it's not a valid technical resume
        if (result.domain === "Unknown" || result.error) {
          setAnalysisResult(null); // Explicitly hide classification card
          setAnalysisError(result.error || "Failed to analyze resume: Non-technical document.");
          
          toast({
            title: "Access Denied",
            description: "Please upload a valid technical resume document.",
            variant: "destructive"
          });
        } else {
          // Success: Show classification and fetch data
          setAnalysisResult(result);
          setAnalysisError(null);
          
          // Call fetch directly to avoid state race condition
          fetchCompanies(result.domain);

          toast({
            title: 'Profile Recognized',
            description: `Professional Domain: ${result.domain}`,
          });
        }
      }
    } catch (error) {
      setAnalysisError("Backend server connection failed. Please ensure Python API is running.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // --- 3. IMPROVEMENT HANDLER ---
  const handleGenerateImprovements = async () => {
    if (!uploadedFile || !analysisResult) return;
    setIsGeneratingImprovements(true);
    try {
      const response = await getResumeImprovements(uploadedFile, analysisResult.domain);
      if (response.status === 'success' && response.data) {
        setImprovementSuggestions(response.data.suggestions);
      } else { throw new Error(); }
    } catch (error) {
      setImprovementSuggestions(mockImprovements);
    } finally {
      setIsGeneratingImprovements(false);
    }
  };

  // --- 4. UNIQUENESS HANDLER ---
  const handleUniquenessCheck = async () => {
    if (!uploadedFile || !analysisResult) return;
    setIsCheckingUniqueness(true);
    try {
      const response = await checkUniqueness(uploadedFile);
      if (response.status === 'success' && response.data) {
        const totalMatches = response.data.total_matches || 0;
        setUniquenessResult({
          overallScore: response.data.overall_score,
          matches: response.data.matches,
          totalChecked: 50,
          cleanSentences: Math.max(0, 50 - totalMatches),
          flaggedSentences: totalMatches,
          recommendations: response.data.recommendations
        });
      } else { throw new Error(); }
    } catch (error) {
      setUniquenessResult(mockUniquenessResult);
    } finally {
      setIsCheckingUniqueness(false);
    }
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        
        <div className="min-h-screen bg-background">
          <Navbar onScrollToUpload={scrollToUpload} />
          <Hero onScrollToUpload={scrollToUpload} />
          
          <main className="pb-24">
            {/* FILE UPLOAD SECTION */}
            <div ref={uploadSectionRef} id="upload" className="scroll-mt-20">
              <FileUpload onFileUpload={handleFileUpload} isUploading={isAnalyzing} />
            </div>
            
            {/* STRICT ERROR DISPLAY (Shows for non-technical documents) */}
            {analysisError && (
              <div className="max-w-4xl mx-auto mt-10 p-10 border-2 border-dashed border-destructive/30 bg-destructive/5 rounded-3xl text-center">
                <AlertCircle className="w-16 h-16 text-destructive mx-auto mb-4" />
                <h3 className="text-2xl font-bold">Analysis Error</h3>
                <p className="text-muted-foreground mt-2">{analysisError}</p>
                <Button variant="outline" className="mt-6 gap-2" onClick={() => window.location.reload()}>
                  <RefreshCcw className="w-4 h-4" /> Restart Engine
                </Button>
              </div>
            )}

            {/* DOMAIN CLASSIFICATION CARD (Only shows for valid resumes) */}
            <div id="analysis">
              <DomainClassification result={analysisResult} isLoading={isAnalyzing} />
            </div>
            
            {/* EXTENDED SECTIONS (Hidden if domain is Unknown) */}
            {analysisResult && analysisResult.domain !== "Unknown" && (
              <div className="space-y-24 mt-12">
                <div id="companies">
                  <CompanySuggestions
                    domain={analysisResult.domain}
                    companies={companies}
                    isLoading={isLoadingCompanies}
                  />
                </div>
                
                <div id="courses">
                  <RecommendedCourses domain={analysisResult.domain} />
                </div>
                
                <div id="improvements">
                  <ResumeImprovement
                    domain={analysisResult.domain}
                    suggestions={improvementSuggestions}
                    isLoading={isGeneratingImprovements}
                    onGenerateSuggestions={handleGenerateImprovements}
                  />
                </div>
                
                <div id="uniqueness">
                  <UniquenessChecker
                    domain={analysisResult.domain}
                    isChecking={isCheckingUniqueness}
                    result={uniquenessResult}
                    onCheck={handleUniquenessCheck}
                  />
                </div>
              </div>
            )}

            <CareerChatbot />
          </main>
          
          <Footer />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;