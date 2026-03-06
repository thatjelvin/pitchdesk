/**
 * LinkedIn research stub.
 *
 * In production, this should integrate with:
 *   - LinkedIn Sales Navigator API
 *   - Proxycurl / PhantomBuster / BrightData
 *   - Or a custom scraping service
 *
 * For now, returns mock data so the rest of the pipeline works.
 */

export interface LinkedInProfile {
  headline: string;
  summary: string;
  location: string;
  connections: number;
  recentPosts: Array<{
    text: string;
    date: string;
    engagement: number;
  }>;
  experience: Array<{
    title: string;
    company: string;
    duration: string;
  }>;
  skills: string[];
}

export async function fetchLinkedInProfile(linkedinUrl: string): Promise<LinkedInProfile> {
  const API_KEY = process.env.PROXYCURL_API_KEY;

  if (!API_KEY) {
    console.warn('[Research] No PROXYCURL_API_KEY — returning mock LinkedIn data');
    return mockLinkedInProfile(linkedinUrl);
  }

  // Real implementation with Proxycurl
  const res = await fetch(
    `https://nubela.co/proxycurl/api/v2/linkedin?url=${encodeURIComponent(linkedinUrl)}`,
    {
      headers: { Authorization: `Bearer ${API_KEY}` },
    }
  );

  if (!res.ok) {
    throw new Error(`LinkedIn research failed: ${res.status}`);
  }

  const data = await res.json();

  return {
    headline: data.headline || '',
    summary: data.summary || '',
    location: data.country_full_name || '',
    connections: data.connections || 0,
    recentPosts: [], // Proxycurl activity endpoint is separate
    experience: (data.experiences || []).slice(0, 3).map((e: any) => ({
      title: e.title || '',
      company: e.company || '',
      duration: e.duration || '',
    })),
    skills: (data.skills || []).slice(0, 10),
  };
}

function mockLinkedInProfile(url: string): LinkedInProfile {
  return {
    headline: 'Senior Leader | Technology & Growth',
    summary: 'Experienced technology leader with a passion for scaling teams and products.',
    location: 'San Francisco, CA',
    connections: 2500,
    recentPosts: [
      {
        text: 'Excited about the future of AI in enterprise!',
        date: new Date().toISOString().slice(0, 10),
        engagement: 45,
      },
      {
        text: 'We\'re hiring across all engineering teams — DM me!',
        date: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
        engagement: 120,
      },
    ],
    experience: [
      { title: 'VP Engineering', company: 'Current Corp', duration: '2 years' },
      { title: 'Engineering Manager', company: 'Previous Inc', duration: '3 years' },
    ],
    skills: ['Leadership', 'Cloud Architecture', 'Team Building', 'Product Strategy'],
  };
}
