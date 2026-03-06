// ─── Prospect & Signal Types ─────────────────────────────────────────────────

export type ResearchStatus = 'pending' | 'processing' | 'completed' | 'failed';

export type SignalType =
  | 'growth_mode'
  | 'leadership_change'
  | 'funding_event'
  | 'rebranding'
  | 'expansion'
  | 'pain_indicator'
  | 'engagement_opportunity'
  | 'timing_signal';

export type SignalSource = 'linkedin' | 'website' | 'job_postings';

export interface DetectedSignal {
  type: SignalType;
  description: string;
  confidence: number;
  relevance?: number;
  source: SignalSource;
  metadata?: Record<string, unknown>;
}

export interface ProspectBrief {
  fullName: string;
  title: string;
  company: string;
  location?: string;
  linkedinUrl?: string;
  companyWebsite?: string;
  signals: DetectedSignal[];
  linkedinData?: LinkedInData;
  websiteData?: WebsiteData;
  jobData?: JobData;
}

export interface LinkedInData {
  headline?: string;
  summary?: string;
  experience?: Array<{
    title: string;
    company: string;
    startDate?: string;
    endDate?: string;
    description?: string;
  }>;
  education?: Array<{
    school: string;
    degree?: string;
    field?: string;
  }>;
  skills?: string[];
  recommendations?: number;
  connections?: number;
}

export interface WebsiteData {
  title?: string;
  description?: string;
  aboutPage?: string;
  careersPage?: string;
  recentNews?: string[];
  technologies?: string[];
  teamSize?: string;
  fundingInfo?: string;
}

export interface JobData {
  totalJobs: number;
  recentJobs: number;
  departments: Record<string, number>;
  seniorityBreakdown: {
    entry: number;
    mid: number;
    senior: number;
  };
  jobListings: Array<{
    title: string;
    department?: string;
    location?: string;
    postedDate?: string;
    description?: string;
  }>;
}

export interface ResearchProgress {
  status: 'started' | 'linkedin_complete' | 'website_complete' | 'jobs_complete' | 'signals_extracted' | 'research_complete' | 'research_failed';
  message: string;
  progress: number;
  error?: string;
}
