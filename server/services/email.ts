import nodemailer from 'nodemailer';
import mongoose from 'mongoose';
import { EmailActivityLog } from '../models/index.ts';

export interface EmailLogMetadata {
  category?: 'contact_form' | 'contact_retry' | 'test_email' | 'inquiry' | 'system';
  senderName?: string;
  senderEmail?: string;
  senderPhone?: string;
  messagePreview?: string;
  contactSubmissionId?: string | mongoose.Types.ObjectId;
}

export interface EmailPayload {
  to: string;
  replyTo?: string;
  subject: string;
  text?: string;
  html: string;
  origin?: string;
  fields?: Record<string, string>;
  meta?: EmailLogMetadata;
}

export interface EmailDeliveryResult {
  sent: boolean;
  status: 'SENT' | 'FAILED' | 'NOT_CONFIGURED';
  provider: 'resend' | 'smtp' | 'formsubmit' | 'console';
  messageId?: string;
  smtpHost?: string;
  smtpPort?: number;
  errorCode?: string;
  error?: string;
  durationMs: number;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getEmailConfigStatus(): {
  configured: boolean;
  provider: 'resend' | 'smtp' | 'formsubmit' | 'console';
  recipient: string;
  sender?: string;
  smtpHost?: string;
  smtpPort?: number;
} {
  const recipient = process.env.CONTACT_NOTIFICATION_EMAIL?.trim() || 'md.swics@gmail.com';
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    return {
      configured: true,
      provider: 'resend',
      recipient,
      sender: process.env.RESEND_FROM?.trim() || 'Trimaan Real Estate <onboarding@resend.dev>',
    };
  }

  const user = (process.env.SMTP_USER || process.env.GMAIL_USER)?.trim();
  const pass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)?.trim();
  const rawHost = process.env.SMTP_HOST?.trim();
  const host =
    rawHost ||
    (user && (user.toLowerCase().endsWith('@gmail.com') || Boolean(process.env.GMAIL_USER))
      ? 'smtp.gmail.com'
      : '');
  const port = Number(process.env.SMTP_PORT || 465);

  if (host && user && pass) {
    return {
      configured: true,
      provider: 'smtp',
      recipient,
      sender: process.env.SMTP_FROM?.trim() || user,
      smtpHost: host,
      smtpPort: port,
    };
  }

  if (process.env.DISABLE_FORMSUBMIT !== 'true') {
    return {
      configured: true,
      provider: 'formsubmit',
      recipient,
      sender: 'FormSubmit Web Relay',
    };
  }

  return {
    configured: false,
    provider: 'console',
    recipient,
  };
}

export function buildContactNotificationContent(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  submittedAt?: Date;
}): { subject: string; text: string; html: string; fields: Record<string, string> } {
  const submittedAt = (input.submittedAt || new Date()).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
  });

  const text = [
    'New Contact Form Submission — Trimaan Real Estate And Developer',
    '',
    `Full Name: ${input.name}`,
    `Email Address: ${input.email}`,
    `Phone Number: ${input.phone || 'Not provided'}`,
    `Subject: ${input.subject}`,
    `Submitted At (IST): ${submittedAt}`,
    '',
    'Message:',
    input.message,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 640px; color: #252B27; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
      <div style="background: #123B2A; color: #ffffff; padding: 16px 20px;">
        <h2 style="margin: 0; font-size: 18px;">New Contact Form Submission</h2>
        <p style="margin: 4px 0 0; font-size: 12px; color: #C6A15B;">Trimaan Real Estate And Developer</p>
      </div>
      <div style="padding: 20px; background: #ffffff;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 8px 0; color: #6b7280; width: 150px;"><strong>Full Name</strong></td>
            <td style="padding: 8px 0;">${escapeHtml(input.name)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;"><strong>Email Address</strong></td>
            <td style="padding: 8px 0;"><a href="mailto:${escapeHtml(input.email)}">${escapeHtml(input.email)}</a></td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;"><strong>Phone Number</strong></td>
            <td style="padding: 8px 0;">${escapeHtml(input.phone || 'Not provided')}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;"><strong>Subject</strong></td>
            <td style="padding: 8px 0;">${escapeHtml(input.subject)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #6b7280;"><strong>Received (IST)</strong></td>
            <td style="padding: 8px 0;">${escapeHtml(submittedAt)}</td>
          </tr>
        </table>
        <div style="margin-top: 16px; padding: 14px; background: #F6F8F5; border-left: 3px solid #123B2A; border-radius: 4px;">
          <p style="margin: 0 0 6px; font-size: 12px; font-weight: bold; color: #123B2A; text-transform: uppercase;">Message</p>
          <p style="margin: 0; white-space: pre-wrap; font-size: 14px; line-height: 1.5;">${escapeHtml(input.message)}</p>
        </div>
      </div>
    </div>
  `;

  return {
    subject: `[Trimaan Contact Form] ${input.subject} – ${input.name}`,
    text,
    html,
    fields: {
      'Full Name': input.name,
      'Email Address': input.email,
      'Phone Number': input.phone || 'Not provided',
      Subject: input.subject,
      'Received (IST)': submittedAt,
      Message: input.message,
    },
  };
}

async function recordEmailLog(payload: EmailPayload, result: EmailDeliveryResult): Promise<void> {
  try {
    await EmailActivityLog.create({
      category: payload.meta?.category || 'system',
      recipient: payload.to,
      replyTo: payload.replyTo,
      senderName: payload.meta?.senderName,
      senderEmail: payload.meta?.senderEmail,
      senderPhone: payload.meta?.senderPhone,
      subject: payload.subject,
      messagePreview: payload.meta?.messagePreview?.slice(0, 400),
      contactSubmissionId: payload.meta?.contactSubmissionId,
      provider: result.provider,
      status: result.status,
      providerMessageId: result.messageId,
      smtpHost: result.smtpHost,
      smtpPort: result.smtpPort,
      errorCode: result.errorCode,
      errorMessage: result.error,
      durationMs: result.durationMs,
    });
  } catch (logErr) {
    console.error('[EmailActivityLog] Failed to record email log:', logErr);
  }
}

export async function sendEmailNotification(payload: EmailPayload): Promise<EmailDeliveryResult> {
  const startedAt = Date.now();
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (resendKey) {
    try {
      const from =
        process.env.RESEND_FROM?.trim() ||
        process.env.SMTP_FROM?.trim() ||
        'Trimaan Real Estate <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [payload.to],
          ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
          subject: payload.subject,
          html: payload.html,
          ...(payload.text ? { text: payload.text } : {}),
        }),
      });
      const durationMs = Date.now() - startedAt;
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        const result: EmailDeliveryResult = {
          sent: false,
          status: 'FAILED',
          provider: 'resend',
          errorCode: `HTTP_${res.status}`,
          error: `Resend HTTP ${res.status}: ${errBody || res.statusText}`,
          durationMs,
        };
        await recordEmailLog(payload, result);
        return result;
      }
      const resJson = (await res.json().catch(() => ({}))) as { id?: string };
      const result: EmailDeliveryResult = {
        sent: true,
        status: 'SENT',
        provider: 'resend',
        messageId: resJson.id,
        durationMs,
      };
      await recordEmailLog(payload, result);
      return result;
    } catch (err: any) {
      const result: EmailDeliveryResult = {
        sent: false,
        status: 'FAILED',
        provider: 'resend',
        errorCode: err?.code || 'NETWORK_ERROR',
        error: err?.message || 'Resend request failed',
        durationMs: Date.now() - startedAt,
      };
      await recordEmailLog(payload, result);
      return result;
    }
  }

  const user = (process.env.SMTP_USER || process.env.GMAIL_USER)?.trim();
  const rawPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)?.trim();
  const rawHost = process.env.SMTP_HOST?.trim();
  const isGmail =
    rawHost?.toLowerCase().includes('gmail') ||
    Boolean(user && user.toLowerCase().endsWith('@gmail.com')) ||
    Boolean(process.env.GMAIL_USER);
  const host = rawHost || (isGmail ? 'smtp.gmail.com' : '');
  const pass = isGmail && rawPass ? rawPass.replace(/\s+/g, '') : rawPass;
  const port = Number(process.env.SMTP_PORT || 465);
  const from = process.env.SMTP_FROM?.trim() || user || 'no-reply@trimaan.com';

  if (host && user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      const info = await transporter.sendMail({
        from,
        to: payload.to,
        ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
        subject: payload.subject,
        ...(payload.text ? { text: payload.text } : {}),
        html: payload.html,
      });
      const result: EmailDeliveryResult = {
        sent: true,
        status: 'SENT',
        provider: 'smtp',
        messageId: info.messageId,
        smtpHost: host,
        smtpPort: port,
        durationMs: Date.now() - startedAt,
      };
      await recordEmailLog(payload, result);
      return result;
    } catch (err: any) {
      console.error('[Email] SMTP delivery error:', err);
      const rawMsg = err?.response || err?.message || 'SMTP send failed';
      const hint =
        err?.code === 'EAUTH' && isGmail
          ? ' (Gmail requires 2-Step Verification enabled and a 16-character Google App Password in SMTP_PASS)'
          : '';
      const result: EmailDeliveryResult = {
        sent: false,
        status: 'FAILED',
        provider: 'smtp',
        smtpHost: host,
        smtpPort: port,
        errorCode: err?.code || (err?.responseCode ? `SMTP_${err.responseCode}` : 'SMTP_ERROR'),
        error: `${rawMsg}${hint}`,
        durationMs: Date.now() - startedAt,
      };
      await recordEmailLog(payload, result);
      return result;
    }
  }

  if (process.env.DISABLE_FORMSUBMIT !== 'true') {
    const relayOrigin = payload.origin || process.env.APP_URL || 'http://localhost:3000';
    try {
      const relayRes = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(payload.to)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Origin: relayOrigin,
            Referer: `${relayOrigin.replace(/\/$/, '')}/contact`,
          },
          body: JSON.stringify({
            _subject: payload.subject,
            _template: 'table',
            _captcha: 'false',
            ...(payload.replyTo ? { _replyto: payload.replyTo } : {}),
            ...(payload.fields || {
              Subject: payload.subject,
              Details: payload.text || payload.subject,
            }),
          }),
        }
      );
      const durationMs = Date.now() - startedAt;
      const relayData = (await relayRes.json().catch(() => ({}))) as {
        success?: boolean | string;
        message?: string;
      };
      const isSuccess =
        relayRes.ok && (relayData.success === true || relayData.success === 'true');

      if (isSuccess) {
        const result: EmailDeliveryResult = {
          sent: true,
          status: 'SENT',
          provider: 'formsubmit',
          messageId: 'formsubmit-delivered',
          durationMs,
        };
        await recordEmailLog(payload, result);
        return result;
      }

      const rawMsg = relayData.message || relayRes.statusText || 'FormSubmit relay failed';
      const needsActivation = rawMsg.toLowerCase().includes('activat');
      const result: EmailDeliveryResult = {
        sent: false,
        status: 'FAILED',
        provider: 'formsubmit',
        errorCode: needsActivation
          ? 'ACTIVATION_REQUIRED'
          : relayRes.ok
          ? 'RELAY_REJECTED'
          : `HTTP_${relayRes.status}`,
        error: needsActivation
          ? `FormSubmit sent a one-time "Activate Form" link to ${payload.to}. Open ${payload.to} (check Inbox/Spam), click "Activate Form", and then click Retry.`
          : rawMsg,
        durationMs,
      };
      await recordEmailLog(payload, result);
      return result;
    } catch (err: any) {
      const result: EmailDeliveryResult = {
        sent: false,
        status: 'FAILED',
        provider: 'formsubmit',
        errorCode: err?.code || 'RELAY_NETWORK_ERROR',
        error: err?.message || 'FormSubmit relay connection failed',
        durationMs: Date.now() - startedAt,
      };
      await recordEmailLog(payload, result);
      return result;
    }
  }

  console.warn(
    `[Email Interface] Email credentials missing (set SMTP_USER + SMTP_PASS or RESEND_API_KEY in Secrets). Target: ${payload.to} | Subject: ${payload.subject}`
  );
  const result: EmailDeliveryResult = {
    sent: false,
    status: 'NOT_CONFIGURED',
    provider: 'console',
    errorCode: 'MISSING_CREDENTIALS',
    error:
      'Missing email credentials (set SMTP_USER + SMTP_PASS or RESEND_API_KEY in environment secrets).',
    durationMs: Date.now() - startedAt,
  };
  await recordEmailLog(payload, result);
  return result;
}
