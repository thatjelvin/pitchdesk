import { z } from 'zod';

// ─── Agency ──────────────────────────────────────────────────────────────────

export const agencyOnboardingSchema = z.object({
  name: z.string().min(2, 'Agency name must be at least 2 characters').max(100),
  logo: z.string().url().optional().or(z.literal('')),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Must be a valid hex color').default('#6366f1'),
  teamSize: z.enum(['1-5', '6-20', '21-50', '51-200', '200+']).optional(),
  firstWorkspaceName: z.string().max(100).optional(),
  firstWorkspaceClientName: z.string().max(100).optional(),
});

export const agencyUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  logo: z.string().url().optional().or(z.literal('')),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  teamSize: z.enum(['1-5', '6-20', '21-50', '51-200', '200+']).optional(),
  billingEmail: z.string().email().optional(),
  settings: z.record(z.unknown()).optional(),
});

// ─── Workspace ───────────────────────────────────────────────────────────────

export const workspaceCreateSchema = z.object({
  name: z.string().min(1, 'Workspace name is required').max(100),
  clientName: z.string().min(1, 'Client name is required').max(100),
  industry: z.string().min(1).optional(),
  description: z.string().max(500).optional(),
});

export const workspaceUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  clientName: z.string().min(1).max(100).optional(),
  industry: z.string().optional(),
  description: z.string().max(500).optional(),
  branding: z.object({
    logo: z.string().optional(),
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    fontFamily: z.string().optional(),
    companyName: z.string().optional(),
  }).optional(),
});

// ─── Workspace Config (Client DNA) ──────────────────────────────────────────

export const valuePropSchema = z.object({
  primaryOffer: z.string().min(1, 'Primary offer is required'),
  painPointSolved: z.string().min(1, 'Pain point is required'),
  differentiator: z.string().min(1, 'Differentiator is required'),
  socialProof: z.string().min(1, 'Social proof is required'),
});

export const icpSchema = z.object({
  industries: z.array(z.string()).min(1, 'At least one industry is required'),
  companySizes: z.array(z.string()).default([]),
  roleTitles: z.array(z.string()).min(1, 'At least one role title is required'),
  keyChallenges: z.array(z.string()).min(1, 'At least one challenge is required'),
  buyingTriggers: z.array(z.string()).default([]),
});

export const workspaceConfigSchema = z.object({
  toneVoiceDescription: z.string().min(100, 'Tone of voice must be at least 100 characters'),
  toneVoiceStyle: z.enum(['professional', 'casual', 'aggressive', 'consultative']),
  valueProp: valuePropSchema,
  icp: icpSchema,
  preferences: z.object({
    length: z.enum(['short', 'medium', 'long']).default('medium'),
    ctaType: z.enum(['book_meeting', 'reply_info', 'download_resource']).default('book_meeting'),
    closingStyle: z.string().default(''),
  }).default({}),
});

// ─── Example Emails ──────────────────────────────────────────────────────────

export const exampleEmailSchema = z.object({
  subject: z.string().min(1, 'Subject is required').max(200),
  body: z.string().min(10, 'Email body must be at least 10 characters'),
  tags: z.array(z.string()).default([]),
});

export const exampleEmailBatchSchema = z.object({
  emails: z.array(exampleEmailSchema).min(5, 'At least 5 example emails are required').max(20),
});

// ─── Guardrails ──────────────────────────────────────────────────────────────

export const guardrailsSchema = z.object({
  prohibitedTopics: z.array(z.string()).default([]),
  competitorRestrictions: z.array(z.string()).default([]),
  phraseRestrictions: z.array(z.string()).default([]),
});

// ─── Prospect ────────────────────────────────────────────────────────────────

export const prospectCreateSchema = z.object({
  linkedinUrl: z.string().url().regex(/linkedin\.com\/in\//, 'Must be a valid LinkedIn profile URL').optional().or(z.literal('')),
  companyWebsite: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  companyName: z.string().max(200).optional(),
  fullName: z.string().max(200).optional(),
  title: z.string().max(200).optional(),
  email: z.string().email().optional().or(z.literal('')),
}).refine(
  (data) => data.linkedinUrl || data.companyWebsite || data.companyName,
  { message: 'At least one of LinkedIn URL, company website, or company name is required' }
);

// ─── Email Generation ────────────────────────────────────────────────────────

export const emailGenerateSchema = z.object({
  prospectId: z.string().uuid(),
  numberOfVariants: z.number().int().min(1).max(5).default(3),
  preferredAngles: z.array(z.enum([
    'growth_hiring', 'new_role', 'industry_trend',
    'pain_indicator', 'funding_event', 'expansion', 'engagement_opportunity',
  ])).optional(),
});

// ─── Approval ────────────────────────────────────────────────────────────────

export const submitApprovalSchema = z.object({
  reviewerEmail: z.string().email('Valid email is required'),
  reviewerName: z.string().min(1).max(100).optional(),
  contextNote: z.string().max(1000).optional(),
  urgency: z.enum(['normal', 'urgent']).default('normal'),
});

export const approvalActionSchema = z.object({
  action: z.enum(['approve', 'approve_with_edits', 'reject']),
  editedSubject: z.string().max(200).optional(),
  editedContent: z.string().optional(),
  rejectionReason: z.string().min(20, 'Rejection reason must be at least 20 characters').optional(),
  reviewerName: z.string().max(100).optional(),
}).refine(
  (data) => {
    if (data.action === 'reject' && !data.rejectionReason) return false;
    if (data.action === 'approve_with_edits' && !data.editedContent) return false;
    return true;
  },
  { message: 'Missing required fields for this action' }
);

// ─── Campaign ────────────────────────────────────────────────────────────────

export const campaignCreateSchema = z.object({
  name: z.string().min(1, 'Campaign name is required').max(200),
  description: z.string().max(1000).optional(),
  goal: z.string().max(500).optional(),
  targetDateRange: z.object({
    start: z.string().datetime().optional(),
    end: z.string().datetime().optional(),
  }).optional(),
});

export const campaignUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  goal: z.string().max(500).optional(),
  status: z.enum(['draft', 'active', 'paused', 'completed']).optional(),
});

export const campaignEmailsSchema = z.object({
  emailIds: z.array(z.string().uuid()).min(1, 'At least one email is required'),
});

// ─── Type Exports ────────────────────────────────────────────────────────────

export type AgencyOnboardingInput = z.infer<typeof agencyOnboardingSchema>;
export type AgencyUpdateInput = z.infer<typeof agencyUpdateSchema>;
export type WorkspaceCreateInput = z.infer<typeof workspaceCreateSchema>;
export type WorkspaceUpdateInput = z.infer<typeof workspaceUpdateSchema>;
export type WorkspaceConfigInput = z.infer<typeof workspaceConfigSchema>;
export type ExampleEmailInput = z.infer<typeof exampleEmailSchema>;
export type GuardrailsInput = z.infer<typeof guardrailsSchema>;
export type ProspectCreateInput = z.infer<typeof prospectCreateSchema>;
export type EmailGenerateInput = z.infer<typeof emailGenerateSchema>;
export type SubmitApprovalInput = z.infer<typeof submitApprovalSchema>;
export type ApprovalActionInput = z.infer<typeof approvalActionSchema>;
export type CampaignCreateInput = z.infer<typeof campaignCreateSchema>;
export type CampaignUpdateInput = z.infer<typeof campaignUpdateSchema>;
