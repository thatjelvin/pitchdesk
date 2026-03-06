'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  RefreshCw,
  ExternalLink,
  User,
  Building2,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Zap,
  Globe,
  Linkedin,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { Loading, EmptyState } from '@/components/shared/loading';
import { useToast } from '@/hooks/use-toast';

// ─── Fetchers ────────────────────────────────────────────────────────────────

async function fetchProspects(wsId: string) {
  const res = await fetch(`/api/workspaces/${wsId}/prospects`);
  if (!res.ok) throw new Error('Failed to fetch prospects');
  return res.json();
}

async function createProspect(wsId: string, data: any) {
  const res = await fetch(`/api/workspaces/${wsId}/prospects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to create prospect');
  }
  return res.json();
}

async function reResearch(wsId: string, prospectId: string) {
  const res = await fetch(`/api/workspaces/${wsId}/prospects/${prospectId}`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to trigger research');
  return res.json();
}

async function fetchProspectBrief(wsId: string, prospectId: string) {
  const res = await fetch(`/api/workspaces/${wsId}/prospects/${prospectId}`);
  if (!res.ok) throw new Error('Failed to fetch prospect brief');
  return res.json();
}

// ─── Signal Card Component ──────────────────────────────────────────────────

const signalColors: Record<string, string> = {
  leadership_change: 'bg-blue-100 text-blue-800',
  funding_event: 'bg-green-100 text-green-800',
  growth_mode: 'bg-purple-100 text-purple-800',
  pain_indicator: 'bg-red-100 text-red-800',
  industry_trend: 'bg-yellow-100 text-yellow-800',
  expansion: 'bg-cyan-100 text-cyan-800',
  hiring_surge: 'bg-orange-100 text-orange-800',
  engagement_opportunity: 'bg-pink-100 text-pink-800',
};

function SignalCard({ signal }: { signal: any }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border p-3">
      <Zap className="mt-0.5 h-4 w-4 text-yellow-500" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Badge className={signalColors[signal.type] || 'bg-gray-100 text-gray-800'}>
            {signal.type.replace(/_/g, ' ')}
          </Badge>
          <span className="text-xs text-gray-500">
            Relevance: {Math.round((signal.relevance || 0) * 100)}%
          </span>
        </div>
        <p className="mt-1 text-sm font-medium">{signal.title}</p>
        {signal.description && (
          <p className="mt-0.5 text-xs text-gray-600">{signal.description}</p>
        )}
        {signal.source && (
          <p className="mt-1 text-xs text-gray-400">Source: {signal.source}</p>
        )}
      </div>
    </div>
  );
}

// ─── Prospect Brief Panel ───────────────────────────────────────────────────

function ProspectBriefPanel({
  workspaceId,
  prospectId,
}: {
  workspaceId: string;
  prospectId: string;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ['prospect-brief', workspaceId, prospectId],
    queryFn: () => fetchProspectBrief(workspaceId, prospectId),
  });

  if (isLoading) return <Loading message="Loading brief..." />;

  const brief = data?.data;
  if (!brief) return <p className="text-sm text-gray-500">No brief available.</p>;

  return (
    <div className="space-y-4 p-4">
      {/* Bio */}
      {brief.research?.linkedin?.headline && (
        <div>
          <p className="text-sm font-medium text-gray-600">Headline</p>
          <p className="text-sm">{brief.research.linkedin.headline}</p>
        </div>
      )}
      {brief.research?.linkedin?.summary && (
        <div>
          <p className="text-sm font-medium text-gray-600">Summary</p>
          <p className="text-sm text-gray-700">{brief.research.linkedin.summary}</p>
        </div>
      )}

      {/* Company Info */}
      {brief.research?.website && (
        <div>
          <p className="text-sm font-medium text-gray-600">Company</p>
          <p className="text-sm text-gray-700">
            {brief.research.website.companyDescription || 'No description'}
          </p>
          {brief.research.website.industry && (
            <Badge variant="secondary" className="mt-1">
              {brief.research.website.industry}
            </Badge>
          )}
        </div>
      )}

      {/* Signals */}
      <Separator />
      <div>
        <p className="mb-2 text-sm font-medium text-gray-600">
          Detected Signals ({brief.signals?.length || 0})
        </p>
        {brief.signals?.length > 0 ? (
          <div className="space-y-2">
            {brief.signals.map((s: any, i: number) => (
              <SignalCard key={i} signal={s} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No signals detected.</p>
        )}
      </div>
    </div>
  );
}

// ─── Status Badge Helper ────────────────────────────────────────────────────

function statusVariant(status: string) {
  switch (status) {
    case 'completed':
      return 'success';
    case 'processing':
      return 'warning';
    case 'failed':
      return 'destructive';
    default:
      return 'secondary';
  }
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function ProspectsPage() {
  const params = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const workspaceId = params.workspaceId as string;

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    companyName: '',
    title: '',
    linkedinUrl: '',
    companyWebsite: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['prospects', workspaceId],
    queryFn: () => fetchProspects(workspaceId),
  });

  const createMutation = useMutation({
    mutationFn: (d: any) => createProspect(workspaceId, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prospects', workspaceId] });
      setDialogOpen(false);
      setForm({ fullName: '', email: '', companyName: '', title: '', linkedinUrl: '', companyWebsite: '' });
      toast({ title: 'Prospect created & research started' });
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  const researchMutation = useMutation({
    mutationFn: (pid: string) => reResearch(workspaceId, pid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prospects', workspaceId] });
      toast({ title: 'Research re-triggered' });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.linkedinUrl && !form.companyWebsite && !form.companyName) {
      toast({
        title: 'Missing info',
        description: 'Provide at least a LinkedIn URL, company website, or company name.',
        variant: 'destructive',
      });
      return;
    }
    createMutation.mutate(form);
  };

  const prospects = data?.data || [];
  const filtered = prospects.filter(
    (p: any) =>
      (p.fullName || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.companyName || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.title || '').toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <Loading message="Loading prospects..." />;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Prospects</h1>
          <p className="mt-1 text-sm text-gray-500">
            Research and enrich prospects before generating emails.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Prospect
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Prospect</DialogTitle>
              <DialogDescription>
                Provide prospect details. Research will run automatically.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="john@company.com"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Company Name</Label>
                  <Input
                    value={form.companyName}
                    onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
                    placeholder="Acme Corp"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="VP of Sales"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>LinkedIn URL</Label>
                <Input
                  value={form.linkedinUrl}
                  onChange={(e) => setForm((p) => ({ ...p, linkedinUrl: e.target.value }))}
                  placeholder="https://linkedin.com/in/johndoe"
                />
              </div>
              <div className="space-y-2">
                <Label>Company Website</Label>
                <Input
                  value={form.companyWebsite}
                  onChange={(e) => setForm((p) => ({ ...p, companyWebsite: e.target.value }))}
                  placeholder="https://acme.com"
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Creating...' : 'Add & Research'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      {prospects.length > 0 && (
        <div className="mb-4 relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prospects..."
            className="pl-10"
          />
        </div>
      )}

      {/* List */}
      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((p: any) => (
            <Card key={p.id}>
              <CardContent className="p-0">
                <div
                  className="flex cursor-pointer items-center gap-4 p-4"
                  onClick={() => setExpandedId(expandedId === p.id ? null : p.id)}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
                    <User className="h-5 w-5 text-gray-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-gray-900">
                        {p.fullName || 'Unknown'}
                      </p>
                      <Badge variant={statusVariant(p.researchStatus) as any}>
                        {p.researchStatus}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      {p.title && (
                        <span className="flex items-center gap-1">
                          <Briefcase className="h-3 w-3" /> {p.title}
                        </span>
                      )}
                      {p.companyName && (
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" /> {p.companyName}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.signals?.length > 0 && (
                      <Badge variant="secondary" className="gap-1">
                        <Zap className="h-3 w-3" />
                        {p.signals.length} signals
                      </Badge>
                    )}
                    {p.linkedinUrl && (
                      <a
                        href={p.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-gray-400 hover:text-blue-600"
                      >
                        <Linkedin className="h-4 w-4" />
                      </a>
                    )}
                    {p.companyWebsite && (
                      <a
                        href={p.companyWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-gray-400 hover:text-green-600"
                      >
                        <Globe className="h-4 w-4" />
                      </a>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        researchMutation.mutate(p.id);
                      }}
                      disabled={p.researchStatus === 'processing'}
                    >
                      <RefreshCw className={`h-4 w-4 ${p.researchStatus === 'processing' ? 'animate-spin' : ''}`} />
                    </Button>
                    {expandedId === p.id ? (
                      <ChevronUp className="h-4 w-4 text-gray-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                </div>

                {/* Expanded Brief */}
                {expandedId === p.id && (
                  <div className="border-t bg-gray-50">
                    <ProspectBriefPanel
                      workspaceId={workspaceId}
                      prospectId={p.id}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<User className="h-12 w-12" />}
          title="No prospects yet"
          description="Add your first prospect to start researching and generating emails."
          action={
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Prospect
            </Button>
          }
        />
      )}
    </div>
  );
}
