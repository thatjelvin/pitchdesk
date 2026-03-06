import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// ─── Generic fetcher ────────────────────────────────────────────────────────

async function apiFetch<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

function apiPost(url: string, data: unknown) {
  return apiFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

function apiPut(url: string, data: unknown) {
  return apiFetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

function apiPatch(url: string, data: unknown) {
  return apiFetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

// ─── Agency ────────────────────────────────────────────────────────────────

export function useAgency() {
  return useQuery({
    queryKey: ['agency'],
    queryFn: () => apiFetch('/api/agency'),
  });
}

export function useAgencyDashboard() {
  return useQuery({
    queryKey: ['agency', 'dashboard'],
    queryFn: () => apiFetch('/api/agency/dashboard'),
  });
}

export function useUpdateAgency() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => apiPut('/api/agency', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agency'] }),
  });
}

export function useInviteMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { email: string; role: string }) => apiPost('/api/agency/invite', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agency'] }),
  });
}

// ─── Workspaces ────────────────────────────────────────────────────────────

export function useWorkspaces() {
  return useQuery({
    queryKey: ['workspaces'],
    queryFn: () => apiFetch('/api/workspaces'),
  });
}

export function useWorkspace(workspaceId: string) {
  return useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => apiFetch(`/api/workspaces/${workspaceId}`),
    enabled: !!workspaceId,
  });
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; clientName: string }) => apiPost('/api/workspaces', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workspaces'] }),
  });
}

export function useSaveWorkspaceConfig(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => apiPut(`/api/workspaces/${workspaceId}/config`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workspace', workspaceId] }),
  });
}

export function useSaveExampleEmails(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { emails: unknown[] }) =>
      apiPost(`/api/workspaces/${workspaceId}/example-emails`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workspace', workspaceId] }),
  });
}

export function useSaveGuardrails(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => apiPut(`/api/workspaces/${workspaceId}/guardrails`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workspace', workspaceId] }),
  });
}

// ─── Prospects ─────────────────────────────────────────────────────────────

export function useProspects(workspaceId: string) {
  return useQuery({
    queryKey: ['prospects', workspaceId],
    queryFn: () => apiFetch(`/api/workspaces/${workspaceId}/prospects`),
    enabled: !!workspaceId,
  });
}

export function useProspect(workspaceId: string, prospectId: string) {
  return useQuery({
    queryKey: ['prospect', workspaceId, prospectId],
    queryFn: () => apiFetch(`/api/workspaces/${workspaceId}/prospects/${prospectId}`),
    enabled: !!workspaceId && !!prospectId,
  });
}

export function useCreateProspect(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => apiPost(`/api/workspaces/${workspaceId}/prospects`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['prospects', workspaceId] }),
  });
}

export function useResearchProspect(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (prospectId: string) =>
      apiPost(`/api/workspaces/${workspaceId}/prospects/${prospectId}/research`, {}),
    onSuccess: (_d, prospectId) => {
      qc.invalidateQueries({ queryKey: ['prospects', workspaceId] });
      qc.invalidateQueries({ queryKey: ['prospect', workspaceId, prospectId] });
    },
  });
}

// ─── Emails ────────────────────────────────────────────────────────────────

export function useEmails(workspaceId: string) {
  return useQuery({
    queryKey: ['emails', workspaceId],
    queryFn: () => apiFetch(`/api/workspaces/${workspaceId}/emails`),
    enabled: !!workspaceId,
  });
}

export function useEmail(workspaceId: string, emailId: string) {
  return useQuery({
    queryKey: ['email', workspaceId, emailId],
    queryFn: () => apiFetch(`/api/workspaces/${workspaceId}/emails/${emailId}`),
    enabled: !!workspaceId && !!emailId,
  });
}

export function useGenerateEmails(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { prospectId: string; variants?: number }) =>
      apiPost(`/api/workspaces/${workspaceId}/emails/generate`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emails', workspaceId] }),
  });
}

export function useUpdateEmail(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ emailId, ...data }: { emailId: string; subject?: string; body?: string }) =>
      apiPatch(`/api/workspaces/${workspaceId}/emails/${emailId}`, data),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['emails', workspaceId] });
      qc.invalidateQueries({ queryKey: ['email', workspaceId, vars.emailId] });
    },
  });
}

export function useSubmitApproval(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { emailId: string; reviewerEmail: string; contextNote?: string; urgency?: string }) =>
      apiPost(`/api/workspaces/${workspaceId}/emails/${data.emailId}/approve`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emails', workspaceId] }),
  });
}

// ─── Campaigns ─────────────────────────────────────────────────────────────

export function useCampaigns(workspaceId: string) {
  return useQuery({
    queryKey: ['campaigns', workspaceId],
    queryFn: () => apiFetch(`/api/workspaces/${workspaceId}/campaigns`),
    enabled: !!workspaceId,
  });
}

export function useCampaign(workspaceId: string, campaignId: string) {
  return useQuery({
    queryKey: ['campaign', workspaceId, campaignId],
    queryFn: () => apiFetch(`/api/workspaces/${workspaceId}/campaigns/${campaignId}`),
    enabled: !!workspaceId && !!campaignId,
  });
}

export function useCreateCampaign(workspaceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description?: string; goal?: string }) =>
      apiPost(`/api/workspaces/${workspaceId}/campaigns`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns', workspaceId] }),
  });
}

export function useAddCampaignEmails(workspaceId: string, campaignId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (emailIds: string[]) =>
      apiPut(`/api/workspaces/${workspaceId}/campaigns/${campaignId}`, { emailIds }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['campaign', workspaceId, campaignId] });
      qc.invalidateQueries({ queryKey: ['campaigns', workspaceId] });
    },
  });
}

export function useExportCampaign(workspaceId: string, campaignId: string) {
  return useQuery({
    queryKey: ['campaign-export', workspaceId, campaignId],
    queryFn: () => apiFetch(`/api/workspaces/${workspaceId}/campaigns/${campaignId}/export`),
    enabled: false, // only fetch on demand
  });
}
