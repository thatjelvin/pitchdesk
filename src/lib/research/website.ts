/**
 * Company website research stub.
 *
 * In production, integrate with:
 *   - Clearbit / ZoomInfo for enrichment
 *   - Custom web scraper for /about, /careers, /blog
 *   - News API for recent press mentions
 */

export interface CompanyData {
  description: string;
  industry: string;
  employeeCount: string;
  founded: string;
  headquarters: string;
  recentNews: string[];
  techStack: string[];
  openPositions: number;
}

export async function fetchCompanyData(domain: string): Promise<CompanyData> {
  const API_KEY = process.env.CLEARBIT_API_KEY;

  if (!API_KEY) {
    console.warn('[Research] No CLEARBIT_API_KEY — returning mock company data');
    return mockCompanyData(domain);
  }

  // Real implementation with Clearbit
  const res = await fetch(`https://company.clearbit.com/v2/companies/find?domain=${domain}`, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });

  if (!res.ok) {
    throw new Error(`Company research failed: ${res.status}`);
  }

  const data = await res.json();

  return {
    description: data.description || '',
    industry: data.category?.industry || '',
    employeeCount: data.metrics?.employees || 'Unknown',
    founded: data.foundedYear?.toString() || '',
    headquarters: data.geo?.city ? `${data.geo.city}, ${data.geo.state}` : '',
    recentNews: [], // Would need a separate News API call
    techStack: data.tech || [],
    openPositions: 0, // Would need to scrape careers page
  };
}

function mockCompanyData(domain: string): CompanyData {
  return {
    description: `${domain} is a growing technology company focused on enterprise solutions.`,
    industry: 'Technology',
    employeeCount: '100-500',
    founded: '2019',
    headquarters: 'San Francisco, CA',
    recentNews: [
      'Announced new product launch',
      'Expanded to European market',
    ],
    techStack: ['React', 'Node.js', 'AWS', 'PostgreSQL'],
    openPositions: 12,
  };
}
