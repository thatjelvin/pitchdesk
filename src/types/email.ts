// ─── Email Types ─────────────────────────────────────────────────────────────

export type EmailStatus = 'draft' | 'in_review' | 'approved' | 'approved_with_edits' | 'rejected' | 'sent';

export type ApprovalStatus = 'pending' | 'approved' | 'approved_with_edits' | 'rejected' | 'expired';

export type Urgency = 'normal' | 'urgent';

export type EmailAngle =
  | 'growth_hiring'
  | 'new_role'
  | 'industry_trend'
  | 'pain_indicator'
  | 'funding_event'
  | 'expansion'
  | 'engagement_opportunity';

export interface ScoreBreakdown {
  signalUsage: number;     // max 30
  relevance: number;       // max 30
  toneMatch: number;       // max 20
  specificity: number;     // max 20
}

export interface PersonalizationScore {
  overallScore: number;
  breakdown: ScoreBreakdown;
  signalsIdentified: string[];
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  angle: EmailAngle;
  score: PersonalizationScore;
  modelUsed: string;
  generationTimeMs: number;
  signalsUsed: string[];
}

export interface EmailGenerationResult {
  emails: GeneratedEmail[];
  totalTimeMs: number;
  tokensUsed: {
    input: number;
    output: number;
    cost: number;
  };
}

export interface ApprovalAction {
  action: 'approve' | 'approve_with_edits' | 'reject';
  editedSubject?: string;
  editedContent?: string;
  rejectionReason?: string;
  reviewerName?: string;
}

export interface ApprovalDetails {
  id: string;
  email: {
    subject: string;
    body: string;
    angle: string;
    personalizationScore: number;
    scoreBreakdown: ScoreBreakdown;
    prospect: {
      fullName: string | null;
      title: string | null;
      company: string | null;
    };
  };
  workspace: {
    name: string;
    clientName: string;
    branding: Record<string, unknown>;
  };
  reviewerEmail: string;
  reviewerName: string | null;
  contextNote: string | null;
  urgency: Urgency;
  status: ApprovalStatus;
  expiresAt: string;
  createdAt: string;
}

export interface CampaignStats {
  totalEmails: number;
  approved: number;
  rejected: number;
  pending: number;
  avgScore: number;
}
