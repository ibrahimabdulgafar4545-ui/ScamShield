import { BrevoClient } from '@getbrevo/brevo';

// ─── Lazy initialisation ────────────────────────────────────────────────────
// env vars are read INSIDE getClient() so they are always evaluated AFTER
// dotenv has populated process.env (ESM static imports are hoisted, meaning
// top-level code in this module runs before app.js has a chance to call
// dotenv/config when using certain bundler/runner configurations).
// ───────────────────────────────────────────────────────────────────────────

let _client = null;
let _clientInitialised = false;

const getClient = () => {
  if (_clientInitialised) return _client;

  const apiKey       = process.env.BREVO_API_KEY    || '';
  const senderEmail  = process.env.BREVO_SENDER_EMAIL || '';
  const senderName   = process.env.BREVO_SENDER_NAME  || 'ScamShield';

  console.log('[Brevo] Initialising SDK...');
  console.log('[Brevo] BREVO_API_KEY present?', apiKey ? `YES (${apiKey.slice(0, 12)}...)` : 'NO ⚠️');
  console.log('[Brevo] BREVO_SENDER_EMAIL    :', senderEmail || 'NOT SET ⚠️');
  console.log('[Brevo] BREVO_SENDER_NAME     :', senderName);

  if (!apiKey || apiKey === 'your-brevo-api-key-here' || !senderEmail) {
    console.warn('[Brevo] ⚠️  SDK NOT configured. Emails will not be sent.');
    _clientInitialised = true;
    _client = null;
    return null;
  }

  _client = new BrevoClient({ apiKey });
  _clientInitialised = true;
  console.log('[Brevo] ✅ SDK initialised. Sender:', senderEmail);
  return _client;
};

export const isEmailConfigured = () => {
  const apiKey      = process.env.BREVO_API_KEY     || '';
  const senderEmail = process.env.BREVO_SENDER_EMAIL || '';
  return !!(apiKey && apiKey !== 'your-brevo-api-key-here' && senderEmail);
};

// ─── Core send function ─────────────────────────────────────────────────────

const sendEmail = async ({ to, subject, html }) => {
  const client      = getClient();
  const senderName  = process.env.BREVO_SENDER_NAME  || 'ScamShield';
  const senderEmail = process.env.BREVO_SENDER_EMAIL || '';

  console.log(`\n[Brevo] ─── sendEmail called ───────────────────────────`);
  console.log(`[Brevo]   To      : ${to}`);
  console.log(`[Brevo]   Subject : ${subject}`);
  console.log(`[Brevo]   From    : ${senderName} <${senderEmail}>`);

  if (!client) {
    console.warn('[Brevo] ⚠️  Client not initialised. Email NOT sent.');
    return { success: false, error: 'Email service not configured' };
  }

  const payload = {
    sender:      { name: senderName, email: senderEmail },
    to:          [{ email: to }],
    subject,
    htmlContent: html,
  };

  console.log('[Brevo]   Payload (no key):', JSON.stringify({
    sender:  payload.sender,
    to:      payload.to,
    subject: payload.subject,
    htmlContent: '[HTML CONTENT OMITTED]',
  }, null, 2));

  try {
    console.log('[Brevo]   Calling client.transactionalEmails.sendTransacEmail()...');
    const response  = await client.transactionalEmails.sendTransacEmail(payload);
    console.log('[Brevo]   Raw SDK response:', JSON.stringify(response));

    const messageId = response?.messageId || response?.id || 'N/A';
    console.log(`[Brevo] ✅ Email sent to ${to} | Subject: "${subject}" | MsgId: ${messageId}`);
    return { success: true, messageId };

  } catch (error) {
    const statusCode = error?.statusCode || error?.response?.status || 0;
    const errorBody  = error?.body || error?.response?.data || {};
    const errorMsg   = errorBody?.message || error?.message || 'Unknown error';

    console.error(`[Brevo] ❌ SDK threw an error`);
    console.error(`[Brevo]   statusCode : ${statusCode}`);
    console.error(`[Brevo]   message    : ${errorMsg}`);
    console.error(`[Brevo]   full body  :`, JSON.stringify(errorBody));
    console.error(`[Brevo]   stack      :`, error?.stack);

    if (statusCode === 401) {
      console.error('[Brevo] 💡 BREVO_API_KEY is invalid or revoked. Create a new one at https://app.brevo.com → Settings → API Keys');
    } else if (statusCode === 403) {
      console.error(`[Brevo] 💡 Sender "${senderEmail}" is not verified in Brevo. Go to https://app.brevo.com → Settings → Senders & Domains`);
    } else if (statusCode === 400) {
      console.error('[Brevo] 💡 Bad request — check that recipient email and HTML content are valid.');
    } else if (statusCode === 402) {
      console.error('[Brevo] 💡 Brevo account has no email credits. Upgrade your plan.');
    } else if (statusCode === 429) {
      console.error('[Brevo] 💡 Daily/hourly sending limit reached on your Brevo plan.');
    } else if (
      error?.code === 'ENOTFOUND' ||
      error?.message?.includes('ENOTFOUND') ||
      error?.cause?.code === 'ENOTFOUND'
    ) {
      console.error('[Brevo] 💡 Cannot reach Brevo servers — check your internet connection.');
    }

    return { success: false, error: errorMsg, statusCode };
  }
};

// ─── Email templates ────────────────────────────────────────────────────────

const baseTemplate = (title, bodyHtml) => `
<!DOCTYPE html>
<html>
  <body style="margin:0; padding:0; background:#f3f4f6; font-family: Arial, sans-serif;">
    <div style="max-width:600px; margin:0 auto; padding:20px;">
      <div style="background:#2563eb; padding:40px; border-radius:12px; text-align:center; color:white;">
        <h1 style="margin:0; font-size:28px;">ScamShield AI</h1>
        <p style="margin:10px 0 0; opacity:0.9;">${title}</p>
      </div>
      <div style="background:#f9fafb; padding:40px; border-radius:12px; margin-top:20px; color:#333; font-size:16px; line-height:1.6;">
        ${bodyHtml}
      </div>
      <p style="text-align:center; color:#888; font-size:12px; margin-top:20px;">
        © ${new Date().getFullYear()} ScamShield AI. All rights reserved.
      </p>
    </div>
  </body>
</html>`;

export const sendVerificationEmail = async (email, code) => {
  const html = baseTemplate(
    'Verify Your Email Address',
    `
    <p>Thank you for signing up! Use the verification code below to activate your account.</p>
    <div style="text-align:center; margin:30px 0;">
      <div style="background:#2563eb; color:white; font-size:36px; font-weight:bold; letter-spacing:8px; padding:20px 30px; border-radius:12px; display:inline-block; font-family:monospace;">
        ${code}
      </div>
    </div>
    <p style="font-size:14px; color:#666;">Enter this code on the verification page. It will expire in 24 hours.</p>
    <p style="font-size:13px; color:#999; margin-top:20px;">If you didn't create an account, please ignore this email.</p>
    `
  );
  return sendEmail({ to: email, subject: 'Your Verification Code - ScamShield AI', html });
};

export const sendPasswordResetEmail = async (email, token) => {
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
  const html = baseTemplate(
    'Reset Your Password',
    `
    <p>You requested a password reset. Click the button below to set a new password.</p>
    <div style="text-align:center; margin:30px 0;">
      <a href="${resetUrl}" style="background:#2563eb; color:white; padding:14px 40px; border-radius:8px; text-decoration:none; font-weight:bold; display:inline-block;">Reset Password</a>
    </div>
    <p style="font-size:14px; color:#666;">This link will expire in 1 hour. If you didn't request this, please ignore this email.</p>
    `
  );
  return sendEmail({ to: email, subject: 'Reset Your Password - ScamShield AI', html });
};

export const sendWelcomeEmail = async (email, name) => {
  const html = baseTemplate(
    'Welcome to ScamShield AI',
    `<p>Hi ${name || 'there'}, welcome to ScamShield AI! Your account is ready.</p>
     <p>Start by running your first scam scan or exploring the learning center.</p>`
  );
  return sendEmail({ to: email, subject: 'Welcome to ScamShield AI', html });
};

export const sendScanCompletedEmail = async (email, { target, type, riskLevel, score }) => {
  const riskColor = riskLevel === 'high' ? '#ef4444' : riskLevel === 'medium' ? '#eab308' : '#22c55e';
  const html = baseTemplate(
    'Scan Completed',
    `
    <p>Your ${type} scan has been completed.</p>
    <div style="background:#fff; border-radius:8px; padding:20px; margin:20px 0; border-left:4px solid ${riskColor};">
      <p style="margin:0 0 8px; font-weight:bold; color:#333;">Target: ${target}</p>
      <p style="margin:0 0 8px; color:#666;">Risk Level: <span style="color:${riskColor}; font-weight:bold;">${riskLevel}</span></p>
      <p style="margin:0; color:#666;">Safety Score: <strong>${score}/100</strong></p>
    </div>
    <p style="font-size:14px; color:#666;">Log in to view the full analysis and recommendations.</p>
    `
  );
  return sendEmail({ to: email, subject: `Scan Complete: ${target} - ${riskLevel} risk`, html });
};

export const sendWeeklyReportEmail = async (email, { name, totalScans, highRiskCount, topCategory, period }) => {
  const html = baseTemplate(
    'Your Weekly Security Report',
    `
    <p>Hi ${name || 'there'}, here's your weekly ScamShield AI summary:</p>
    <div style="background:#fff; border-radius:8px; padding:20px; margin:20px 0;">
      <div style="display:flex; justify-content:space-around; text-align:center;">
        <div>
          <p style="font-size:28px; font-weight:bold; color:#6366f1; margin:0;">${totalScans}</p>
          <p style="font-size:13px; color:#666; margin:4px 0 0;">Total Scans</p>
        </div>
        <div>
          <p style="font-size:28px; font-weight:bold; color:#ef4444; margin:0;">${highRiskCount}</p>
          <p style="font-size:13px; color:#666; margin:4px 0 0;">High Risk</p>
        </div>
        <div>
          <p style="font-size:28px; font-weight:bold; color:#22c55e; margin:0;">${topCategory || 'N/A'}</p>
          <p style="font-size:13px; color:#666; margin:4px 0 0;">Top Category</p>
        </div>
      </div>
    </div>
    <p style="font-size:14px; color:#666;">Review your dashboard for detailed insights and stay protected.</p>
    `
  );
  return sendEmail({ to: email, subject: `Weekly Security Report - ${period}`, html });
};

export const sendSecurityAlertEmail = async (email, { title, message, severity }) => {
  const severityColor = severity === 'critical' ? '#ef4444' : severity === 'high' ? '#f97316' : '#eab308';
  const html = baseTemplate(
    'Security Alert',
    `
    <div style="background:${severityColor}15; border:1px solid ${severityColor}40; border-radius:8px; padding:20px; margin:20px 0;">
      <h3 style="color:${severityColor}; margin:0 0 8px;">${title}</h3>
      <p style="margin:0; color:#333;">${message}</p>
    </div>
    <p style="font-size:14px; color:#666;">Take immediate action to protect your account and data.</p>
    `
  );
  return sendEmail({ to: email, subject: `Security Alert: ${title}`, html });
};

export const sendCommunityUpdateEmail = async (email, { title, description, category }) => {
  const html = baseTemplate(
    'Community Report Update',
    `
    <p>A community scam report has been updated:</p>
    <div style="background:#fff; border-radius:8px; padding:20px; margin:20px 0; border-left:4px solid #6366f1;">
      <p style="margin:0 0 8px; font-weight:bold; color:#333;">${title}</p>
      <p style="margin:0 0 8px; color:#666;">Category: <span style="text-transform:capitalize;">${category}</span></p>
      <p style="margin:0; color:#666;">${description || ''}</p>
    </div>
    <p style="font-size:14px; color:#666;">Check the threat feed for the latest community reports.</p>
    `
  );
  return sendEmail({ to: email, subject: `Community Update: ${title}`, html });
};

export default {
  isEmailConfigured,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendScanCompletedEmail,
  sendWeeklyReportEmail,
  sendSecurityAlertEmail,
  sendCommunityUpdateEmail,
};
