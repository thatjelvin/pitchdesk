'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  MessageSquare,
  Target,
  Users,
  Mail,
  Shield,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loading } from '@/components/shared/loading';
import { useToast } from '@/hooks/use-toast';

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function fetchWorkspace(id: string) {
  const res = await fetch(`/api/workspaces/${id}`);
  if (!res.ok) throw new Error('Failed to fetch workspace');
  return res.json();
}

async function saveConfig(id: string, data: any) {
  const res = await fetch(`/api/workspaces/${id}/config`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to save config');
  }
  return res.json();
}

async function saveExampleEmails(id: string, emails: any[]) {
  const res = await fetch(`/api/workspaces/${id}/example-emails`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emails }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to save example emails');
  }
  return res.json();
}

async function saveGuardrails(id: string, data: any) {
  const res = await fetch(`/api/workspaces/${id}/guardrails`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to save guardrails');
  }
  return res.json();
}

// ─── Tag Input Component ────────────────────────────────────────────────────

function TagInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
}) {
  const [input, setInput] = useState('');

  const add = () => {
    const trimmed = input.trim();
    if (trimmed && !value.includes(trimmed)) {
      onChange([...value, trimmed]);
      setInput('');
    }
  };

  return (
    <div>
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="flex-1"
        />
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {value.map((tag, i) => (
            <Badge key={i} variant="secondary" className="gap-1">
              {tag}
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="ml-1 hover:text-red-500"
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function ConfigPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const workspaceId = params.workspaceId as string;

  const { data, isLoading } = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => fetchWorkspace(workspaceId),
  });

  // ─── Tone & Voice State ──────────────────────────────────────────────────
  const [toneVoiceDescription, setToneVoiceDescription] = useState('');
  const [toneVoiceStyle, setToneVoiceStyle] = useState('professional');
  const [emailLength, setEmailLength] = useState('medium');
  const [ctaType, setCtaType] = useState('book_meeting');
  const [closingStyle, setClosingStyle] = useState('');

  // ─── Value Propositions State ────────────────────────────────────────────
  const [primaryOffer, setPrimaryOffer] = useState('');
  const [painPointSolved, setPainPointSolved] = useState('');
  const [differentiator, setDifferentiator] = useState('');
  const [socialProof, setSocialProof] = useState('');

  // ─── ICP State ───────────────────────────────────────────────────────────
  const [industries, setIndustries] = useState<string[]>([]);
  const [companySizes, setCompanySizes] = useState<string[]>([]);
  const [roleTitles, setRoleTitles] = useState<string[]>([]);
  const [keyChallenges, setKeyChallenges] = useState<string[]>([]);
  const [buyingTriggers, setBuyingTriggers] = useState<string[]>([]);

  // ─── Example Emails State ────────────────────────────────────────────────
  const [exampleEmails, setExampleEmails] = useState<
    { subject: string; body: string; tags: string[] }[]
  >([{ subject: '', body: '', tags: [] }]);

  // ─── Guardrails State ────────────────────────────────────────────────────
  const [prohibitedTopics, setProhibitedTopics] = useState<string[]>([]);
  const [competitorRestrictions, setCompetitorRestrictions] = useState<string[]>([]);
  const [phraseRestrictions, setPhraseRestrictions] = useState<string[]>([]);

  // Initialize from fetched data
  useEffect(() => {
    if (data?.data?.config) {
      const c = data.data.config;
      setToneVoiceDescription(c.toneVoiceDescription || '');
      setToneVoiceStyle(c.toneVoiceStyle || 'professional');
      if (c.valueProp) {
        setPrimaryOffer(c.valueProp.primaryOffer || '');
        setPainPointSolved(c.valueProp.painPointSolved || '');
        setDifferentiator(c.valueProp.differentiator || '');
        setSocialProof(c.valueProp.socialProof || '');
      }
      if (c.icp) {
        setIndustries(c.icp.industries || []);
        setCompanySizes(c.icp.companySizes || []);
        setRoleTitles(c.icp.roleTitles || []);
        setKeyChallenges(c.icp.keyChallenges || []);
        setBuyingTriggers(c.icp.buyingTriggers || []);
      }
      if (c.preferences) {
        setEmailLength(c.preferences.length || 'medium');
        setCtaType(c.preferences.ctaType || 'book_meeting');
        setClosingStyle(c.preferences.closingStyle || '');
      }
    }
    if (data?.data?.guardrails) {
      const g = data.data.guardrails;
      setProhibitedTopics(g.prohibitedTopics || []);
      setCompetitorRestrictions(g.competitorRestrictions || []);
      setPhraseRestrictions(g.phraseRestrictions || []);
    }
    if (data?.data?.exampleEmails?.length) {
      setExampleEmails(
        data.data.exampleEmails.map((e: any) => ({
          subject: e.subject,
          body: e.body,
          tags: e.tags || [],
        }))
      );
    }
  }, [data]);

  // Mutations
  const configMutation = useMutation({
    mutationFn: (configData: any) => saveConfig(workspaceId, configData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace', workspaceId] });
      toast({ title: 'Configuration saved', variant: 'success' as any });
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  const emailsMutation = useMutation({
    mutationFn: (emails: any[]) => saveExampleEmails(workspaceId, emails),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace', workspaceId] });
      toast({ title: 'Example emails saved', variant: 'success' as any });
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  const guardrailsMutation = useMutation({
    mutationFn: (data: any) => saveGuardrails(workspaceId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace', workspaceId] });
      toast({ title: 'Guardrails saved', variant: 'success' as any });
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    },
  });

  const handleSaveConfig = () => {
    configMutation.mutate({
      toneVoiceDescription,
      toneVoiceStyle,
      valueProp: { primaryOffer, painPointSolved, differentiator, socialProof },
      icp: { industries, companySizes, roleTitles, keyChallenges, buyingTriggers },
      preferences: { length: emailLength, ctaType, closingStyle },
    });
  };

  const handleSaveEmails = () => {
    const valid = exampleEmails.filter((e) => e.subject.trim() && e.body.trim());
    if (valid.length < 1) {
      toast({ title: 'Add at least one example email', variant: 'destructive' });
      return;
    }
    emailsMutation.mutate(valid);
  };

  const handleSaveGuardrails = () => {
    guardrailsMutation.mutate({
      prohibitedTopics,
      competitorRestrictions,
      phraseRestrictions,
    });
  };

  if (isLoading) return <Loading message="Loading config..." />;

  const ws = data?.data;
  const completeness = ws?.configCompletenessScore || 0;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          href={`/dashboard/workspaces/${workspaceId}`}
          className="mb-4 inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to workspace
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Client DNA — {ws?.clientName}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Configure the AI to match your client&apos;s voice, values, and targeting.
            </p>
          </div>
          <Badge
            variant={completeness >= 80 ? 'success' : completeness >= 60 ? 'warning' : 'destructive'}
          >
            {completeness}% Complete
          </Badge>
        </div>
        <div className="mt-3">
          <Progress value={completeness} />
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="tone" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="tone" className="gap-2">
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">Tone & Voice</span>
          </TabsTrigger>
          <TabsTrigger value="value" className="gap-2">
            <Target className="h-4 w-4" />
            <span className="hidden sm:inline">Value Props</span>
          </TabsTrigger>
          <TabsTrigger value="icp" className="gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">ICP</span>
          </TabsTrigger>
          <TabsTrigger value="examples" className="gap-2">
            <Mail className="h-4 w-4" />
            <span className="hidden sm:inline">Examples</span>
          </TabsTrigger>
          <TabsTrigger value="guardrails" className="gap-2">
            <Shield className="h-4 w-4" />
            <span className="hidden sm:inline">Guardrails</span>
          </TabsTrigger>
        </TabsList>

        {/* ─── Tone & Voice Tab ──────────────────────────────────────────────── */}
        <TabsContent value="tone">
          <Card>
            <CardHeader>
              <CardTitle>Tone & Voice</CardTitle>
              <CardDescription>
                Define how emails should sound. The AI will match this tone consistently.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Communication Style</Label>
                <Select value={toneVoiceStyle} onValueChange={setToneVoiceStyle}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="aggressive">Aggressive</SelectItem>
                    <SelectItem value="consultative">Consultative</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Brand Voice Description</Label>
                <Textarea
                  value={toneVoiceDescription}
                  onChange={(e) => setToneVoiceDescription(e.target.value)}
                  placeholder="Describe how this client communicates in their emails. Include specific phrases they like, their level of formality, humor preference, etc. (min 100 characters)"
                  rows={6}
                />
                <p className="text-xs text-gray-500">
                  {toneVoiceDescription.length}/100 characters minimum
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Email Length Preference</Label>
                  <Select value={emailLength} onValueChange={setEmailLength}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="short">Short (50-100 words)</SelectItem>
                      <SelectItem value="medium">Medium (100-200 words)</SelectItem>
                      <SelectItem value="long">Long (200-300 words)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>CTA Type</Label>
                  <Select value={ctaType} onValueChange={setCtaType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="book_meeting">Book a Meeting</SelectItem>
                      <SelectItem value="reply_info">Reply for Info</SelectItem>
                      <SelectItem value="download_resource">Download Resource</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Preferred Closing Style</Label>
                <Input
                  value={closingStyle}
                  onChange={(e) => setClosingStyle(e.target.value)}
                  placeholder='e.g., "Best," or "Talk soon," or "Cheers,"'
                />
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSaveConfig} disabled={configMutation.isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {configMutation.isPending ? 'Saving...' : 'Save Tone & Voice'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Value Propositions Tab ────────────────────────────────────────── */}
        <TabsContent value="value">
          <Card>
            <CardHeader>
              <CardTitle>Value Propositions</CardTitle>
              <CardDescription>
                What makes this client unique? The AI uses these to craft compelling emails.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Primary Offer</Label>
                <Textarea
                  value={primaryOffer}
                  onChange={(e) => setPrimaryOffer(e.target.value)}
                  placeholder="What does the client sell or offer? Be specific about the core product/service."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Pain Point Solved</Label>
                <Textarea
                  value={painPointSolved}
                  onChange={(e) => setPainPointSolved(e.target.value)}
                  placeholder="What specific problem does this solve for their customers?"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Key Differentiator</Label>
                <Textarea
                  value={differentiator}
                  onChange={(e) => setDifferentiator(e.target.value)}
                  placeholder="What makes them different from competitors?"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Social Proof</Label>
                <Textarea
                  value={socialProof}
                  onChange={(e) => setSocialProof(e.target.value)}
                  placeholder="Key metrics, case studies, testimonials, or notable clients."
                  rows={3}
                />
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSaveConfig} disabled={configMutation.isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {configMutation.isPending ? 'Saving...' : 'Save Value Props'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── ICP Tab ───────────────────────────────────────────────────────── */}
        <TabsContent value="icp">
          <Card>
            <CardHeader>
              <CardTitle>Ideal Customer Profile</CardTitle>
              <CardDescription>
                Define who the client wants to reach. The AI uses this to score prospect relevance.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Target Industries</Label>
                <TagInput
                  value={industries}
                  onChange={setIndustries}
                  placeholder="Type an industry and press Enter (e.g., SaaS, Healthcare)"
                />
              </div>

              <div className="space-y-2">
                <Label>Company Sizes</Label>
                <TagInput
                  value={companySizes}
                  onChange={setCompanySizes}
                  placeholder="E.g., 11-50, 51-200, 201-500"
                />
              </div>

              <div className="space-y-2">
                <Label>Target Role Titles</Label>
                <TagInput
                  value={roleTitles}
                  onChange={setRoleTitles}
                  placeholder="E.g., VP of Sales, Head of Growth, CTO"
                />
              </div>

              <div className="space-y-2">
                <Label>Key Challenges</Label>
                <TagInput
                  value={keyChallenges}
                  onChange={setKeyChallenges}
                  placeholder="E.g., Low response rates, Scaling outreach"
                />
              </div>

              <div className="space-y-2">
                <Label>Buying Triggers</Label>
                <TagInput
                  value={buyingTriggers}
                  onChange={setBuyingTriggers}
                  placeholder="E.g., Just raised funding, Hired new CRO"
                />
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSaveConfig} disabled={configMutation.isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {configMutation.isPending ? 'Saving...' : 'Save ICP'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Example Emails Tab ────────────────────────────────────────────── */}
        <TabsContent value="examples">
          <Card>
            <CardHeader>
              <CardTitle>Example Emails</CardTitle>
              <CardDescription>
                Paste example cold emails this client has sent or approves of.
                The AI learns the client&apos;s style from these.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {exampleEmails.map((email, i) => (
                <div key={i} className="rounded-lg border p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Example Email {i + 1}</Label>
                    {exampleEmails.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setExampleEmails(exampleEmails.filter((_, j) => j !== i))
                        }
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="Subject line"
                    value={email.subject}
                    onChange={(e) => {
                      const next = [...exampleEmails];
                      next[i] = { ...next[i], subject: e.target.value };
                      setExampleEmails(next);
                    }}
                  />
                  <Textarea
                    placeholder="Email body..."
                    rows={5}
                    value={email.body}
                    onChange={(e) => {
                      const next = [...exampleEmails];
                      next[i] = { ...next[i], body: e.target.value };
                      setExampleEmails(next);
                    }}
                  />
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setExampleEmails([...exampleEmails, { subject: '', body: '', tags: [] }])
                }
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Another Email
              </Button>

              <div className="flex justify-end">
                <Button onClick={handleSaveEmails} disabled={emailsMutation.isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {emailsMutation.isPending ? 'Saving...' : 'Save Example Emails'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Guardrails Tab ────────────────────────────────────────────────── */}
        <TabsContent value="guardrails">
          <Card>
            <CardHeader>
              <CardTitle>Guardrails</CardTitle>
              <CardDescription>
                Set boundaries for the AI. These rules prevent unwanted content in generated emails.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Prohibited Topics</Label>
                <TagInput
                  value={prohibitedTopics}
                  onChange={setProhibitedTopics}
                  placeholder="Topics the AI must never mention (e.g., competitor X, pricing)"
                />
              </div>

              <div className="space-y-2">
                <Label>Competitor Restrictions</Label>
                <TagInput
                  value={competitorRestrictions}
                  onChange={setCompetitorRestrictions}
                  placeholder="Competitor names to avoid (e.g., Acme, BigCorp)"
                />
              </div>

              <div className="space-y-2">
                <Label>Banned Phrases</Label>
                <TagInput
                  value={phraseRestrictions}
                  onChange={setPhraseRestrictions}
                  placeholder='Phrases to never use (e.g., "industry leader", "synergy")'
                />
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSaveGuardrails} disabled={guardrailsMutation.isPending}>
                  <Save className="mr-2 h-4 w-4" />
                  {guardrailsMutation.isPending ? 'Saving...' : 'Save Guardrails'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
