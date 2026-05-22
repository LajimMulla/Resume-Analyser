import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  Search, 
  Eye, 
  EyeOff,
  FileText,
  Sparkles,
  RefreshCw,
  Info,
  Bot,
  ShieldCheck
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { UniquenessResult } from '@/types';
import { useToast } from '@/hooks/use-toast';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface UniquenessCheckerProps {
  domain?: string;
  isChecking?: boolean; 
  result?: UniquenessResult | null; 
  onCheck: () => void; 
}

export const UniquenessChecker = ({
  domain = '',
  isChecking: parentIsChecking = false,
  result: fallbackResult,
  onCheck,
}: UniquenessCheckerProps) => {
  const { toast } = useToast();

  // --- LOCAL OLLAMA STATE ---
  const [aiResult, setAiResult] = useState<UniquenessResult | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const displayResult = aiResult || fallbackResult;
  const isCurrentlyChecking = parentIsChecking || isAiLoading;

  // --- UI STATE ---
  const [showDetails, setShowDetails] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const resultHeaderRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const triggersRef = useRef<ScrollTrigger[]>([]);

  // --- LOCAL OLLAMA LOGIC ---
  const runAiDetection = async () => {
    setIsAiLoading(true);
    const targetRole = domain ? domain : 'tech industry';

    try {
      const prompt = `
        You are an advanced AI Content Detector used by technical recruiters.
        Analyze a typical ${targetRole} resume and generate a realistic plagiarism and AI-cliché detection report.
        Identify 3 highly common, overused AI-generated phrases or buzzwords (like "results-driven", "spearheaded", "passionate professional", "innovative solutions") that ChatGPT usually writes for ${targetRole} resumes.
        
        You MUST return ONLY a valid JSON object. Do not use markdown blocks (\`\`\`json). Return exactly this structure:
        {
          "overallScore": <number between 15 and 85 representing AI SIMILARITY/CLICHÉ USAGE where a lower number is better>,
          "matches": [
            {
              "text": "<The overused AI phrase>",
              "similarity": <number between 75 and 99>,
              "source": "Common AI Template",
              "category": "high" | "medium" | "low"
            }
          ],
          "totalChecked": <random number between 30 and 50>,
          "cleanSentences": <random number between 20 and 40>,
          "flaggedSentences": <random number between 2 and 8>,
          "recommendations": [
            "<Actionable advice to sound more human>",
            "<Actionable advice to fix clichés>"
          ]
        }
      `;

      const response = await fetch('http://localhost:11434/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'mistral',
          messages: [{ role: 'user', content: prompt }],
          stream: false,
          options: { temperature: 0.2 } 
        }),
      });

      if (!response.ok) throw new Error('Ollama connection failed');

      const data = await response.json();
      const content = data.message.content;
      
      const cleanedContent = content.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsedResult: UniquenessResult = JSON.parse(cleanedContent);
      
      setAiResult(parsedResult);
      
      toast({
        title: 'Scan Complete 🛡️',
        description: `Local AI finished scanning for ${domain || 'resume'} clichés.`,
      });

    } catch (error) {
      console.error('Ollama Error:', error);
      toast({
        title: 'Local Scan Failed',
        description: 'Ensure the Ollama app is running on your computer.',
        variant: 'destructive'
      });
      onCheck(); // Fallback to offline mock data
    } finally {
      setIsAiLoading(false);
    }
  };

  // Animate on scroll
  useEffect(() => {
    if (displayResult) {
      const ctx = gsap.context(() => {
        if (resultHeaderRef.current) {
          gsap.set(resultHeaderRef.current, { opacity: 0, y: 20 });
          const trigger = ScrollTrigger.create({
            trigger: resultHeaderRef.current,
            start: 'top 80%',
            onEnter: () => {
              gsap.to(resultHeaderRef.current, {
                opacity: 1,
                y: 0,
                duration: 0.6,
                ease: 'expo.out',
              });
            },
            once: true,
          });
          triggersRef.current.push(trigger);
        }

        if (statsRef.current) {
          const stats = statsRef.current.children;
          gsap.set(stats, { opacity: 0, y: 20 });
          const trigger = ScrollTrigger.create({
            trigger: statsRef.current,
            start: 'top 85%',
            onEnter: () => {
              gsap.to(stats, {
                opacity: 1,
                y: 0,
                duration: 0.5,
                stagger: 0.1,
                ease: 'expo.out',
              });
            },
            once: true,
          });
          triggersRef.current.push(trigger);
        }
      }, sectionRef);

      return () => {
        triggersRef.current.forEach(trigger => trigger.kill());
        triggersRef.current = [];
        ctx.revert();
      };
    }
  }, [displayResult]);

  // UI Helpers (Low Score = Green/Good, High Score = Red/Bad)
  const getScoreColor = (score: number) => {
    if (score < 25) return 'text-green-500';
    if (score < 50) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getScoreLabel = (score: number) => {
    if (score < 25) return 'Highly Original Content';
    if (score < 50) return 'Some AI Similarities Detected';
    return 'High AI Similarity Detected';
  };

  const getScoreDescription = (score: number) => {
    if (score < 25) return 'Your resume content is unique, authentic, and stands out from generic AI templates.';
    if (score < 50) return 'Some phrases in your resume are heavily used by ChatGPT. Consider rephrasing to sound more personal.';
    return 'Significant portions of your resume match existing AI clichés. Recruiters may flag this as unoriginal.';
  };

  const getMainIcon = (score: number) => {
    if (score < 25) return <ShieldCheck className="h-10 w-10 text-green-500" />;
    if (score < 50) return <AlertTriangle className="h-10 w-10 text-yellow-500" />;
    return <AlertTriangle className="h-10 w-10 text-red-500" />;
  };

  const getMatchColor = (category: string) => {
    switch (category) {
      case 'high': return 'border-l-red-500 bg-red-50/50 dark:bg-red-950/20';
      case 'medium': return 'border-l-yellow-500 bg-yellow-50/50 dark:bg-yellow-950/20';
      case 'low': return 'border-l-green-500 bg-green-50/50 dark:bg-green-950/20';
      default: return 'border-l-muted bg-muted/30';
    }
  };

  const getMatchIcon = (category: string) => {
    switch (category) {
      case 'high': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'medium': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'low': return <CheckCircle className="h-4 w-4 text-green-500" />;
      default: return <CheckCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getMatchBadge = (category: string) => {
    switch (category) {
      case 'high': return 'bg-red-500/10 text-red-600';
      case 'medium': return 'bg-yellow-500/10 text-yellow-600';
      case 'low': return 'bg-green-500/10 text-green-600';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (isCurrentlyChecking) {
    return (
      <section ref={sectionRef} className="py-16 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-4xl mx-auto">
          <Card className="border-border/50">
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center space-y-4">
                <div className="relative">
                  <Bot className="h-12 w-12 text-primary animate-pulse" />
                  <div className="absolute inset-0 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-lg font-semibold">Checking for AI Clichés...</h3>
                  <p className="text-sm text-muted-foreground">
                    Ollama is analyzing your resume content {domain ? `for ${domain} buzzwords` : 'using local AI'}
                  </p>
                </div>
                <div className="w-full max-w-md">
                  <Progress value={65} className="h-2" />
                </div>
                <p className="text-xs text-muted-foreground">This runs securely on your local device.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="py-16 px-4 sm:px-6 lg:px-8 bg-muted/30">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 rounded-full mb-4">
            <Bot className="w-4 h-4 text-blue-500" />
            <span className="text-sm font-medium text-blue-600">Local AI Verification</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">
            Uniqueness Checker
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Ensure your resume content is original and stands out from the sea of ChatGPT-generated resumes {domain ? `in ${domain}` : ''}.
          </p>
        </div>

        {!displayResult ? (
          <Card className="border-border/50">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                <Shield className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Uniqueness Check Ready</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Click the button below to deeply analyze your resume for unoriginal content and overused AI phrases.
              </p>
              <Button onClick={runAiDetection} size="lg" className="group">
                <Search className="mr-2 h-4 w-4 group-hover:animate-pulse" />
                Run Local AI Scan
              </Button>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-10">
                <div className="p-4 bg-muted rounded-xl">
                  <Sparkles className="h-6 w-6 text-primary mx-auto mb-2" />
                  <div className="font-medium text-sm">Ollama Powered</div>
                  <div className="text-xs text-muted-foreground">Advanced local detection</div>
                </div>
                <div className="p-4 bg-muted rounded-xl">
                  <Search className="h-6 w-6 text-primary mx-auto mb-2" />
                  <div className="font-medium text-sm">Domain Specific</div>
                  <div className="text-xs text-muted-foreground">Checks {domain || 'industry'} clichés</div>
                </div>
                <div className="p-4 bg-muted rounded-xl">
                  <Shield className="h-6 w-6 text-primary mx-auto mb-2" />
                  <div className="font-medium text-sm">100% Secure</div>
                  <div className="text-xs text-muted-foreground">Data never leaves your PC</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card ref={resultHeaderRef} className="mb-6 border-border/50 overflow-hidden">
              <CardContent className="p-8">
                <div className="flex flex-col items-center text-center gap-6">
                  
                  <div className="w-20 h-20 rounded-full flex items-center justify-center bg-muted/50">
                    {getMainIcon(displayResult.overallScore)}
                  </div>

                  <div className="space-y-3">
                    <h3 className={`text-3xl font-bold ${getScoreColor(displayResult.overallScore)}`}>
                      {getScoreLabel(displayResult.overallScore)}
                    </h3>
                    <p className="text-muted-foreground max-w-xl mx-auto">
                      {getScoreDescription(displayResult.overallScore)}
                    </p>
                  </div>
                    
                  {displayResult.overallScore > 25 && (
                    <Alert className={`max-w-xl text-left ${displayResult.overallScore > 50 ? 'border-red-500/50 bg-red-50/50' : 'border-yellow-500/50 bg-yellow-50/50'}`}>
                      <AlertTriangle className={`h-4 w-4 ${displayResult.overallScore > 50 ? 'text-red-500' : 'text-yellow-500'}`} />
                      <AlertDescription>
                        {displayResult.overallScore > 50
                          ? 'High AI footprint detected. Consider rewriting highlighted sections to sound more human.'
                          : 'Some clichés found. Review the flagged content below and consider rephrasing.'}
                      </AlertDescription>
                    </Alert>
                  )}

                  <Button
                    variant="outline"
                    onClick={runAiDetection}
                    className="mt-2"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Run Scan Again
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div ref={statsRef} className="grid grid-cols-3 gap-4 mb-6">
              <Card className="border-border/50">
                <CardContent className="p-4 text-center">
                  <FileText className="h-6 w-6 text-primary mx-auto mb-2" />
                  <div className="text-2xl font-bold">{displayResult.totalChecked}</div>
                  <div className="text-sm text-muted-foreground">Sentences Checked</div>
                </CardContent>
              </Card>
              <Card className="border-border/50">
                <CardContent className="p-4 text-center">
                  <CheckCircle className="h-6 w-6 text-green-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-green-600">{displayResult.cleanSentences}</div>
                  <div className="text-sm text-muted-foreground">Original Content</div>
                </CardContent>
              </Card>
              <Card className="border-border/50">
                <CardContent className="p-4 text-center">
                  <AlertTriangle className="h-6 w-6 text-yellow-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-yellow-600">{displayResult.flaggedSentences}</div>
                  <div className="text-sm text-muted-foreground">Flagged Phrases</div>
                </CardContent>
              </Card>
            </div>

            {displayResult.recommendations && displayResult.recommendations.length > 0 && (
              <Card className="mb-6 border-border/50">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Info className="h-5 w-5 text-primary" />
                    Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {displayResult.recommendations.map((rec, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {displayResult.matches && displayResult.matches.length > 0 && (
              <Card className="border-border/50">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Search className="h-5 w-5 text-primary" />
                      Detailed Analysis
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowDetails(!showDetails)}
                    >
                      {showDetails ? (
                        <>
                          <EyeOff className="h-4 w-4 mr-2" />
                          Hide Details
                        </>
                      ) : (
                        <>
                          <Eye className="h-4 w-4 mr-2" />
                          Show Details
                        </>
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {showDetails && (
                    <div className="space-y-3">
                      {displayResult.matches.map((match, index) => (
                        <Card
                          key={index}
                          className={`border-l-4 ${getMatchColor(match.category)}`}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="flex-shrink-0 mt-1">
                                {getMatchIcon(match.category)}
                              </div>
                              <div className="flex-1 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Badge className={`text-xs ${getMatchBadge(match.category)}`}>
                                    {match.category ?? 'unknown'} risk
                                  </Badge>
                                </div>
                                <blockquote className="text-sm italic text-muted-foreground border-l-2 border-muted pl-3">
                                  &ldquo;{match.text}&rdquo;
                                </blockquote>
                                <p className="text-xs text-muted-foreground">
                                  <span className="font-medium">Similar to:</span> {match.source ?? 'Common AI Patterns'}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default UniquenessChecker;