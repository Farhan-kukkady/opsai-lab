import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { callGemini, formatSafeAiError } from '@/lib/gemini';

const DRAFT_SCHEMA = {
  type: 'object',
  properties: {
    subject: { type: 'string' },
    body: { type: 'string' },
  },
  required: ['subject', 'body'],
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    const mode = payload?.mode === 'draft' ? 'draft' : 'send';

    if (mode === 'draft') {
      const name = typeof payload?.name === 'string' ? payload.name.trim() : 'there';
      const company = typeof payload?.company === 'string' ? payload.company.trim() : '';
      const intentSummary =
        typeof payload?.intentSummary === 'string' ? payload.intentSummary.trim() : '';
      const transcript =
        typeof payload?.transcript === 'string' ? payload.transcript.trim() : '';

      const raw = await callGemini({
        systemInstruction: `You are Nova AI writing a warm, crisp, professional B2B follow-up email from the team to a website lead.
Reference the specific products/questions mentioned in their intent summary or transcript.
Keep the email concise (under 140 words), helpful, and end with a polite question offering a custom quote or quick call.`,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Lead Name: ${name}\nCompany: ${company || 'N/A'}\nAI Summary: ${intentSummary}\nTranscript: ${transcript}`,
              },
            ],
          },
        ],
        jsonSchema: DRAFT_SCHEMA,
        temperature: 0.5,
        maxOutputTokens: 500,
      });

      const drafted = JSON.parse(raw);
      return NextResponse.json({ subject: drafted.subject, body: drafted.body });
    }

    const to = typeof payload?.to === 'string' ? payload.to.trim() : '';
    const subject = typeof payload?.subject === 'string' ? payload.subject.trim() : '';
    const messageBody = typeof payload?.body === 'string' ? payload.body.trim() : '';

    if (!to || !subject || !messageBody) {
      return NextResponse.json(
        { error: 'Recipient email, subject, and message body are required.' },
        { status: 400 },
      );
    }

    const smtpHost = (process.env.SMTP_HOST || 'smtp.hostinger.com').trim();
    const smtpPort = parseInt(process.env.SMTP_PORT || '465', 10);
    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').trim();

    if (!smtpUser || !smtpPass) {
      return NextResponse.json(
        {
          smtpNotConfigured: true,
          error:
            'SMTP credentials (SMTP_USER / SMTP_PASS) are not configured on the server yet. Use "Open in Mail App" below or add them in Vercel Environment Variables.',
        },
        { status: 503 },
      );
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const safeHtml = escapeHtml(messageBody).replace(/\n/g, '<br/>');

    await transporter.sendMail({
      from: `"OpsAI CRM" <${smtpUser}>`,
      to,
      subject,
      text: messageBody,
      html: `<div style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 600px;">${safeHtml}</div>`,
    });

    return NextResponse.json({ success: true, sentTo: to });
  } catch (err) {
    console.error('[/api/send-email Error]', err);
    const { message, status } = formatSafeAiError(err, 'Failed to send email.');
    return NextResponse.json({ error: message }, { status });
  }
}
