import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Building, 
  ExternalLink, 
  MapPin, 
  Users, 
  Star, 
  TrendingUp, 
  Globe,
  Briefcase
} from 'lucide-react';
import type { Company } from '@/types';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface CompanySuggestionsProps {
  domain: string;
  companies: Company[];
  isLoading?: boolean;
}

const CompanyCard = ({ company }: { company: any }) => {
  const [imageError, setImageError] = useState(false);

  const name = company.name || "Leading Company";
  const location = company.location || "India";
  const role = company.role || "Technical Specialist";
  const applyUrl = company.link || `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(name)}`;
  
  const rating = (Math.random() * (4.9 - 4.0) + 4.0).toFixed(1);
  const size = "5000+ Employees";
  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0D8ABC&color=fff&bold=true`;

  return (
    <Card
      className="group card-hover border-border/50 overflow-hidden bg-gradient-to-br from-card to-card/50 flex flex-col h-full"
      style={{ transformStyle: 'preserve-3d' }}
    >
      <CardContent className="p-5 space-y-4 flex flex-col flex-grow">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-xl font-bold text-primary flex-shrink-0 overflow-hidden shadow-sm border border-primary/10">
            <img 
              src={imageError ? fallbackAvatar : `https://logo.clearbit.com/${name.split(' ')[0]}.com`} 
              alt={name}
              className="w-full h-full object-contain p-1.5 transition-transform group-hover:scale-110"
              onError={() => setImageError(true)} 
            />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
              {name}
            </h4>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
              <MapPin className="h-3 w-3" />
              <span className="truncate">{location}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
          <span className="text-sm font-medium">{rating}</span>
          <span className="text-xs text-muted-foreground">/5</span>
        </div>

        <p className="text-sm font-medium text-foreground line-clamp-2">
          Hiring for: <span className="text-primary font-normal">{role}</span>
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          <Badge variant="outline" className="text-[10px] flex items-center gap-1">
            <Users className="h-3 w-3" />
            {size}
          </Badge>
          <Badge variant="secondary" className="text-[10px] bg-green-500/10 text-green-600">
            Live Link
          </Badge>
        </div>

        <div className="flex items-center gap-2 p-2 bg-primary/5 rounded-lg mt-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <span className="text-[10px] font-bold text-primary uppercase tracking-wider">
            Actively Hiring
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="w-full text-xs font-bold mt-auto border-primary/20 hover:bg-primary hover:text-white"
          onClick={() => window.open(applyUrl, '_blank')}
        >
          <span className="flex items-center gap-1">
            Apply
            <ExternalLink className="h-3 w-3" />
          </span>
        </Button>
      </CardContent>
    </Card>
  );
};

export const CompanySuggestions = ({ domain, companies, isLoading = false }: CompanySuggestionsProps) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const safeCompanies = Array.isArray(companies) ? companies.slice(0, 8) : [];

  useEffect(() => {
    let ctx: gsap.Context;
    if (!isLoading && safeCompanies.length > 0 && cardsRef.current) {
      ctx = gsap.context(() => {
        // --- FIX STARTS HERE ---
        const children = cardsRef.current?.children;
        if (children) {
          // Convert HTMLCollection to a real Array to satisfy the TweenTarget type
          const cardsArray = gsap.utils.toArray(children);
          
          gsap.set(cardsArray, { opacity: 0, y: 50 });
          ScrollTrigger.create({
            trigger: sectionRef.current,
            start: 'top 75%',
            onEnter: () => {
              gsap.to(cardsArray, { 
                opacity: 1, 
                y: 0, 
                duration: 0.6, 
                stagger: 0.1, 
                ease: 'power2.out' 
              });
            },
            once: true,
          });
        }
        // --- FIX ENDS HERE ---
      }, sectionRef);
    }
    return () => ctx?.revert();
  }, [isLoading, safeCompanies.length]);

  if (isLoading) {
    return (
      <section className="py-20 text-center">
        <Building className="h-12 w-12 text-primary animate-pulse mx-auto mb-4" />
        <p className="text-muted-foreground font-medium">Fetching real-time career paths...</p>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="py-16 px-4 sm:px-6 lg:px-8" id="companies">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full mb-4">
            <Building className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary uppercase tracking-widest">Opportunities</span>
          </div>
          <h2 className="text-4xl font-bold text-foreground mb-3">Live Company Suggestions</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Directly apply to top tech firms hiring for <span className="font-bold text-primary">{domain}</span> roles.
          </p>
        </div>

        {/* Summary Stats */}
        <div className="flex flex-wrap justify-center gap-4 mb-12">
          <div className="flex items-center gap-2 px-4 py-2 bg-muted rounded-full">
            <Briefcase className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">8 Matches Found</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-muted rounded-full">
            <Globe className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Real-Time API</span>
          </div>
        </div>

        {/* The 8 Company Cards Grid */}
        <div ref={cardsRef} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {safeCompanies.map((company, index) => (
            <CompanyCard key={index} company={company} />
          ))}
        </div>

        {/* Restored View All Jobs Button */}
        <div className="mt-16 text-center">
          <Button 
            variant="outline" 
            size="lg" 
            className="group px-8 font-bold border-2"
            onClick={() => window.open(`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(domain)}`, '_blank')}
          >
            View All Jobs
            <ExternalLink className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CompanySuggestions;