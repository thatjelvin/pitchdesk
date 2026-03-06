'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  CheckCircle2,
  XCircle,
  Edit3,
  Clock,
  AlertTriangle,
  User,
  Building2,
  Briefcase,
  Star,
  ShieldCheck,
} from 'lucide-react';

// ─── Inline styles (no auth, no providers — standalone public page) ─────────

const scoreColor = (score: number) =>
  score >= 80 ? 'text-green-700' : score >= 60 ? 'text-yellow-700' : 'text-red-700';

const scoreBg = (score: number) =>
  score >= 80 ? 'bg-green-50' : score >= 60 ? 'bg-yellow-50' : 'bg-red-50';

// ─── Types ──────────────────────────────────────────────────────────────────

interface ApprovalData {
  id: string;
  status: string;
  urgency: string;
  reviewerEmail: string;
  reviewerName: string | null;
  contextNote: string | null;
  expiresAt: string;
  createdAt: string;
  email: {
    subject: string;
    body: string;
    angle: string;
    personalizationScore: number;
    scoreBreakdown: {
      signalUsage: number;
      relevance: number;
      toneMatch: number;
      specificity: number;
    };
    prospect: {
      fullName: string | null;
      title: string | null;
      company: string | null;
    };
  };
  workspace: {
    name: string;
    clientName: string;
    branding: Record<string, unknown>;
  };
}

// ─── Page Component ─────────────────────────────────────────────────────────

export default function ReviewPage() {
  const params = useParams();
  const token = params.token as string;

  const [approval, setApproval] = useState<ApprovalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedAction, setSubmittedAction] = useState<string>('');

  // Edit mode state
  const [action, setAction] = useState<'approve' | 'approve_with_edits' | 'reject' | null>(null);
  const [editedSubject, setEditedSubject] = useState('');
  const [editedContent, setEditedContent] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewerName, setReviewerName] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/public/review/${token}`);
        if (res.status === 410) {
          setError('This approval link has expired.');
          return;
        }
        if (res.status === 404) {
          setError('Approval link not found.');
          return;
        }
        if (!res.ok) {
          setError('Failed to load review.');
          return;
        }
        const result = await res.json();
        const data = result.data;
        setApproval(data);
        setEditedSubject(data.email.subject);
        setEditedContent(data.email.body);
        setReviewerName(data.reviewerName || '');
      } catch {
        setError('Something went wrong loading this review.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  const handleSubmit = async () => {
    if (!action) return;
    setSubmitting(true);

    try {
      const payload: Record<string, unknown> = { action, reviewerName: reviewerName || undefined };
      if (action === 'approve_with_edits') {
        payload.editedSubject = editedSubject;
        payload.editedContent = editedContent;
      }
      if (action === 'reject') {
        payload.rejectionReason = rejectionReason || undefined;
      }

      const res = await fetch(`/api/public/review/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || 'Failed to submit review.');
        return;
      }

      setSubmitted(true);
      setSubmittedAction(action);
    } catch {
      setError('Something went wrong submitting your review.');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Loading ────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="text-gray-500">Loading review...</p>
        </div>
      </div>
    );
  }

  // ─── Error ──────────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="mx-auto max-w-md rounded-xl bg-white p-8 shadow-sm text-center">
          <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-yellow-500" />
          <h2 className="text-xl font-bold text-gray-900">Unable to Load Review</h2>
          <p className="mt-2 text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  // ─── Already processed or submitted ─────────────────────────────────────

  if (submitted || (approval && approval.status !== 'pending')) {
    const displayAction = submitted ? submittedAction : approval?.status;
    const isApproved = displayAction === 'approve' || displayAction === 'approved';
    const isEdited = displayAction === 'approve_with_edits' || displayAction === 'approved_with_edits';
    const isRejected = displayAction === 'reject' || displayAction === 'rejected';

    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="mx-auto max-w-md rounded-xl bg-white p-8 shadow-sm text-center">
          {isApproved || isEdited ? (
            <>
              <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-green-500" />
              <h2 className="text-2xl font-bold text-gray-900">
                {isEdited ? 'Approved with Edits' : 'Approved'}
              </h2>
              <p className="mt-2 text-gray-600">
                Thank you for reviewing this email. Your feedback has been recorded.
              </p>
            </>
          ) : isRejected ? (
            <>
              <XCircle className="mx-auto mb-4 h-16 w-16 text-red-500" />
              <h2 className="text-2xl font-bold text-gray-900">Rejected</h2>
              <p className="mt-2 text-gray-600">
                Thank you for your feedback. The team will revise this email.
              </p>
            </>
          ) : (
            <>
              <Clock className="mx-auto mb-4 h-16 w-16 text-gray-400" />
              <h2 className="text-2xl font-bold text-gray-900">Review Processed</h2>
              <p className="mt-2 text-gray-600">This review has already been processed.</p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (!approval) return null;

  const { email, workspace } = approval;
  const bd = email.scoreBreakdown;

  // ─── Main Review UI ────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-indigo-600" />
            <span className="text-lg font-bold text-gray-900">OutPitch</span>
          </div>
          <div className="text-right text-sm text-gray-500">
            <p>{workspace.clientName || workspace.name}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        {/* Urgency banner */}
        {approval.urgency === 'urgent' && (
          <div className="mb-6 rounded-lg bg-amber-50 border border-amber-200 p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <div>
              <p className="text-sm font-medium text-amber-800">Urgent Review Requested</p>
              <p className="text-xs text-amber-600">Please review this email as soon as possible.</p>
            </div>
          </div>
        )}

        {/* Context note */}
        {approval.contextNote && (
          <div className="mb-6 rounded-lg bg-blue-50 border border-blue-200 p-4">
            <p className="text-sm font-medium text-blue-800">Note from your team</p>
            <p className="mt-1 text-sm text-blue-700">{approval.contextNote}</p>
          </div>
        )}

        {/* Prospect card */}
        <div className="mb-6 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">
            Prospect
          </h2>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
              <User className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-semibold text-gray-900">
                {email.prospect.fullName || 'Unknown'}
              </p>
              <div className="flex items-center gap-3 text-sm text-gray-500">
                {email.prospect.title && (
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5" />
                    {email.prospect.title}
                  </span>
                )}
                {email.prospect.company && (
                  <span className="flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" />
                    {email.prospect.company}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Score & Email */}
        <div className="mb-6 grid gap-6 lg:grid-cols-3">
          {/* Score */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">
              Personalization Score
            </h2>
            <div className={`mb-4 text-center rounded-lg p-4 ${scoreBg(email.personalizationScore)}`}>
              <p className={`text-4xl font-bold ${scoreColor(email.personalizationScore)}`}>
                {email.personalizationScore}
              </p>
              <p className="text-xs text-gray-500">out of 100</p>
            </div>
            <div className="space-y-2 text-sm">
              <ScoreBar label="Signal Usage" value={bd.signalUsage} max={30} />
              <ScoreBar label="Relevance" value={bd.relevance} max={30} />
              <ScoreBar label="Tone Match" value={bd.toneMatch} max={20} />
              <ScoreBar label="Specificity" value={bd.specificity} max={20} />
            </div>
            <div className="mt-4 rounded-lg bg-gray-50 p-2 text-center">
              <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-700">
                {formatAngle(email.angle)}
              </span>
            </div>
          </div>

          {/* Email content */}
          <div className="lg:col-span-2 rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">
              Email Preview
            </h2>

            {action === 'approve_with_edits' ? (
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Subject</label>
                  <input
                    type="text"
                    className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    value={editedSubject}
                    onChange={(e) => setEditedSubject(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Body</label>
                  <textarea
                    className="w-full rounded-lg border border-gray-300 p-3 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    value={editedContent}
                    onChange={(e) => setEditedContent(e.target.value)}
                    rows={12}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-lg border bg-gray-50 p-5">
                <p className="mb-3 text-base font-semibold text-gray-900">
                  Subject: {email.subject}
                </p>
                <div className="border-t pt-3">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                    {email.body}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action area */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">
            Your Decision
          </h2>

          {/* Reviewer name */}
          <div className="mb-4">
            <label className="mb-1 block text-xs font-medium text-gray-600">
              Your Name (optional)
            </label>
            <input
              type="text"
              className="w-full max-w-xs rounded-lg border border-gray-300 p-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Jane Smith"
            />
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => { setAction('approve'); }}
              className={`flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium transition-colors ${
                action === 'approve'
                  ? 'bg-green-600 text-white ring-2 ring-green-300'
                  : 'bg-green-50 text-green-700 hover:bg-green-100'
              }`}
            >
              <CheckCircle2 className="h-5 w-5" />
              Approve
            </button>
            <button
              onClick={() => { setAction('approve_with_edits'); }}
              className={`flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium transition-colors ${
                action === 'approve_with_edits'
                  ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              <Edit3 className="h-5 w-5" />
              Approve with Edits
            </button>
            <button
              onClick={() => { setAction('reject'); }}
              className={`flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium transition-colors ${
                action === 'reject'
                  ? 'bg-red-600 text-white ring-2 ring-red-300'
                  : 'bg-red-50 text-red-700 hover:bg-red-100'
              }`}
            >
              <XCircle className="h-5 w-5" />
              Reject
            </button>
          </div>

          {/* Rejection reason */}
          {action === 'reject' && (
            <div className="mt-4">
              <label className="mb-1 block text-xs font-medium text-gray-600">
                Reason for rejection (optional)
              </label>
              <textarea
                className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
                placeholder="Please describe why this email should be revised..."
              />
            </div>
          )}

          {/* Submit */}
          {action && (
            <div className="mt-6 flex items-center gap-4">
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
              <button
                onClick={() => {
                  setAction(null);
                  setEditedSubject(email.subject);
                  setEditedContent(email.body);
                  setRejectionReason('');
                }}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="mt-8 text-center text-xs text-gray-400">
          <p>
            Expires{' '}
            {new Date(approval.expiresAt).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
          <p className="mt-1">Powered by OutPitch</p>
        </footer>
      </main>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function ScoreBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.round((value / max) * 100);
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-600">
        <span>{label}</span>
        <span>
          {value}/{max}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-200">
        <div
          className="h-full rounded-full bg-indigo-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function formatAngle(angle: string): string {
  const map: Record<string, string> = {
    growth_hiring: 'Growth & Hiring',
    new_role: 'New Role',
    industry_trend: 'Industry Trend',
    pain_indicator: 'Pain Indicator',
    funding_event: 'Funding Event',
    expansion: 'Expansion',
    engagement_opportunity: 'Engagement',
  };
  return map[angle] || angle;
}
