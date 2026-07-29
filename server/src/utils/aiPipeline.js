import { chatCompletion, isGroqAvailable, GROQ_MODEL } from './groq.js';
import {
  SCAM_ANALYSIS_SYSTEM_PROMPT,
  buildMessages,
  safeParseJSON,
  normalizeRiskLevel,
  mapScoreToRisk,
  clampScore,
} from './aiHelpers.js';
import { extractTextFromImage } from './ocr.js';
import { transcribeAudio } from './audioTranscription.js';

const FALLBACK_ANALYSIS = (inputType) => ({
  inputType,
  isScam: false,
  riskLevel: 'unknown',
  score: 0,
  confidence: 0,
  label: 'Analysis unavailable',
  summary: 'AI analysis is currently unavailable. Please review this content manually.',
  threats: [],
  indicators: [],
  recommendations: ['Verify the source independently', 'Do not share personal information'],
  model: null,
});

export const analyzeContent = async ({ inputType, value, fileUrl, sourceText }) => {
  const startedAt = Date.now();

  if (!isGroqAvailable()) {
    return { ...FALLBACK_ANALYSIS(inputType), processingTimeMs: Date.now() - startedAt };
  }

  let textToAnalyze = sourceText || '';

  if (inputType === 'image' || (value && value.startsWith('data:image/'))) {
    const ocrSource = (value && value.startsWith('data:image/')) ? value : fileUrl || value;
    const extractedText = await extractTextFromImage(ocrSource).catch(() => '');
    if (extractedText) {
      textToAnalyze = `[Extracted OCR Text from Image]:\n${extractedText}`;
    } else {
      textToAnalyze = `[Image submitted for analysis — OCR detected no visible text content]`;
    }
  } else if (!textToAnalyze) {
    textToAnalyze = value || '';
  }

  if (inputType === 'audio' && (!textToAnalyze || textToAnalyze.startsWith('[')) && fileUrl) {
    const transcribed = await transcribeAudio(fileUrl).catch(() => '');
    if (transcribed) {
      textToAnalyze = `[Transcribed Audio Content]:\n${transcribed}`;
    }
  }

  if (!textToAnalyze || !textToAnalyze.trim()) {
    return { ...FALLBACK_ANALYSIS(inputType), processingTimeMs: Date.now() - startedAt };
  }

  const prompt = `Input type: ${inputType}\n\nContent to analyze:\n"""\n${textToAnalyze}\n"""`;

  try {
    const completion = await chatCompletion({
      messages: buildMessages(SCAM_ANALYSIS_SYSTEM_PROMPT, prompt),
      temperature: 0.2,
      maxTokens: 800,
    });

    const rawContent = completion.choices?.[0]?.message?.content || '';
    const parsed = safeParseJSON(rawContent);

    if (!parsed) {
      return {
        ...FALLBACK_ANALYSIS(inputType),
        summary: rawContent.slice(0, 280) || FALLBACK_ANALYSIS(inputType).summary,
        model: GROQ_MODEL,
        processingTimeMs: Date.now() - startedAt,
      };
    }

    const score = clampScore(parsed.score);
    return {
      inputType,
      isScam: Boolean(parsed.isScam),
      riskLevel: normalizeRiskLevel(parsed.riskLevel) === 'unknown' ? mapScoreToRisk(score) : parsed.riskLevel,
      score,
      confidence: clampScore(parsed.confidence),
      label: parsed.label || null,
      summary: parsed.summary || null,
      threats: Array.isArray(parsed.threats) ? parsed.threats : [],
      indicators: Array.isArray(parsed.indicators) ? parsed.indicators : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      targetIdentity: parsed.targetIdentity || null,
      raw: parsed,
      model: GROQ_MODEL,
      processingTimeMs: Date.now() - startedAt,
    };
  } catch (error) {
    console.error('Groq analysis error:', error.message);
    return { ...FALLBACK_ANALYSIS(inputType), processingTimeMs: Date.now() - startedAt };
  }
};

export const analyzeScan = (scan) =>
  analyzeContent({
    inputType: scan.type,
    value: scan.target,
    fileUrl: scan.fileUrl,
    sourceText: scan.sourceText,
  });

export const analyzeReport = (report) => {
  const primaryEvidence = report.evidence?.[0]?.content || '';
  return analyzeContent({
    inputType: 'text',
    value: `Title: ${report.title}\nDescription: ${report.description}\nEvidence: ${primaryEvidence}`,
  });
};

export default {
  analyzeContent,
  analyzeScan,
  analyzeReport,
};
