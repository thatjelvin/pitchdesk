// ─── Workspace Types ─────────────────────────────────────────────────────────

export type WorkspaceStatus = 'draft' | 'active' | 'archived';

export type ToneStyle = 'professional' | 'casual' | 'aggressive' | 'consultative';

export type EmailLength = 'short' | 'medium' | 'long';

export type CtaType = 'book_meeting' | 'reply_info' | 'download_resource';

export interface ValueProp {
  primaryOffer: string;
  painPointSolved: string;
  differentiator: string;
  socialProof: string;
}

export interface ICP {
  industries: string[];
  companySizes: string[];
  roleTitles: string[];
  keyChallenges: string[];
  buyingTriggers: string[];
}

export interface WorkspacePreferences {
  length: EmailLength;
  ctaType: CtaType;
  closingStyle: string;
}

export interface GuardrailsConfig {
  prohibitedTopics: string[];
  competitorRestrictions: string[];
  phraseRestrictions: string[];
}

export interface ClientDNA {
  toneVoice: {
    description: string;
    baseStyle: ToneStyle;
  };
  valueProp: ValueProp;
  icp: ICP;
  exampleEmails: Array<{
    subject: string;
    body: string;
  }>;
  guardrails: GuardrailsConfig;
  preferences: WorkspacePreferences;
}

export interface CompletenessBreakdown {
  toneVoice: number;
  valueProp: number;
  icp: number;
  exampleEmails: number;
  guardrails: number;
  total: number;
}

export type CompletenessThreshold = 'blocked' | 'warning' | 'ready';

export interface WorkspaceBranding {
  logo?: string;
  primaryColor: string;
  secondaryColor?: string;
  fontFamily?: string;
  companyName: string;
}
