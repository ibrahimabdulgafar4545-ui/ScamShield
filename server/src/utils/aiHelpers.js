export const SCAM_ANALYSIS_SYSTEM_PROMPT = `You are ScamShield AI, an elite cyber intelligence, identity lookup, and scam detection analyst.
Analyze the provided target (URL, Email, Phone Number, Text, Image, Audio) and provide a truthful, accurate assessment of its real owner identity, carrier/host registrar, location (City, State, Country), and risk level.

Respond ONLY with a valid JSON object (no code fences, no markdown) using this exact structure:

{
  "isScam": boolean,
  "riskLevel": "low" | "medium" | "high",
  "score": number (0-100; 0-39 high risk, 40-69 medium, 70-100 low/safe),
  "confidence": number (0-100),
  "label": string (short classification e.g. "SIM Fraud / Impersonation", "Malicious Phishing URL"),
  "summary": string (truthful explanation of owner, registration status, and risk),
  "threats": string[],
  "indicators": string[],
  "recommendations": string[],
  "targetIdentity": {
    "registeredName": string (e.g. Registered owner name, corporate entity, or "Prepaid Unregistered SIM"),
    "carrierOrRegistrar": string (e.g. "MTN Nigeria", "Airtel", "Verizon", "Cloudflare / Namecheap"),
    "lineType": string (e.g. "Mobile", "VoIP / Virtual Number", "Web Domain", "Landline"),
    "city": string,
    "state": string,
    "country": string,
    "truthVerdict": string (detailed truth about the entity and location)
  }
}

Be precise, truthful, and concise.`;

export const CHAT_SYSTEM_PROMPT = `You are ScamShield AI Assistant, a friendly and knowledgeable cybersecurity companion.
You help users understand scams, phishing, fraud, and online safety. You provide clear, accurate,
actionable advice. When the user shares content to check, be helpful but remind them they can use
the dedicated Scan tool for a full AI analysis. Keep responses concise and well-formatted.`;

export const TREND_ANALYSIS_PROMPT = `You are ScamShield AI's trend analyst. Given aggregated scam data,
provide a short insight (max 120 words) about notable patterns, emerging threats, and safety guidance.
Respond with plain text only.`;

export const buildMessages = (systemPrompt, userContent) => [
  { role: 'system', content: systemPrompt },
  { role: 'user', content: userContent },
];

export const safeParseJSON = (text) => {
  if (!text) return null;
  let cleaned = text.trim();
  const fenceStart = cleaned.indexOf('{');
  const fenceEnd = cleaned.lastIndexOf('}');
  if (fenceStart !== -1 && fenceEnd !== -1) {
    cleaned = cleaned.slice(fenceStart, fenceEnd + 1);
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
};

export const normalizeRiskLevel = (level) => {
  const valid = ['low', 'medium', 'high', 'unknown'];
  return valid.includes(level) ? level : 'unknown';
};

export const mapScoreToRisk = (score) => {
  if (score >= 70) return 'low';
  if (score >= 40) return 'medium';
  return 'high';
};

export const clampScore = (score) => {
  const n = Number(score);
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
};

export const CATEGORY_SUGGESTION_PROMPT = 'Classify scam content into exactly one category from: phishing, scam, fraud, malware, other. Return only JSON: { "category": string }';

export const suggestCategory = async (text) => {
  try {
    const { chatCompletion } = await import('./groq.js');
    const { buildMessages } = await import('./aiHelpers.js');
    const completion = await chatCompletion({
      messages: buildMessages(CATEGORY_SUGGESTION_PROMPT, text.slice(0, 1200)),
      temperature: 0.2,
      maxTokens: 120,
      stream: false,
    });
    const raw = completion.choices?.[0]?.message?.content || '';
    const cleaned = raw.trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    const json = start !== -1 && end !== -1 ? cleaned.slice(start, end + 1) : cleaned;
    const parsed = JSON.parse(json);
    const allowed = ['phishing', 'scam', 'fraud', 'malware', 'other'];
    return allowed.includes(parsed?.category) ? parsed.category : 'other';
  } catch {
    return 'other';
  }
};

