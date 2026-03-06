'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  Mail,
  FileCheck,
  Settings,
  ArrowRight,
  Plus,
  UserPlus,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Loading } from '@/components/shared/loading';
import { ScoreBadge } from '@/components/shared/score-badge';
import { formatRelativeTime } from '@/lib/utils';

async function fetchWorkspace(id: string) {
  const res = await fetch(`/api/workspaces/${id}`);
  if (!res.ok) throw new Error('Failed to fetch workspace');
  return res.json();
}

export default function WorkspaceOverviewPage() {
  const params = useParams();
  const workspaceId = params.workspaceId as string;

  const { data, isLoading } = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => fetchWorkspace(workspaceId),
  });

  if (isLoading) return <Loading message="Loading workspace..." />;

  const ws = data?.data;
  if (!ws) return <div className="p-8 text-center text-gray-500">Workspace not found</div>;

  const completeness = ws.configCompletenessScore || 0;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{ws.clientName}</h1>
            <Badge variant={ws.status === 'active' ? 'success' : 'secondary'}>
              {ws.status}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-gray-500">{ws.name}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/dashboard/workspaces/${workspaceId}/config`}>
            <Button variant="outline" size="sm">
              <Settings className="mr-2 h-4 w-4" />
              Client DNA
            </Button>
          </Link>
        </div>
      </div>

      {/* Completeness Alert */}
      {completeness < 60 && (
        <div className="mb-6 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-yellow-800">
                Client DNA Incomplete ({completeness}%)
              </p>
              <p className="mt-1 text-sm text-yellow-700">
                Complete the Client DNA configuration to at least 60% before generating emails.
              </p>
            </div>
            <Link href={`/dashboard/workspaces/${workspaceId}/config`}>
              <Button size="sm" variant="outline">
                Configure
              </Button>
            </Link>
          </div>
          <div className="mt-3">
            <Progress value={completeness} />
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Prospects</p>
              <p className="text-xl font-bold">{ws._count?.prospects || 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100">
              <Mail className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Emails</p>
              <p className="text-xl font-bold">{ws._count?.emails || 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-100">
              <FileCheck className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Pending Review</p>
              <p className="text-xl font-bold">{ws.pendingApprovals || 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100">
              <Settings className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">DNA Score</p>
              <p className="text-xl font-bold">{completeness}%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Link href={`/dashboard/workspaces/${workspaceId}/prospects`}>
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardContent className="flex items-center justify-between p-6">
              <div className="flex items-center gap-3">
                <UserPlus className="h-5 w-5 text-indigo-600" />
                <div>
                  <p className="font-medium">Add Prospects</p>
                  <p className="text-xs text-gray-500">Research &amp; enrich prospects</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-gray-400" />
            </CardContent>
          </Card>
        </Link>
        <Link href={`/dashboard/workspaces/${workspaceId}/emails`}>
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardContent className="flex items-center justify-between p-6">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-indigo-600" />
                <div>
                  <p className="font-medium">View Emails</p>
                  <p className="text-xs text-gray-500">Generate &amp; manage emails</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-gray-400" />
            </CardContent>
          </Card>
        </Link>
        <Link href={`/dashboard/workspaces/${workspaceId}/campaigns`}>
          <Card className="cursor-pointer transition-shadow hover:shadow-md">
            <CardContent className="flex items-center justify-between p-6">
              <div className="flex items-center gap-3">
                <FileCheck className="h-5 w-5 text-indigo-600" />
                <div>
                  <p className="font-medium">Campaigns</p>
                  <p className="text-xs text-gray-500">Organize &amp; export</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-gray-400" />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Recent Emails */}
      {ws.emails?.length > 0 && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Recent Emails</h2>
            <Link
              href={`/dashboard/workspaces/${workspaceId}/emails`}
              className="text-sm text-indigo-600 hover:text-indigo-700"
            >
              View all <ArrowRight className="ml-1 inline h-3 w-3" />
            </Link>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {ws.emails.slice(0, 5).map((email: any) => (
                  <div key={email.id} className="flex items-center gap-4 p-4">
                    <ScoreBadge score={email.personalizationScore} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {email.subject}
                      </p>
                      <p className="text-xs text-gray-500">
                        {email.prospect?.fullName} &middot; {email.angle}
                      </p>
                    </div>
                    <Badge
                      variant={
                        email.status === 'approved'
                          ? 'success'
                          : email.status === 'rejected'
                          ? 'destructive'
                          : email.status === 'in_review'
                          ? 'warning'
                          : 'secondary'
                      }
                    >
                      {email.status}
                    </Badge>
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
