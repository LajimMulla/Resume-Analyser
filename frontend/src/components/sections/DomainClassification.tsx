import { useEffect, useRef, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Target, Sparkles, BrainCircuit, CheckCircle2, Code2 } from 'lucide-react';
import type { AnalysisResult } from '@/types';
import gsap from 'gsap';

interface ExtendedAnalysisResult extends Omit<AnalysisResult, 'skills'> {
  skills?: string[] | { name: string; score?: number }[];
  error?: string;
}

interface DomainClassificationProps {
  result: ExtendedAnalysisResult | null;
  isLoading?: boolean;
}

export default function DomainClassification({ result, isLoading = false }: DomainClassificationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const skillsRef = useRef<HTMLDivElement>(null);

  // --- UPDATED LOGIC: Accurate Domain and Skill Mapping ---
  const displaySkills = useMemo(() => {
    if (result?.skills && result.skills.length > 0) {
      return result.skills.map((skill) => {
        if (typeof skill === 'string') {
          return { name: skill };
        }
        return skill;
      });
    }
    return [];
  }, [result]);

  useEffect(() => {
    if (!isLoading && result?.domain && result.domain !== "Unknown" && containerRef.current) {
      const ctx = gsap.context(() => {
        gsap.fromTo(containerRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 });
        if (skillsRef.current && skillsRef.current.children.length > 0) {
          gsap.fromTo(skillsRef.current.children, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, stagger: 0.08, delay: 0.2 });
        }
      }, containerRef);
      return () => ctx.revert();
    }
  }, [result, isLoading]);

  if (isLoading) {
    return (
      <section className="py-12 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <BrainCircuit className="w-16 h-16 text-primary animate-pulse mx-auto" />
          <h3 className="text-xl font-semibold">Generating ML Insights...</h3>
        </div>
      </section>
    );
  }

  if (!result || !result.domain || result.domain === "Unknown" || result.error) {
    return null;
  }

  return (
    <section className="py-12 px-4 sm:px-6 lg:px-8" ref={containerRef}>
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full mb-4">
            <Target className="w-4 h-4 text-primary" />
            <span className="text-xs font-bold text-primary uppercase tracking-widest">Analysis Result</span>
          </div>
          <h2 className="text-3xl font-bold text-foreground">Domain Classification</h2>
        </div>

        <Card className="border-border/50 shadow-2xl bg-card/40 backdrop-blur-xl">
          <CardContent className="p-8 md:p-10">
            <div className="flex flex-col items-center text-center space-y-6">
              <div className="space-y-1">
                {/* Updated Subtitle to reflect skill-based logic */}
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-[0.2em]">Max Skill Density Match</p>
                <div className="flex items-center justify-center gap-3">
                  <h3 className="text-4xl md:text-6xl font-black text-foreground uppercase tracking-tight">
                    {result.domain}
                  </h3>
                  <Sparkles className="w-8 h-8 text-yellow-500 animate-pulse hidden sm:block" />
                </div>
              </div>
              
              <div className="flex gap-3">
                <Badge className="bg-green-500/10 text-green-600 border-green-500/20 px-3 py-1">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Profile Verified
                </Badge>
                <Badge variant="outline" className="px-3 py-1">
                  <Code2 className="w-3.5 h-3.5 mr-1.5 text-primary" /> {displaySkills.length} Detected Skills
                </Badge>
              </div>
            </div>

            <div className="mt-12 pt-8 border-t border-border/50">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-6 flex items-center justify-center sm:justify-start gap-2">
                <BrainCircuit className="w-4 h-4 text-primary" />
                Identified Skills for {result.domain}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" ref={skillsRef}>
                {displaySkills.map((skill, idx) => (
                  <div 
                    key={idx} 
                    className="flex items-center gap-3 p-4 rounded-2xl bg-muted/20 border border-border/50 hover:bg-muted/30 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    <span className="font-semibold text-sm text-foreground">{skill.name}</span>
                  </div>
                ))}
              </div>
              
              {/* Optional footer note explaining the accuracy logic */}
              <p className="mt-8 text-center sm:text-left text-[10px] text-muted-foreground italic">
                Classification is determined by the highest concentration of technical keywords parsed from your document.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}