import { prisma } from '@/lib/prisma';
import type { DetectedSignal, LinkedInData, WebsiteData, JobData } from '@/types/prospect';

export class ResearchService {
  /**
   * Create a prospect and start research.
   */
  static async createProspect(
    workspaceId: string,
    input: {
      linkedinUrl?: string;
      companyWebsite?: string;
      companyName?: string;
      fullName?: string;
      title?: string;
      email?: string;
    },
    userId: string
  ) {
    // Check if prospect already exists
    if (input.linkedinUrl) {
      const existing = await prisma.prospect.findUnique({
        where: { workspaceId_linkedinUrl: { workspaceId, linkedinUrl: input.linkedinUrl } },
      });
      if (existing) return existing;
    }

    const prospect = await prisma.prospect.create({
      data: {
        workspaceId,
        linkedinUrl: input.linkedinUrl || null,
        companyWebsite: input.companyWebsite || null,
        companyName: input.companyName || null,
        fullName: input.fullName || null,
        title: input.title || null,
        email: input.email || null,
        researchStatus: 'pending',
        createdBy: userId,
      },
    });

    return prospect;
  }

  /**
   * Run the full research pipeline for a prospect.
   * In production this would use real APIs (Proxycurl, ScrapingBee, JSearch).
   * This is a mock implementation for development.
   */
  static async runResearch(prospectId: string) {
    await prisma.prospect.update({
      where: { id: prospectId },
      data: { researchStatus: 'processing' },
    });

    try {
      const prospect = await prisma.prospect.findUnique({ where: { id: prospectId } });
      if (!prospect) throw new Error('Prospect not found');

      // Mock research data — in production, these would be real API calls
      const linkedinData = await this.fetchLinkedInData(prospect.linkedinUrl);
      const websiteData = await this.fetchWebsiteData(prospect.companyWebsite);
      const jobData = await this.fetchJobData(prospect.companyName);

      // Extract signals from the research data
      const signals = this.extractSignals(linkedinData, websiteData, jobData);

      // Save research results
      await prisma.$transaction(async (tx) => {
        await tx.prospect.update({
          where: { id: prospectId },
          data: {
            linkedinData: linkedinData as object ?? undefined,
            websiteData: websiteData as object ?? undefined,
            jobData: jobData as object ?? undefined,
            fullName: linkedinData?.headline ? prospect.fullName || 'Unknown' : prospect.fullName,
            researchStatus: 'completed',
            researchedAt: new Date(),
          },
        });

        // Create signal records
        if (signals.length > 0) {
          await tx.signal.createMany({
            data: signals.map((s) => ({
              prospectId,
              type: s.type,
              description: s.description,
              source: s.source,
              confidence: s.confidence,
              metadata: s.metadata ?? {},
            })),
          });
        }
      });

      return { success: true, signalCount: signals.length };
    } catch (error) {
      await prisma.prospect.update({
        where: { id: prospectId },
        data: {
          researchStatus: 'failed',
          researchError: error instanceof Error ? error.message : 'Unknown error',
        },
      });
      throw error;
    }
  }

  /**
   * Get prospect with full research data and signals.
   */
  static async getProspectBrief(prospectId: string, workspaceId: string) {
    return prisma.prospect.findFirst({
      where: { id: prospectId, workspaceId },
      include: {
        signals: { orderBy: { confidence: 'desc' } },
        emails: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            subject: true,
            angle: true,
            personalizationScore: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });
  }

  /**
   * List prospects for a workspace.
   */
  static async listProspects(workspaceId: string, page: number, limit: number) {
    const [prospects, total] = await Promise.all([
      prisma.prospect.findMany({
        where: { workspaceId },
        include: {
          _count: { select: { signals: true, emails: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.prospect.count({ where: { workspaceId } }),
    ]);

    return { prospects, total };
  }

  // ─── Mock Data Fetchers (replace with real APIs in production) ─────────────

  private static async fetchLinkedInData(url: string | null): Promise<LinkedInData | null> {
    if (!url) return null;

    // Mock LinkedIn data
    return {
      headline: 'VP of Sales | Driving Revenue Growth',
      summary: 'Experienced sales leader with 10+ years in B2B SaaS.',
      experience: [
        {
          title: 'VP of Sales',
          company: 'TechCorp Inc.',
          startDate: '2024-06',
          description: 'Leading a team of 25 sales reps.',
        },
        {
          title: 'Director of Sales',
          company: 'SalesForce Partners',
          startDate: '2021-03',
          endDate: '2024-05',
          description: 'Grew revenue from $2M to $8M ARR.',
        },
      ],
      skills: ['B2B Sales', 'SaaS', 'Leadership', 'Revenue Operations', 'Cold Outreach'],
      connections: 2500,
    };
  }

  private static async fetchWebsiteData(url: string | null): Promise<WebsiteData | null> {
    if (!url) return null;

    // Mock website data
    return {
      title: 'TechCorp - Enterprise Software Solutions',
      description: 'We help businesses scale their operations with AI-powered tools.',
      aboutPage: 'Founded in 2020, TechCorp has grown to serve 500+ enterprise clients.',
      technologies: ['React', 'Node.js', 'AWS'],
      teamSize: '50-200',
      fundingInfo: 'Series B - $25M raised',
    };
  }

  private static async fetchJobData(companyName: string | null): Promise<JobData | null> {
    if (!companyName) return null;

    // Mock job data
    return {
      totalJobs: 12,
      recentJobs: 5,
      departments: { Sales: 4, Engineering: 5, Marketing: 3 },
      seniorityBreakdown: { entry: 3, mid: 5, senior: 4 },
      jobListings: [
        { title: 'Senior Account Executive', department: 'Sales', location: 'Remote', postedDate: '2026-02-15' },
        { title: 'Sales Development Rep', department: 'Sales', location: 'New York', postedDate: '2026-02-20' },
        { title: 'VP of Marketing', department: 'Marketing', location: 'Remote', postedDate: '2026-02-25' },
      ],
    };
  }

  /**
   * Extract buying signals from research data.
   */
  private static extractSignals(
    linkedin: LinkedInData | null,
    website: WebsiteData | null,
    jobs: JobData | null
  ): DetectedSignal[] {
    const signals: DetectedSignal[] = [];

    // LinkedIn-based signals
    if (linkedin?.experience?.[0]) {
      const current = linkedin.experience[0];
      const startDate = current.startDate ? new Date(current.startDate) : null;
      if (startDate) {
        const monthsInRole = Math.floor((Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
        if (monthsInRole <= 6) {
          signals.push({
            type: 'leadership_change',
            description: `Recently started as ${current.title} at ${current.company} (${monthsInRole} months ago)`,
            confidence: 0.85,
            source: 'linkedin',
            metadata: { role: current.title, monthsInRole },
          });
        }
      }
    }

    // Website-based signals
    if (website?.fundingInfo) {
      signals.push({
        type: 'funding_event',
        description: `${website.fundingInfo} - company is in growth mode`,
        confidence: 0.9,
        source: 'website',
        metadata: { fundingInfo: website.fundingInfo },
      });
    }

    // Job posting signals
    if (jobs) {
      if (jobs.recentJobs >= 3) {
        signals.push({
          type: 'growth_mode',
          description: `${jobs.recentJobs} new job postings in the last 30 days — actively hiring`,
          confidence: 0.8,
          source: 'job_postings',
          metadata: { recentJobs: jobs.recentJobs, departments: jobs.departments },
        });
      }

      const salesHiring = jobs.departments?.Sales || 0;
      if (salesHiring >= 2) {
        signals.push({
          type: 'pain_indicator',
          description: `Hiring ${salesHiring} sales roles — likely scaling outbound and needs better tooling`,
          confidence: 0.75,
          source: 'job_postings',
          metadata: { salesHiring },
        });
      }
    }

    return signals;
  }
}
