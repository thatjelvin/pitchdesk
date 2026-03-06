'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Building2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

async function createWorkspace(data: any) {
  const res = await fetch('/api/workspaces', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to create workspace');
  }
  return res.json();
}

export default function NewWorkspacePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    clientName: '',
    clientWebsite: '',
    industry: '',
  });
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: createWorkspace,
    onSuccess: (data) => {
      router.push(`/dashboard/workspaces/${data.data.id}/config`);
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.clientName.trim()) {
      setError('Workspace name and client name are required.');
      return;
    }
    mutation.mutate(form);
  };

  return (
    <div className="mx-auto max-w-2xl p-8">
      <Link
        href="/dashboard/workspaces"
        className="mb-6 inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="mr-1 h-4 w-4" />
        Back to workspaces
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100">
              <Building2 className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <CardTitle>New Workspace</CardTitle>
              <CardDescription>
                Create a workspace for a client to start personalizing emails.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Workspace Name</Label>
              <Input
                id="name"
                placeholder="e.g., Acme Corp Q1 Campaign"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
              <p className="text-xs text-gray-500">
                Internal name for this workspace.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="clientName">Client Name</Label>
              <Input
                id="clientName"
                placeholder="e.g., Acme Corporation"
                value={form.clientName}
                onChange={(e) => setForm((p) => ({ ...p, clientName: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="clientWebsite">Client Website</Label>
              <Input
                id="clientWebsite"
                type="url"
                placeholder="https://acme.com"
                value={form.clientWebsite}
                onChange={(e) => setForm((p) => ({ ...p, clientWebsite: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <Input
                id="industry"
                placeholder="e.g., B2B SaaS, Healthcare, Fintech"
                value={form.industry}
                onChange={(e) => setForm((p) => ({ ...p, industry: e.target.value }))}
              />
            </div>

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Link href="/dashboard/workspaces">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Creating...' : 'Create & Configure'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
