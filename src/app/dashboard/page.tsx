'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Building2, Mail, Clock, Plus, ArrowRight, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScoreBadge } from '@/components/shared/score-badge';
import { Loading, EmptyState } from '@/components/shared/loading';
import { formatRelativeTime } from '@/lib/utils';

async function fetchDashboard() {
  const res = await fetch('/api/agency/dashboard');
  if (!res.ok) throw new Error('Failed to fetch dashboard');
  return res.json();
}

async function fetchAgency() {
  const res = await fetch('/api/agency');
  if (!res.ok) throw new Error('Failed to fetch agency');
  return res.json();
}

export default function DashboardPage() {
  const { data: dashData, isLoading: dashLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: fetchDashboard,
  });

  const { data: agencyData, isLoading: agencyLoading } = useQuery({
    queryKey: ['agency'],
    queryFn: fetchAgency,
  });

  if (dashLoading || agencyLoading) return <Loading message="Loading dashboard..." />;

  const stats = dashData?.data;
  const agency = agencyData?.data;

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {agency?.name || 'Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Overview of your agency&apos;s activity
          </p>
        </div>
        <Link href="/dashboard/workspaces/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Workspace
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-100">
              <Building2 className="h-6 w-6 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Workspaces</p>
              <p className="text-2xl font-bold">{stats?.workspaces || 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100">
              <Mail className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Emails Generated</p>
              <p className="text-2xl font-bold">{stats?.totalEmails || 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-yellow-100">
              <Clock className="h-6 w-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Pending Approvals</p>
              <p className="text-2xl font-bold">{stats?.pendingApprovals || 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Team Members</p>
              <p className="text-2xl font-bold">{agency?.users?.length || 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Workspaces */}
      <div className="mb-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Client Workspaces</h2>
          <Link href="/dashboard/workspaces" className="text-sm text-indigo-600 hover:text-indigo-700">
            View all <ArrowRight className="ml-1 inline h-3 w-3" />
          </Link>
        </div>
        {agency?.workspaces?.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {agency.workspaces.slice(0, 6).map((ws: any) => (
              <Link key={ws.id} href={`/dashboard/workspaces/${ws.id}`}>
                <Card className="transition-shadow hover:shadow-md">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{ws.clientName}</CardTitle>
                      <Badge variant={ws.status === 'active' ? 'success' : 'secondary'}>
                        {ws.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-500">{ws.name}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <span>{ws._count?.emails || 0} emails</span>
                      <span>{ws._count?.prospects || 0} prospects</span>
                      <span>{ws._count?.members || 0} members</span>
                    </div>
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>Config completeness</span>
                        <span>{ws.configCompletenessScore}%</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                        <div
                          className={`h-full rounded-full ${
                            ws.configCompletenessScore >= 80
                              ? 'bg-green-500'
                              : ws.configCompletenessScore >= 60
                              ? 'bg-yellow-500'
                              : 'bg-red-500'
                          }`}
                          style={{ width: `${ws.configCompletenessScore}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Building2 className="h-12 w-12" />}
            title="No workspaces yet"
            description="Create your first client workspace to start generating personalized emails."
            action={
              <Link href="/dashboard/workspaces/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Workspace
                </Button>
              </Link>
            }
          />
        )}
      </div>

      {/* Recent Activity */}
      {stats?.recentActivity?.length > 0 && (
        <div>
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Recent Activity</h2>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {stats.recentActivity.map((email: any) => (
                  <div key={email.id} className="flex items-center gap-4 p-4">
                    <ScoreBadge score={email.personalizationScore} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {email.subject}
                      </p>
                      <p className="text-xs text-gray-500">
                        {email.workspace?.clientName} &middot; {email.prospect?.fullName || 'Unknown'}
                      </p>
                    </div>
                    <Badge
                      variant={
                        email.status === 'approved' ? 'success' :
                        email.status === 'rejected' ? 'destructive' :
                        email.status === 'in_review' ? 'warning' :
                        'secondary'
                      }
                    >
                      {email.status}
                    </Badge>
                    <span className="text-xs text-gray-400">
                      {formatRelativeTime(email.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
