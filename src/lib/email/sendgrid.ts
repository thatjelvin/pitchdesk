/**
 * SendGrid email sending stub.
 *
 * Set SENDGRID_API_KEY and SENDGRID_FROM_EMAIL in your environment.
 * Falls back to console logging if no API key is configured.
 */

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || 'noreply@outpitch.dev';
const FROM_NAME = process.env.SENDGRID_FROM_NAME || 'OutPitch';

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  tags?: string[];
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Send a transactional email via SendGrid.
 * Falls back to console logging if SENDGRID_API_KEY is not set.
 */
export async function sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
  if (!SENDGRID_API_KEY) {
    console.warn('[Email] No SENDGRID_API_KEY — logging email instead of sending');
    console.log(`  To: ${options.to}`);
    console.log(`  Subject: ${options.subject}`);
    console.log(`  Body: ${options.text || options.html.slice(0, 200)}...`);
    return { success: true, messageId: `mock-${Date.now()}` };
  }

  try {
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SENDGRID_API_KEY}`,
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: options.to }] }],
        from: { email: FROM_EMAIL, name: FROM_NAME },
        reply_to: options.replyTo ? { email: options.replyTo } : undefined,
        subject: options.subject,
        content: [
          ...(options.text ? [{ type: 'text/plain', value: options.text }] : []),
          { type: 'text/html', value: options.html },
        ],
        categories: options.tags,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      return { success: false, error: `SendGrid error (${res.status}): ${err}` };
    }

    const messageId = res.headers.get('X-Message-Id') || `sg-${Date.now()}`;
    return { success: true, messageId };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

/**
 * Send an approval review link to a client reviewer.
 */
export async function sendApprovalEmail(
  reviewerEmail: string,
  reviewerName: string | null,
  token: string,
  emailSubject: string,
  prospectName: string,
  workspaceName: string,
  contextNote?: string,
): Promise<SendEmailResult> {
  const appUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const reviewUrl = `${appUrl}/review/${token}`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #6366f1; font-size: 24px;">OutPitch</h1>
      </div>
      <p>Hi ${reviewerName || 'there'},</p>
      <p>An email needs your review for <strong>${workspaceName}</strong>:</p>
      <div style="background: #f8fafc; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <p style="margin: 0 0 8px 0; font-size: 14px; color: #64748b;">Subject</p>
        <p style="margin: 0; font-weight: 600;">${emailSubject}</p>
        <p style="margin: 12px 0 0 0; font-size: 14px; color: #64748b;">Prospect: ${prospectName}</p>
      </div>
      ${contextNote ? `<p style="font-style: italic; color: #64748b;">Note: ${contextNote}</p>` : ''}
      <div style="text-align: center; margin: 30px 0;">
        <a href="${reviewUrl}" style="display: inline-block; background: #6366f1; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          Review Email
        </a>
      </div>
      <p style="font-size: 12px; color: #94a3b8; text-align: center;">
        This link will expire in 7 days. If you did not expect this email, you can safely ignore it.
      </p>
    </div>
  `;

  return sendEmail({
    to: reviewerEmail,
    subject: `Review needed: "${emailSubject}" for ${prospectName}`,
    html,
    text: `Review email for ${prospectName}: ${reviewUrl}`,
    tags: ['approval-review'],
  });
}
