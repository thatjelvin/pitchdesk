'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Send,
  Edit3,
  Save,
  X,
  Sparkles,
  Filter,
  Mail as MailIcon,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { ScoreBadge, ScoreBreakdown } from '@/components/shared/score-badge';
import { Loading, EmptyState } from '@/components/shared/loading';
import { useToast } from '@/hooks/use-toast';

// ─── Fetchers ────────────────────────────────────────────────────────────────

async function fetchEmails(wsId: string) {
  const res = await fetch(`/api/workspaces/${wsId}/emails`);
  if (!res.ok) throw new Error('Failed to fetch emails');
  return res.json();
}

async function fetchProspects(wsId: string) {
  const res = await fetch(`/api/workspaces/${wsId}/prospects`);
  if (!res.ok) throw new Error('Failed to fetch prospects');
  return res.json();
}

async function generateEmails(wsId: string, data: any) {
  const res = await fetch(`/api/workspaces/${wsId}/emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to generate emails');
  }
  return res.json();
}

async function updateEmail(wsId: string, emailId: string, data: any) {
  const res = await fetch(`/api/workspaces/${wsId}/emails/${emailId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update email');
  return res.json();
}

async function submitForApproval(wsId: string, emailId: string, data: any) {
  const res = await fetch(`/api/workspaces/${wsId}/emails/${emailId}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to submit for approval');
  }
  return res.json();
}

// ─── Angle Display ──────────────────────────────────────────────────────────

const angleLabels: Record<string, string> = {
  growth_hiring: 'Growth / Hiring',
  new_role: 'New Role',
  industry_trend: 'Industry Trend',
  pain_indicator: 'Pain Indicator',
  funding_event: 'Funding Event',
  expansion: 'Expansion',
  engagement_opportunity: 'Engagement',
};

const angleColors: Record<string, string> = {
  growth_hiring: 'bg-purple-100 text-purple-800',
  new_role: 'bg-blue-100 text-blue-800',
  industry_trend: 'bg-yellow-100 text-yellow-800',
  pain_indicator: 'bg-red-100 text-red-800',
  funding_event: 'bg-green-100 text-green-800',
  expansion: 'bg-cyan-100 text-cyan-800',
  engagement_opportunity: 'bg-pink-100 text-pink-800',
};

const statusVariant: Record<string, string> = {
  draft: 'secondary',
  in_review: 'warning',
  approved: 'success',
  rejected: 'destructive',
};

// ─── Email Detail Panel ─────────────────────────────────────────────────────

function EmailDetail({
  email,
  workspaceId,
  onClose,
}: {
  email: any;
  workspaceId: string;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [subject, setSubject] = useState(email.subject);
  const [body, setBody] = useState(email.body);
  const [approvalEmail, setApprovalEmail] = useState('');
  const [approvalDialog, setApprovalDialog] = useState(false);

  const editMutation = useMutation({
    mutationFn: () => updateEmail(workspaceId, email.id, { subject, body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails', workspaceId] });
      setEditing(false);
      toast({ title: 'Email updated' });
    },
  });

  const approvalMutation = useMutation({
    mutationFn: () =>
      submitForApproval(workspaceId, email.id, {
        reviewerEmail: approvalEmail,
      }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['emails', workspaceId] });
      setApprovalDialog(false);
      toast({ title: 'Sent for approval', description: `Review link: ${data.data?.reviewUrl || 'generated'}` });
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  const score = email.personalizationScore || 0;
  const breakdown = email.scoreBreakdown || {};

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ScoreBadge score={score} />
          <div>
            <Badge className={angleColors[email.angle] || 'bg-gray-100'}>
              {angleLabels[email.angle] || email.angle}
            </Badge>
            <Badge variant={statusVariant[email.status] as any} className="ml-2">
              {email.status}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          {email.status === 'draft' && (
            <>
              {editing ? (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSubject(email.subject);
                      setBody(email.body);
                      setEditing(false);
                    }}
                  >
                    <X className="mr-1 h-3 w-3" /> Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => editMutation.mutate()}
                    disabled={editMutation.isPending}
                  >
                    <Save className="mr-1 h-3 w-3" /> Save
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                  <Edit3 className="mr-1 h-3 w-3" /> Edit
                </Button>
              )}
              <Dialog open={approvalDialog} onOpenChange={setApprovalDialog}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Send className="mr-1 h-3 w-3" /> Submit for Approval
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Submit for Client Approval</DialogTitle>
                    <DialogDescription>
                      Send a magic link to the client to review this email.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Reviewer Email</Label>
                      <Input
                        type="email"
                        value={approvalEmail}
                        onChange={(e) => setApprovalEmail(e.target.value)}
                        placeholder="client@company.com"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setApprovalDialog(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={() => approvalMutation.mutate()}
                      disabled={approvalMutation.isPending || !approvalEmail}
                    >
                      {approvalMutation.isPending ? 'Sending...' : 'Send Review Link'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </div>

      <Separator />

      {/* Subject */}
      <div>
        <Label className="text-xs text-gray-500">Subject</Label>
        {editing ? (
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-1" />
        ) : (
          <p className="mt-1 text-sm font-medium">{email.subject}</p>
        )}
      </div>

      {/* Body */}
      <div>
        <Label className="text-xs text-gray-500">Body</Label>
        {editing ? (
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={10}
            className="mt-1 font-mono text-sm"
          />
        ) : (
          <div className="mt-1 whitespace-pre-wrap rounded-md bg-white p-4 text-sm leading-relaxed border">
            {email.body}
          </div>
        )}
      </div>

      {/* Score Breakdown */}
      {breakdown && Object.keys(breakdown).length > 0 && (
        <div>
          <Label className="text-xs text-gray-500">Score Breakdown</Label>
          <div className="mt-2">
            <ScoreBreakdown breakdown={breakdown} />
          </div>
        </div>
      )}

      {/* Prospect info */}
      {email.prospect && (
        <div className="rounded-md bg-gray-50 p-3">
          <p className="text-xs font-medium text-gray-500">Prospect</p>
          <p className="text-sm">
            {email.prospect.fullName || 'Unknown'}{' '}
            {email.prospect.title && <span className="text-gray-500">— {email.prospect.title}</span>}
          </p>
          {email.prospect.companyName && (
            <p className="text-xs text-gray-500">{email.prospect.companyName}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function EmailsPage() {
  const params = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const workspaceId = params.workspaceId as string;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEmail, setSelectedEmail] = useState<any>(null);
  const [genDialog, setGenDialog] = useState(false);
  const [genForm, setGenForm] = useState({
    prospectId: '',
    numberOfVariants: 3,
    preferredAngles: [] as string[],
  });

  const { data: emailsData, isLoading: emailsLoading } = useQuery({
    queryKey: ['emails', workspaceId],
    queryFn: () => fetchEmails(workspaceId),
  });

  const { data: prospectsData } = useQuery({
    queryKey: ['prospects', workspaceId],
    queryFn: () => fetchProspects(workspaceId),
  });

  const genMutation = useMutation({
    mutationFn: (d: any) => generateEmails(workspaceId, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emails', workspaceId] });
      setGenDialog(false);
      toast({ title: 'Emails generated!' });
    },
    onError: (err: Error) => {
      toast({ title: 'Generation failed', description: err.message, variant: 'destructive' });
    },
  });

  const handleGenerate = () => {
    if (!genForm.prospectId) {
      toast({ title: 'Select a prospect', variant: 'destructive' });
      return;
    }
    genMutation.mutate(genForm);
  };

  if (emailsLoading) return <Loading message="Loading emails..." />;

  const emails = emailsData?.data || [];
  const prospects = prospectsData?.data || [];

  const filtered = emails.filter((e: any) => {
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        (e.subject || '').toLowerCase().includes(s) ||
        (e.prospect?.fullName || '').toLowerCase().includes(s)
      );
    }
    return true;
  });

  return (
    <div className="flex h-full">
      {/* Email List */}
      <div className={`flex-1 overflow-auto ${selectedEmail ? 'hidden lg:block lg:max-w-md lg:border-r' : ''}`}>
        <div className="p-6">
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Emails</h1>
              <p className="mt-1 text-sm text-gray-500">
                {emails.length} email{emails.length !== 1 ? 's' : ''} generated
              </p>
            </div>
            <Dialog open={genDialog} onOpenChange={setGenDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Generate Emails</DialogTitle>
                  <DialogDescription>
                    Select a prospect and configure generation settings.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Prospect</Label>
                    <Select
                      value={genForm.prospectId}
                      onValueChange={(v) => setGenForm((p) => ({ ...p, prospectId: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a prospect" />
                      </SelectTrigger>
                      <SelectContent>
                        {prospects
                          .filter((p: any) => p.researchStatus === 'completed')
                          .map((p: any) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.fullName || p.companyName || 'Unknown'}{' '}
                              {p.companyName ? `(${p.companyName})` : ''}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Number of Variants</Label>
                    <Select
                      value={String(genForm.numberOfVariants)}
                      onValueChange={(v) =>
                        setGenForm((p) => ({ ...p, numberOfVariants: parseInt(v) }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {n} variant{n > 1 ? 's' : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setGenDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleGenerate} disabled={genMutation.isPending}>
                    {genMutation.isPending ? 'Generating...' : 'Generate'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Filters */}
          <div className="mb-4 flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search emails..."
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="in_review">In Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Email Items */}
          {filtered.length > 0 ? (
            <div className="space-y-2">
              {filtered.map((email: any) => (
                <div
                  key={email.id}
                  onClick={() => setSelectedEmail(email)}
                  className={`cursor-pointer rounded-lg border p-3 transition-colors hover:bg-gray-50 ${
                    selectedEmail?.id === email.id ? 'border-indigo-300 bg-indigo-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ScoreBadge score={email.personalizationScore} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {email.subject}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>{email.prospect?.fullName || 'Unknown'}</span>
                        <Badge
                          className={`text-[10px] ${angleColors[email.angle] || ''}`}
                        >
                          {angleLabels[email.angle] || email.angle}
                        </Badge>
                      </div>
                    </div>
                    <Badge variant={statusVariant[email.status] as any}>
                      {email.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<MailIcon className="h-12 w-12" />}
              title="No emails yet"
              description="Generate your first batch of personalized emails."
              action={
                <Button onClick={() => setGenDialog(true)}>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Emails
                </Button>
              }
            />
          )}
        </div>
      </div>

      {/* Email Detail Panel */}
      {selectedEmail && (
        <div className="flex-1 overflow-auto border-l bg-white">
          <div className="p-6">
            <div className="mb-4 flex items-center justify-between lg:hidden">
              <Button variant="ghost" size="sm" onClick={() => setSelectedEmail(null)}>
                ← Back to list
              </Button>
            </div>
            <EmailDetail
              email={selectedEmail}
              workspaceId={workspaceId}
              onClose={() => setSelectedEmail(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
