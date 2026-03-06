'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { Building2, Plus, Search, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loading, EmptyState } from '@/components/shared/loading';

async function fetchWorkspaces() {
  const res = await fetch('/api/workspaces');
  if (!res.ok) throw new Error('Failed to fetch workspaces');
  return res.json();
}

export default function WorkspacesPage() {
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['workspaces'],
    queryFn: fetchWorkspaces,
  });

  if (isLoading) return <Loading message="Loading workspaces..." />;

  const workspaces = data?.data || [];
  const filtered = workspaces.filter((ws: any) =>
    ws.clientName.toLowerCase().includes(search.toLowerCase()) ||
    ws.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Workspaces</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your client workspaces
          </p>
        </div>
        <Link href="/dashboard/workspaces/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Workspace
          </Button>
        </Link>
      </div>

      {workspaces.length > 0 && (
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search workspaces..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      )}

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ws: any) => (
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
                  <div className="mt-3 flex items-center text-xs text-indigo-600">
                    Open workspace <ArrowRight className="ml-1 h-3 w-3" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : workspaces.length > 0 ? (
        <EmptyState
          icon={<Search className="h-12 w-12" />}
          title="No matches found"
          description={`No workspaces matching "${search}"`}
        />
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
  );
}
