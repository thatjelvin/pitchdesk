import { type NextAuthOptions } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@/types/auth';

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as NextAuthOptions['adapter'],
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      allowDangerousEmailAccountLinking: true,
    }),
    CredentialsProvider({
      id: 'magic-link',
      name: 'Magic Link',
      credentials: {
        token: { label: 'Token', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.token) return null;

        const verificationToken = await prisma.verificationToken.findFirst({
          where: {
            token: credentials.token,
            expires: { gt: new Date() },
          },
        });

        if (!verificationToken) return null;

        // Delete used token
        await prisma.verificationToken.delete({
          where: {
            identifier_token: {
              identifier: verificationToken.identifier,
              token: verificationToken.token,
            },
          },
        });

        // Find or create user
        let user = await prisma.user.findUnique({
          where: { email: verificationToken.identifier },
        });

        if (!user) {
          user = await prisma.user.create({
            data: {
              email: verificationToken.identifier,
              role: UserRole.VIEWER,
            },
          });
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          agencyId: user.agencyId,
          role: user.role,
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
    newUser: '/onboarding',
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        // Update last login
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        }).catch(() => {
          // User may not exist yet (first sign in)
        });
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { id: true, agencyId: true, role: true },
        });

        if (dbUser) {
          token.userId = dbUser.id;
          token.agencyId = dbUser.agencyId;
          token.role = dbUser.role as UserRole;
        }
      }

      if (trigger === 'update' && session) {
        // Allow session updates (e.g., after onboarding)
        if (session.agencyId) token.agencyId = session.agencyId;
        if (session.role) token.role = session.role as UserRole;
      }

      return token;
    },
    async session({ session, token }) {
      session.userId = token.userId;
      session.agencyId = token.agencyId;
      session.role = token.role;
      session.user.id = token.userId;
      session.user.agencyId = token.agencyId;
      session.user.role = token.role;
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      console.log(`[Auth] New user created: ${user.email}`);
    },
  },
  debug: process.env.NODE_ENV === 'development',
};

/**
 * Get the authenticated session from a request context.
 * For use in API routes.
 */
export { getServerSession } from 'next-auth';
