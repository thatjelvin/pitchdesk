// ─── Auth Types ──────────────────────────────────────────────────────────────

export enum UserRole {
  AGENCY_ADMIN = 'AGENCY_ADMIN',
  ACCOUNT_MANAGER = 'ACCOUNT_MANAGER',
  VIEWER = 'VIEWER',
  CLIENT_REVIEWER = 'CLIENT_REVIEWER',
}

export interface AuthSession {
  user: {
    id: string;
    email: string;
    name: string | null;
    image: string | null;
  };
  userId: string;
  agencyId: string | null;
  role: UserRole;
  expires: string;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  agencyId: string | null;
  role: UserRole;
}

declare module 'next-auth' {
  interface Session {
    user: SessionUser;
    userId: string;
    agencyId: string | null;
    role: UserRole;
  }

  interface User {
    agencyId?: string | null;
    role?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId: string;
    agencyId: string | null;
    role: UserRole;
  }
}
