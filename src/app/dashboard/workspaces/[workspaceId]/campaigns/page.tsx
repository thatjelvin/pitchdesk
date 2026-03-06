'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Download,
  FolderOpen,
  MoreHorizontal,
  FileText,
  CheckCircle2,
  Clock,
  XCircle,
  Edit3,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Loading, EmptyState } from '@/components/shared/loading';
import { useToast } from '@/hooks/use-toast';

// ─── Fetchers ────────────────────────────────────────────────────────────────

async function fetchCampaigns(wsId: string) {
  const res = await fetch(`/api/workspaces/${wsId}/campaigns`);
  if (!res.ok) throw new Error('Failed to fetch campaigns');
  return res.json();
}

async function createCampaign(wsId: string, data: any) {
  const res = await fetch(`/api/workspaces/${wsId}/campaigns`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to create campaign');
  }
  return res.json();
}

async function fetchCampaignDetail(wsId: string, campaignId: string) {
  const res = await fetch(`/api/workspaces/${wsId}/campaigns/${campaignId}`);
  if (!res.ok) throw new Error('Failed to fetch campaign');
  return res.json();
}

async function addEmailsToCampaign(wsId: string, campaignId: string, emailIds: string[]) {
  const res = await fetch(`/api/workspaces/${wsId}/campaigns/${campaignId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailIds }),
  });
  if (!res.ok) throw new Error('Failed to add emails');
  return res.json();
}

async function updateCampaign(wsId: string, campaignId: string, data: any) {
  const res = await fetch(`/api/workspaces/${wsId}/campaigns/${campaignId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update campaign');
  return res.json();
}

async function fetchApprovedEmails(wsId: string) {
  const res = await fetch(`/api/workspaces/${wsId}/emails`);
  if (!res.ok) throw new Error('Failed to fetch emails');
  const data = await res.json();
  return (data.data || []).filter(
    (e: any) => e.status === 'approved' || e.status === 'approved_with_edits'
  );
}

async function exportCampaign(wsId: string, campaignId: string) {
  const res = await fetch(`/api/workspaces/${wsId}/campaigns/${campaignId}/export`);
  if (!res.ok) throw new Error('Failed to export');
  return res.json();
}

// ─── Status helpers ─────────────────────────────────────────────────────────

const campaignStatusColors: Record<string, string> = {
  draft: 'secondary',
  active: 'success',
  paused: 'warning',
  completed: 'default',
};

// ─── Campaign Detail Panel ──────────────────────────────────────────────────

function CampaignDetail({
  workspaceId,
  campaignId,
}: {
  workspaceId: string;
  campaignId: string;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [addEmailsOpen, setAddEmailsOpen] = useState(false);
  const [selectedEmailIds, setSelectedEmailIds] = useState<string[]>([]);

  const { data, isLoading } = useQuery({
    queryKey: ['campaign', workspaceId, campaignId],
    queryFn: () => fetchCampaignDetail(workspaceId, campaignId),
  });

  const { data: approvedEmails } = useQuery({
    queryKey: ['approved-emails', workspaceId],
    queryFn: () => fetchApprovedEmails(workspaceId),
    enabled: addEmailsOpen,
  });

  const addMutation = useMutation({
    mutationFn: () => addEmailsToCampaign(workspaceId, campaignId, selectedEmailIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign', workspaceId, campaignId] });
      queryClient.invalidateQueries({ queryKey: ['campaigns', workspaceId] });
      setAddEmailsOpen(false);
      setSelectedEmailIds([]);
      toast({ title: 'Emails added to campaign' });
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => updateCampaign(workspaceId, campaignId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign', workspaceId, campaignId] });
      queryClient.invalidateQueries({ queryKey: ['campaigns', workspaceId] });
      toast({ title: 'Campaign updated' });
    },
  });

  const handleExport = async () => {
    try {
      const result = await exportCampaign(workspaceId, campaignId);
      const emails = result.data || [];
      if (emails.length === 0) {
        toast({ title: 'No approved emails to export', variant: 'destructive' });
        return;
      }
      // Build CSV
      const headers = ['Prospect Name', 'Email', 'Company', 'Subject', 'Body', 'Angle', 'Score'];
      const rows = emails.map((e: any) => [
        e.prospectName || '',
        e.prospectEmail || '',
        e.company || '',
        `"${(e.subject || '').replace(/"/g, '""')}"`,
        `"${(e.body || '').replace(/"/g, '""')}"`,
        e.angle || '',
        e.personalizationScore || '',
      ]);
      const csv = [headers.join(','), ...rows.map((r: string[]) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `campaign-${campaignId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: 'Campaign exported' });
    } catch {
      toast({ title: 'Export failed', variant: 'destructive' });
    }
  };

  if (isLoading) return <Loading message="Loading campaign..." />;

  const campaign = data?.data;
  if (!campaign) return <p className="p-4 text-gray-500">Campaign not found.</p>;

  const stats = campaign.stats || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">{campaign.name}</h2>
          {campaign.description && (
            <p className="mt-1 text-sm text-gray-500">{campaign.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Badge variant={campaignStatusColors[campaign.status] as any}>
            {campaign.status}
          </Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {campaign.status === 'draft' && (
                <DropdownMenuItem onClick={() => statusMutation.mutate('active')}>
                  Mark Active
                </DropdownMenuItem>
              )}
              {campaign.status === 'active' && (
                <DropdownMenuItem onClick={() => statusMutation.mutate('paused')}>
                  Pause
                </DropdownMenuItem>
              )}
              {campaign.status === 'paused' && (
                <DropdownMenuItem onClick={() => statusMutation.mutate('active')}>
                  Resume
                </DropdownMenuItem>
              )}
              {(campaign.status === 'active' || campaign.status === 'paused') && (
                <DropdownMenuItem onClick={() => statusMutation.mutate('completed')}>
                  Complete
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-lg bg-gray-50 p-3 text-center">
          <p className="text-2xl font-bold">{stats.total || 0}</p>
          <p className="text-xs text-gray-500">Total</p>
        </div>
        <div className="rounded-lg bg-green-50 p-3 text-center">
          <p className="text-2xl font-bold text-green-700">{stats.approved || 0}</p>
          <p className="text-xs text-gray-500">Approved</p>
        </div>
        <div className="rounded-lg bg-yellow-50 p-3 text-center">
          <p className="text-2xl font-bold text-yellow-700">{stats.pending || 0}</p>
          <p className="text-xs text-gray-500">Pending</p>
        </div>
        <div className="rounded-lg bg-red-50 p-3 text-center">
          <p className="text-2xl font-bold text-red-700">{stats.rejected || 0}</p>
          <p className="text-xs text-gray-500">Rejected</p>
        </div>
        <div className="rounded-lg bg-indigo-50 p-3 text-center">
          <p className="text-2xl font-bold text-indigo-700">{stats.avgScore || 0}</p>
          <p className="text-xs text-gray-500">Avg Score</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Dialog open={addEmailsOpen} onOpenChange={setAddEmailsOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Emails
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[80vh] overflow-auto">
            <DialogHeader>
              <DialogTitle>Add Approved Emails</DialogTitle>
              <DialogDescription>
                Select approved emails to include in this campaign.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              {approvedEmails?.length ? (
                approvedEmails.map((email: any) => {
                  const isSelected = selectedEmailIds.includes(email.id);
                  return (
                    <div
                      key={email.id}
                      onClick={() =>
                        setSelectedEmailIds((prev) =>
                          isSelected
                            ? prev.filter((id) => id !== email.id)
                            : [...prev, email.id]
                        )
                      }
                      className={`cursor-pointer rounded-md border p-3 transition-colors ${
                        isSelected ? 'border-indigo-300 bg-indigo-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <p className="text-sm font-medium">{email.subject}</p>
                      <p className="text-xs text-gray-500">
                        {email.prospect?.fullName || 'Unknown'} &middot; Score:{' '}
                        {email.personalizationScore}
                      </p>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-gray-400">No approved emails available.</p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddEmailsOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => addMutation.mutate()}
                disabled={selectedEmailIds.length === 0 || addMutation.isPending}
              >
                {addMutation.isPending
                  ? 'Adding...'
                  : `Add ${selectedEmailIds.length} Email${selectedEmailIds.length !== 1 ? 's' : ''}`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <Separator />

      {/* Campaign Emails */}
      <div>
        <h3 className="mb-3 text-sm font-medium text-gray-700">
          Campaign Emails ({campaign.emails?.length || 0})
        </h3>
        {campaign.emails?.length > 0 ? (
          <div className="space-y-2">
            {campaign.emails.map((ce: any, i: number) => (
              <div key={ce.id || i} className="flex items-center gap-3 rounded-md border p-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-xs font-medium">
                  {ce.sequenceOrder || i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{ce.email?.subject || 'Untitled'}</p>
                  <p className="text-xs text-gray-500">
                    {ce.email?.prospect?.fullName || 'Unknown'} &middot;{' '}
                    Score: {ce.email?.personalizationScore || 0}
                  </p>
                </div>
                <Badge
                  variant={
                    ce.email?.status === 'approved'
                      ? 'success'
                      : ce.email?.status === 'rejected'
                      ? 'destructive'
                      : 'secondary'
                  }
                >
                  {ce.email?.status || 'unknown'}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No emails in this campaign yet.</p>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function CampaignsPage() {
  const params = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const workspaceId = params.workspaceId as string;

  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', goal: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['campaigns', workspaceId],
    queryFn: () => fetchCampaigns(workspaceId),
  });

  const createMutation = useMutation({
    mutationFn: (d: any) => createCampaign(workspaceId, d),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['campaigns', workspaceId] });
      setCreateOpen(false);
      setForm({ name: '', description: '', goal: '' });
      setSelectedId(result.data?.id);
      toast({ title: 'Campaign created' });
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast({ title: 'Campaign name required', variant: 'destructive' });
      return;
    }
    createMutation.mutate(form);
  };

  if (isLoading) return <Loading message="Loading campaigns..." />;

  const campaigns = data?.data || [];
  const filtered = campaigns.filter((c: any) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-full">
      {/* Campaign List */}
      <div className={`flex-1 overflow-auto ${selectedId ? 'hidden lg:block lg:max-w-sm lg:border-r' : ''}`}>
        <div className="p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Campaigns</h1>
              <p className="mt-1 text-sm text-gray-500">
                Organize approved emails into campaigns for export.
              </p>
            </div>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  New Campaign
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Campaign</DialogTitle>
                  <DialogDescription>
                    Give your campaign a name and optional description.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreate} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Campaign Name</Label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Q1 Outreach — SaaS Founders"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={form.description}
                      onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Optional campaign description..."
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Goal</Label>
                    <Input
                      value={form.goal}
                      onChange={(e) => setForm((p) => ({ ...p, goal: e.target.value }))}
                      placeholder="Book 20 meetings"
                    />
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending ? 'Creating...' : 'Create Campaign'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {campaigns.length > 0 && (
            <div className="mb-4 relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search campaigns..."
                className="pl-10"
              />
            </div>
          )}

          {filtered.length > 0 ? (
            <div className="space-y-2">
              {filtered.map((c: any) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`cursor-pointer rounded-lg border p-4 transition-colors hover:bg-gray-50 ${
                    selectedId === c.id ? 'border-indigo-300 bg-indigo-50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-gray-900">{c.name}</p>
                    <Badge variant={campaignStatusColors[c.status] as any}>
                      {c.status}
                    </Badge>
                  </div>
                  {c.description && (
                    <p className="mt-1 truncate text-xs text-gray-500">{c.description}</p>
                  )}
                  <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      {c._count?.emails || 0} emails
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<FolderOpen className="h-12 w-12" />}
              title="No campaigns yet"
              description="Create a campaign to organize and export your approved emails."
              action={
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  New Campaign
                </Button>
              }
            />
          )}
        </div>
      </div>

      {/* Campaign Detail Panel */}
      {selectedId && (
        <div className="flex-1 overflow-auto border-l bg-white">
          <div className="p-6">
            <div className="mb-4 lg:hidden">
              <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)}>
                ← Back to list
              </Button>
            </div>
            <CampaignDetail workspaceId={workspaceId} campaignId={selectedId} />
          </div>
        </div>
      )}
    </div>
  );
}
