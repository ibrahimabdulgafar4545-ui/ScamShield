import Investigation from '../models/Investigation.js';
import { chatCompletion, isGroqAvailable } from '../utils/groq.js';
import { safeParseJSON } from '../utils/aiHelpers.js';

const detectPatterns = (text) => {
  const t = text;
  const detectedUrls = [...new Set((t.match(/https?:\/\/[^\s]+/g) || []))];
  const scamKeywords = [];
  const KWS = ['urgent', 'immediately', 'OTP', 'one-time password', 'verify', 'bank account', 'suspended', 'blocked', 'prize', 'won', 'congratulations', 'bitcoin', 'crypto', 'invest', 'guaranteed', 'love', 'dating', 'ATM', 'transfer', 'password', 'PIN', 'BVN', 'NIN', 'credit card', 'click here', 'limited time', 'act now', 'wire transfer', 'Western Union', 'MoneyGram'];
  KWS.forEach(k => { if (t.toLowerCase().includes(k.toLowerCase())) scamKeywords.push(k); });
  const patterns = {
    hasUrgency: /\b(urgent|immediately|right away|act now|limited time|expires|don.t wait|asap|emergency|hurry|deadline)\b/i.test(t),
    hasThreats: /\b(arrest|lawsuit|legal action|police|blocked|suspended|terminated|cancel|freeze|seized|jail|court|penalty|fine|prosecution)\b/i.test(t),
    hasFakePayment: /\b(payment received|funds transferred|money sent|credit approved|loan approved|winning|prize|reward|congratulations|you have won|selected)\b/i.test(t),
    hasFakeBanking: /\b(bank|account|transaction|atm|debit|credit|balance|statement|verify your|unusual activity|unauthorized|suspicious)\b/i.test(t),
    hasInvestmentScam: /\b(invest|returns|profit|guaranteed|dividend|trading|forex|stock|double your|triple your|100%|risk.free|passive income)\b/i.test(t),
    hasRomanceScam: /\b(love|relationship|meet|lonely|dating|soulmate|feelings|attracted|sweetheart|send me|gift card)\b/i.test(t),
    hasCryptoScam: /\b(bitcoin|ethereum|crypto|nft|token|wallet|blockchain|mining|airdrop|whitelist|usdt|bnb|dogecoin)\b/i.test(t),
    hasSuspiciousLinks: detectedUrls.length > 0 || /bit\.ly|tinyurl|goo\.gl|t\.co/i.test(t),
    hasOtpRequest: /\b(otp|one.time.password|verification code|passcode|pin|code sent|enter code|verify code|bvn|nin)\b/i.test(t),
    hasPasswordRequest: /\b(password|passphrase|credentials|login details|sign in|username|secret)\b/i.test(t),
  };
  return { ...patterns, detectedUrls, scamKeywords };
};

const inferScamType = (p) => {
  if (p.hasOtpRequest && p.hasFakeBanking) return 'Banking OTP Phishing';
  if (p.hasCryptoScam && p.hasInvestmentScam) return 'Cryptocurrency Investment Scam';
  if (p.hasRomanceScam) return 'Romance Scam';
  if (p.hasFakePayment) return 'Fake Payment / Prize Scam';
  if (p.hasThreats) return 'Threat / Extortion';
  if (p.hasFakeBanking) return 'Banking Phishing';
  if (p.hasInvestmentScam) return 'Investment Fraud';
  if (p.hasCryptoScam) return 'Cryptocurrency Scam';
  if (p.hasUrgency || p.hasSuspiciousLinks) return 'General Phishing';
  if (p.hasPasswordRequest) return 'Credential Phishing';
  return 'General Suspicious Text';
};

export const investigateText = async (req, res, next) => {
  try {
    const rawText = (req.body.text || '').trim();
    if (!rawText) return res.status(400).json({ success: false, message: 'Text message is required.' });
    if (rawText.length < 5) return res.status(400).json({ success: false, message: 'Text is too short to analyze.' });

    const patterns = detectPatterns(rawText);
    const detectedScamType = inferScamType(patterns);

    let riskScore = 0;
    if (patterns.hasUrgency) riskScore += 15;
    if (patterns.hasThreats) riskScore += 25;
    if (patterns.hasFakePayment) riskScore += 20;
    if (patterns.hasFakeBanking) riskScore += 20;
    if (patterns.hasInvestmentScam) riskScore += 25;
    if (patterns.hasRomanceScam) riskScore += 15;
    if (patterns.hasCryptoScam) riskScore += 20;
    if (patterns.hasSuspiciousLinks) riskScore += 15;
    if (patterns.hasOtpRequest) riskScore += 35;
    if (patterns.hasPasswordRequest) riskScore += 30;
    riskScore = Math.min(riskScore, 100);

    let ai = null;
    if (isGroqAvailable()) {
      const patternSummary = Object.entries(patterns).filter(([k, v]) => v === true).map(([k]) => k.replace(/^has/, '')).join(', ');
      const prompt = `You are a cybersecurity expert analyzing a text message for scam indicators.

Message:
"""
${rawText.slice(0, 1500)}
"""

Pattern Analysis: ${patternSummary || 'No patterns detected'}
Keywords Found: ${patterns.scamKeywords.join(', ') || 'None'}
Suspicious URLs: ${patterns.detectedUrls.join(', ') || 'None'}
Preliminary Scam Type: ${detectedScamType}
Risk Score: ${riskScore}/100

Respond ONLY with valid JSON:
{
  "summary": "3-4 sentence professional explanation",
  "scamType": "specific scam type name",
  "isScam": true or false,
  "riskLevel": "safe|low|medium|high|critical",
  "confidence": 0-100,
  "explanation": "detailed paragraph why this is or isn't a scam",
  "warningSigns": ["sign1", "sign2", "sign3"],
  "recommendations": ["rec1", "rec2", "rec3"],
  "verdict": "one sentence verdict"
}`;
      try {
        const c = await chatCompletion({ messages: [{ role: 'user', content: prompt }], temperature: 0.2, maxTokens: 900 });
        ai = safeParseJSON(c.choices?.[0]?.message?.content || '');
      } catch (e) { console.warn('[Text] Groq error:', e.message); }
    }
    if (!ai) {
      const rl = riskScore >= 70 ? 'high' : riskScore >= 40 ? 'medium' : riskScore >= 15 ? 'low' : 'safe';
      ai = { summary: 'AI analysis temporarily unavailable.', scamType: detectedScamType, isScam: riskScore >= 40, riskLevel: rl, confidence: 60, explanation: 'Pattern analysis detected potential indicators.', warningSigns: patterns.scamKeywords.slice(0, 4), recommendations: ['Do not click links.', 'Do not share personal info.', 'Report to authorities if suspicious.'], verdict: 'Manual review recommended.' };
    }

    const finalRisk = ai.riskLevel;
    const scoreMap = { critical: 90, high: 70, medium: 45, low: 15, safe: 5 };
    const finalScore = scoreMap[finalRisk] || riskScore;

    const scanMetadata = {
      type: 'text',
      text: rawText,
      patterns: { ...patterns, detectedScamType: ai.scamType || detectedScamType },
      riskScore: finalScore,
      aiAnalysis: ai,
    };

    const title = `Text: "${rawText.slice(0, 40)}${rawText.length > 40 ? '\u2026' : ''}"`;
    const inv = await Investigation.create({
      userId: req.user.id,
      title,
      description: 'Text message scam analysis',
      evidence: [{ type: 'text', value: rawText, label: 'Message Text' }],
      priority: finalScore >= 70 ? 'high' : finalScore >= 45 ? 'medium' : 'low',
      status: 'in_progress',
      investigationType: 'text',
      tags: ['text-investigation', ai.isScam ? 'scam-detected' : 'clean'],
      aiAnalysis: { summary: ai.summary, riskLevel: finalRisk, score: finalScore, threats: ai.warningSigns || [], indicators: Object.keys(patterns).filter(k => patterns[k] === true), recommendations: ai.recommendations || [], processedAt: new Date() },
      scanMetadata,
    });

    return res.status(200).json({ success: true, data: { investigationId: inv._id, investigation: inv, ...scanMetadata } });
  } catch (err) { console.error('[investigateText]', err.message); next(err); }
};
