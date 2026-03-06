/**
 * Job postings research stub.
 *
 * In production, integrate with:
 *   - LinkedIn Jobs API
 *   - Indeed / Glassdoor APIs
 *   - Custom job board scrapers
 */

export interface JobPosting {
  title: string;
  department: string;
  location: string;
  postedDate: string;
  url: string;
}

export interface JobsData {
  totalOpenings: number;
  departments: Record<string, number>;
  postings: JobPosting[];
  hiringVelocity: 'slow' | 'moderate' | 'fast' | 'hypergrowth';
}

export async function fetchJobPostings(companyName: string, domain: string): Promise<JobsData> {
  // In production: call job board APIs or scrape careers pages
  console.warn('[Research] Using mock job data for', companyName);
  return mockJobsData(companyName);
}

function mockJobsData(companyName: string): JobsData {
  return {
    totalOpenings: 15,
    departments: {
      Engineering: 8,
      Sales: 3,
      Marketing: 2,
      Product: 2,
    },
    postings: [
      {
        title: 'Senior Backend Engineer',
        department: 'Engineering',
        location: 'Remote',
        postedDate: new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10),
        url: `https://${companyName.toLowerCase().replace(/\s+/g, '')}.com/careers/1`,
      },
      {
        title: 'DevOps Engineer',
        department: 'Engineering',
        location: 'San Francisco, CA',
        postedDate: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10),
        url: `https://${companyName.toLowerCase().replace(/\s+/g, '')}.com/careers/2`,
      },
      {
        title: 'Account Executive',
        department: 'Sales',
        location: 'New York, NY',
        postedDate: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
        url: `https://${companyName.toLowerCase().replace(/\s+/g, '')}.com/careers/3`,
      },
    ],
    hiringVelocity: 'fast',
  };
}
