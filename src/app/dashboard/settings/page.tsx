'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Users,
  Plus,
  Palette,
  Mail,
  Trash2,
  Crown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Loading } from '@/components/shared/loading';
import { useToast } from '@/hooks/use-toast';

// ─── Fetchers ────────────────────────────────────────────────────────────────

async function fetchAgency() {
  const res = await fetch('/api/agency');
  if (!res.ok) throw new Error('Failed to fetch agency');
  return res.json();
}

async function updateAgency(data: Record<string, unknown>) {
  const res = await fetch('/api/agency', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update agency');
  return res.json();
}

async function inviteMember(data: { email: string; role: string }) {
  const res = await fetch('/api/agency/invite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to invite member');
  }
  return res.json();
}

// ─── Role badge color ─────────────────────────────────────────────────────

const roleBadge: Record<string, string> = {
  agency_admin: 'default',
  agency_member: 'secondary',
  client_reviewer: 'outline',
};

// ─── Settings Page ─────────────────────────────────────────────────────────

export default function SettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['agency'],
    queryFn: fetchAgency,
  });

  const [name, setName] = useState('');
  const [brandColor, setBrandColor] = useState('#6366f1');
  const [logo, setLogo] = useState('');
  const [initialized, setInitialized] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('agency_member');

  // Init from fetched data
  const agency = data?.data;
  if (agency && !initialized) {
    setName(agency.name || '');
    setBrandColor(agency.brandColor || '#6366f1');
    setLogo(agency.logo || '');
    setInitialized(true);
  }

  const updateMutation = useMutation({
    mutationFn: () => updateAgency({ name, brandColor, logo: logo || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agency'] });
      toast({ title: 'Settings saved' });
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  const inviteMutation = useMutation({
    mutationFn: () => inviteMember({ email: inviteEmail, role: inviteRole }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agency'] });
      setInviteOpen(false);
      setInviteEmail('');
      toast({ title: 'Invitation sent' });
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  if (isLoading) return <Loading message="Loading settings..." />;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your agency settings and team members.</p>
      </div>

      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">
            <Building2 className="mr-2 h-4 w-4" />
            General
          </TabsTrigger>
          <TabsTrigger value="team">
            <Users className="mr-2 h-4 w-4" />
            Team
          </TabsTrigger>
        </TabsList>

        {/* General */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>Agency Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Agency Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Brand Color</Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="h-10 w-10 cursor-pointer rounded border"
                  />
                  <Input
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="max-w-[120px]"
                    placeholder="#6366f1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Logo URL</Label>
                <Input
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  placeholder="https://example.com/logo.png"
                />
                {logo && (
                  <div className="mt-2 h-12 w-12 overflow-hidden rounded-lg border">
                    <img src={logo} alt="Logo" className="h-full w-full object-contain" />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button
                  onClick={() => updateMutation.mutate()}
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Info card */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Agency Info</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-600 space-y-2">
              <p>
                <strong>Slug:</strong> {agency?.slug || '—'}
              </p>
              <p>
                <strong>Plan:</strong>{' '}
                <Badge variant="secondary">{agency?.billingStatus || 'trial'}</Badge>
              </p>
              {agency?.trialEndsAt && (
                <p>
                  <strong>Trial Ends:</strong>{' '}
                  {new Date(agency.trialEndsAt).toLocaleDateString()}
                </p>
              )}
              <p>
                <strong>Created:</strong>{' '}
                {agency?.createdAt
                  ? new Date(agency.createdAt).toLocaleDateString()
                  : '—'}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Team */}
        <TabsContent value="team">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Team Members</CardTitle>
                <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="mr-2 h-4 w-4" />
                      Invite
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Invite Team Member</DialogTitle>
                      <DialogDescription>
                        Send an invitation to join your agency.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Email</Label>
                        <Input
                          type="email"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          placeholder="name@example.com"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Role</Label>
                        <select
                          className="w-full rounded-lg border border-gray-200 p-2 text-sm"
                          value={inviteRole}
                          onChange={(e) => setInviteRole(e.target.value)}
                        >
                          <option value="agency_member">Member</option>
                          <option value="agency_admin">Admin</option>
                          <option value="client_reviewer">Client Reviewer</option>
                        </select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setInviteOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        onClick={() => inviteMutation.mutate()}
                        disabled={!inviteEmail || inviteMutation.isPending}
                      >
                        {inviteMutation.isPending ? 'Sending...' : 'Send Invite'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {agency?.members?.length > 0 ? (
                <div className="divide-y">
                  {agency.members.map((m: any) => (
                    <div key={m.id} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-600">
                          {(m.user?.name || m.user?.email || '?').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {m.user?.name || m.user?.email || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500">{m.user?.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {m.userId === agency.ownerId && (
                          <Crown className="h-4 w-4 text-amber-500" />
                        )}
                        <Badge variant={roleBadge[m.role] as any}>{m.role}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400">
                  No team members yet. Invite your first team member above.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
