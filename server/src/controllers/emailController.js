import dns from 'dns';
import Investigation from '../models/Investigation.js';
import { chatCompletion, isGroqAvailable } from '../utils/groq.js';
import { safeParseJSON } from '../utils/aiHelpers.js';

const FREE_PROVIDERS = new Set([
  'gmail.com', 'yahoo.com', 'yahoo.co.uk', 'yahoo.fr', 'hotmail.com', 'hotmail.co.uk', 'outlook.com', 'outlook.fr', 'live.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'protonmail.com', 'proton.me', 'tutanota.com', 'zoho.com', 'yandex.com', 'mail.com', 'gmx.com', 'gmx.net', 'inbox.com', 'fastmail.com', 'hey.com', 'ymail.com'
]);

const DISPOSABLE = new Set([
  'mailinator.com', 'guerrillamail.com', 'tempmail.com', 'throwaway.email', 'yopmail.com', 'sharklasers.com', 'grr.la', 'spam4.me', 'trashmail.com', 'trashmail.me', 'trashmail.net', 'dispostable.com', 'mailnull.com', 'maildrop.cc', 'spamgourmet.com', 'fakeinbox.com', 'discard.email', 'nada.email', 'getnada.com', 'mailnesia.com', 'throwam.com', 'burnermail.io', 'tempr.email', '10minutemail.com', 'getairmail.com'
]);

const PROVIDER_MAP = {
  'gmail.com': 'Google Gmail', 'yahoo.com': 'Yahoo Mail', 'outlook.com': 'Microsoft Outlook', 'hotmail.com': 'Microsoft Hotmail', 'live.com': 'Microsoft Live', 'icloud.com': 'Apple iCloud', 'me.com': 'Apple iCloud', 'protonmail.com': 'ProtonMail', 'proton.me': 'Proton Mail', 'zoho.com': 'Zoho Mail', 'aol.com': 'AOL Mail'
};

const BRANDS = ['paypal', 'google', 'microsoft', 'apple', 'amazon', 'facebook', 'netflix', 'instagram', 'twitter', 'bank', 'chase', 'wellsfargo', 'citibank', 'zenith', 'gtbank', 'accessbank', 'uba', 'firstbank', 'polaris'];

const getDomainInfo = async (domain) => {
  try {
    const res = await fetch(`https://rdap.org/domain/${domain}`, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'ScamShield-AI/1.0' } });
    if (!res.ok) return null;
    const data = await res.json();
    const events = data.events || [];
    const reg = events.find(e => e.eventAction === 'registration');
    let registrar = null;
    for (const ent of (data.entities || [])) {
      if (ent.roles?.includes('registrar')) {
        for (const f of (ent.vcardArray?.[1] || [])) { if (f[0] === 'fn') { registrar = f[3]; break; } }
        break;
      }
    }
    const regDate = reg?.eventDate ? new Date(reg.eventDate) : null;
    const ageDays = regDate ? Math.floor((Date.now() - regDate.getTime()) / 86400000) : null;
    const yrs = ageDays != null ? Math.floor(ageDays / 365) : null;
    const mos = ageDays != null ? Math.floor(ageDays / 30) : null;
    return {
      registrationDate: regDate?.toISOString() || null,
      domainAge: ageDays != null ? (yrs > 0 ? `${yrs} year${yrs > 1 ? 's' : ''}` : `${mos} month${mos !== 1 ? 's' : ''}`) : null,
      ageDays,
      registrar: registrar || null,
    };
  } catch { return null; }
};

export const investigateEmail = async (req, res, next) => {
  try {
    const rawEmail = (req.body.email || '').trim().toLowerCase();
    if (!rawEmail) return res.status(400).json({ success: false, message: 'Email address is required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) return res.status(400).json({ success: false, message: 'Invalid email format.' });

    const [localPart, domain] = rawEmail.split('@');
    const isDisposable = DISPOSABLE.has(domain);
    const isFreeProvider = FREE_PROVIDERS.has(domain);
    const provider = PROVIDER_MAP[domain] || (isDisposable ? 'Disposable Email Service' : isFreeProvider ? 'Free Email Provider' : 'Custom Domain');

    let mxRecords = [], smtpConfigured = false;
    try { mxRecords = await dns.promises.resolveMx(domain); mxRecords.sort((a, b) => a.priority - b.priority); smtpConfigured = mxRecords.length > 0; } catch {}

    const domainInfo = await getDomainInfo(domain);

    let riskScore = 0;
    const flags = [], issues = [];
    if (isDisposable) { riskScore += 50; flags.push('disposable'); issues.push('Disposable / temporary email address'); }
    if (!smtpConfigured) { riskScore += 20; flags.push('no_mx_records'); issues.push('No mail server (MX) records found for this domain'); }
    if (domainInfo?.ageDays != null && domainInfo.ageDays < 30) { riskScore += 30; flags.push('new_domain'); issues.push('Domain registered less than 30 days ago'); }
    else if (domainInfo?.ageDays != null && domainInfo.ageDays < 90) { riskScore += 15; flags.push('recent_domain'); issues.push('Domain registered less than 90 days ago'); }
    for (const brand of BRANDS) {
      if (domain.includes(brand) && domain !== `${brand}.com` && domain !== `${brand}.org` && domain !== `${brand}.net`) {
        riskScore += 40; flags.push('brand_impersonation'); issues.push(`Possible impersonation of "${brand}" in domain`); break;
      }
    }
    riskScore = Math.min(riskScore, 100);
    const riskLevel = riskScore >= 70 ? 'high' : riskScore >= 40 ? 'medium' : riskScore >= 15 ? 'low' : 'safe';

    let ai = null;
    if (isGroqAvailable()) {
      const prompt = `You are a cybersecurity expert analyzing an email address for fraud/phishing.

Email: ${rawEmail}
Domain: ${domain}
Provider: ${provider}
Is Disposable: ${isDisposable}
Is Free Provider: ${isFreeProvider}
MX Records: ${smtpConfigured ? `Configured (${mxRecords.length} servers)` : 'None found'}
Domain Age: ${domainInfo?.domainAge || 'Unknown'}
Security Issues: ${issues.length ? issues.join('; ') : 'None'}

Respond ONLY with valid JSON:
{
  "summary": "3-4 sentence professional analysis",
  "trustworthy": true or false,
  "riskLevel": "safe|low|medium|high|critical",
  "confidence": 0-100,
  "warningSigns": ["sign1", "sign2"],
  "recommendations": ["rec1", "rec2", "rec3"],
  "suspiciousPatterns": ["pattern1"],
  "verdict": "one sentence verdict"
}`;
      try {
        const c = await chatCompletion({ messages: [{ role: 'user', content: prompt }], temperature: 0.2, maxTokens: 700 });
        ai = safeParseJSON(c.choices?.[0]?.message?.content || '');
      } catch (e) { console.warn('[Email] Groq error:', e.message); }
    }
    if (!ai) ai = { summary: 'AI analysis temporarily unavailable.', trustworthy: riskScore < 40, riskLevel, confidence: 60, warningSigns: issues, recommendations: ['Verify this email through official channels before engaging.'], suspiciousPatterns: flags, verdict: 'Manual review recommended.' };

    const finalRisk = ai.riskLevel || riskLevel;
    const scoreMap = { critical: 90, high: 70, medium: 45, low: 15, safe: 5 };
    const finalScore = scoreMap[finalRisk] || riskScore;

    const scanMetadata = {
      type: 'email',
      email: rawEmail,
      basic: { email: rawEmail, localPart, domain, provider, isDisposable, isFreeProvider },
      domainInfo: { mxRecords: mxRecords.map(m => ({ exchange: m.exchange, priority: m.priority })), smtpConfigured, domainAge: domainInfo?.domainAge || 'Unknown', registrationDate: domainInfo?.registrationDate || null, registrar: domainInfo?.registrar || 'Unknown', ageDays: domainInfo?.ageDays || null },
      reputation: { riskLevel: finalRisk, score: finalScore, flags, issues },
      aiAnalysis: ai,
    };

    const inv = await Investigation.create({
      userId: req.user.id,
      title: `Email: ${rawEmail}`,
      description: `Email intelligence investigation for ${rawEmail}`,
      evidence: [{ type: 'email', value: rawEmail, label: 'Email Address' }],
      priority: finalScore >= 70 ? 'high' : finalScore >= 45 ? 'medium' : 'low',
      status: 'in_progress',
      investigationType: 'email',
      tags: ['email-investigation', ...flags.slice(0, 3)],
      aiAnalysis: { summary: ai.summary, riskLevel: finalRisk, score: finalScore, threats: ai.warningSigns || [], indicators: flags, recommendations: ai.recommendations || [], processedAt: new Date() },
      scanMetadata,
    });

    return res.status(200).json({ success: true, data: { investigationId: inv._id, investigation: inv, ...scanMetadata } });
  } catch (err) { console.error('[investigateEmail]', err.message); next(err); }
};
