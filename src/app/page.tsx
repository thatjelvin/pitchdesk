import Link from 'next/link';
import { Zap, Mail, Search, BarChart3, Shield, Users } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="border-b">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <Zap className="h-6 w-6 text-indigo-600" />
            <span className="text-xl font-bold">OutPitch</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/auth/signin"
              className="text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              Sign In
            </Link>
            <Link
              href="/auth/signin"
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-6 py-24 text-center">
        <h1 className="text-5xl font-bold tracking-tight text-gray-900">
          Cold emails that sound like
          <span className="text-indigo-600"> you researched for hours</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600">
          AI-powered prospect research and email personalization for sales agencies.
          Generate emails filtered through each client&apos;s unique brand voice, value prop, and ICP.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link
            href="/auth/signin"
            className="rounded-md bg-indigo-600 px-6 py-3 text-base font-medium text-white hover:bg-indigo-700"
          >
            Start Free Trial
          </Link>
          <a
            href="#features"
            className="rounded-md border border-gray-300 px-6 py-3 text-base font-medium text-gray-700 hover:bg-gray-50"
          >
            See Features
          </a>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t bg-gray-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-center text-3xl font-bold text-gray-900">
            Purpose-built for sales agencies
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-gray-600">
            Every feature designed to solve the personalization paradox at scale.
          </p>

          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Search,
                title: 'Deep Prospect Research',
                description: 'Auto-research via LinkedIn, company websites, and job postings. Detect buying signals like funding events, hiring surges, and leadership changes.',
              },
              {
                icon: Mail,
                title: 'AI Email Generation',
                description: 'Generate 3 angle variants per prospect, filtered through your client\'s tone, value prop, and ICP. Every email sounds human.',
              },
              {
                icon: BarChart3,
                title: 'Personalization Scoring',
                description: '0-100 score with full transparency — signal usage, relevance, tone match, and specificity. Know exactly why each email works.',
              },
              {
                icon: Users,
                title: 'Multi-Client Workspaces',
                description: 'Isolated workspaces per client with unique brand voice, guardrails, and approval workflows. Scale without context-switching.',
              },
              {
                icon: Shield,
                title: 'Client Approval Workflow',
                description: 'Magic link review portal for clients. Approve, edit, or reject with tracked changes. No client account setup needed.',
              },
              {
                icon: Zap,
                title: 'White-Label Ready',
                description: 'Present the platform under your agency\'s branding. Custom logos, colors, and client-facing portals.',
              },
            ].map((feature) => (
              <div key={feature.title} className="rounded-lg border bg-white p-6">
                <feature.icon className="h-8 w-8 text-indigo-600" />
                <h3 className="mt-4 text-lg font-semibold text-gray-900">{feature.title}</h3>
                <p className="mt-2 text-sm text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-12">
        <div className="mx-auto max-w-7xl px-6 text-center">
          <div className="flex items-center justify-center gap-2">
            <Zap className="h-5 w-5 text-indigo-600" />
            <span className="font-bold">OutPitch</span>
          </div>
          <p className="mt-2 text-sm text-gray-500">
            &copy; {new Date().getFullYear()} OutPitch. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
