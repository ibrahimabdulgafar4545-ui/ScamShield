import Investigation from '../models/Investigation.js';
import CaseFile from '../models/CaseFile.js';
import { analyzeContent } from '../utils/aiPipeline.js';
import { extractTextFromImage } from '../utils/ocr.js';
import { mapCoordinates } from '../utils/helpers.js';
import rateLimit from 'express-rate-limit';
import { createAndSendNotification } from './notificationController.js';

export const createInvestigation = async (req, res, next) => {
  try {
    const { title, description, evidence, priority, tags } = req.body;
    const userId = req.user.id;

    const investigation = await Investigation.create({
      userId,
      title,
      description: description || '',
      evidence: evidence || [],
      priority: priority || 'low',
      tags: tags || [],
    });

    res.status(201).json({
      success: true,
      message: 'Investigation created',
      data: { investigation },
    });
  } catch (error) {
    next(error);
  }
};

export const getInvestigations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status, priority, search, sort = 'createdAt' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = { userId };
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (search) query.title = { $regex: search, $options: 'i' };

    const sortDir = req.query.sortDir === 'asc' ? 1 : -1;

    const [investigations, total] = await Promise.all([
      Investigation.find(query)
        .sort({ [sort]: sortDir })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Investigation.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: {
        investigations,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getInvestigationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const investigation = await Investigation.findOne({ _id: id, userId })
      .populate('relatedReports')
      .populate('relatedScans')
      .populate('caseFile')
      .lean();

    if (!investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found' });
    }

    res.status(200).json({
      success: true,
      data: { investigation },
    });
  } catch (error) {
    next(error);
  }
};

export const updateInvestigation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { title, description, status, priority, tags } = req.body;

    const investigation = await Investigation.findOne({ _id: id, userId });
    if (!investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found' });
    }

    if (title !== undefined) investigation.title = title;
    if (description !== undefined) investigation.description = description;
    if (status !== undefined) investigation.status = status;
    if (priority !== undefined) investigation.priority = priority;
    if (tags !== undefined) investigation.tags = tags;

    await investigation.save();

    res.status(200).json({
      success: true,
      message: 'Investigation updated',
      data: { investigation },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteInvestigation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const investigation = await Investigation.findOne({ _id: id, userId });
    if (!investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found' });
    }

    if (investigation.caseFile) {
      await CaseFile.updateOne(
        { _id: investigation.caseFile },
        { $pull: { investigations: investigation._id } }
      );
    }

    await Investigation.deleteOne({ _id: id });

    res.status(200).json({ success: true, message: 'Investigation deleted' });
  } catch (error) {
    next(error);
  }
};

export const addEvidence = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { type, value, label, fileUrl } = req.body;

    const investigation = await Investigation.findOne({ _id: id, userId });
    if (!investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found' });
    }

    const item = {
      type: type || 'text',
      value: value || '',
      label: label || '',
      fileUrl: fileUrl || req.file ? `/uploads/${req.file.filename}` : null,
      addedAt: new Date(),
    };

    investigation.evidence.push(item);
    await investigation.save();

    res.status(200).json({
      success: true,
      message: 'Evidence added',
      data: { investigation },
    });
  } catch (error) {
    next(error);
  }
};

export const removeEvidence = async (req, res, next) => {
  try {
    const { id, evidenceId } = req.params;
    const userId = req.user.id;

    const investigation = await Investigation.findOne({ _id: id, userId });
    if (!investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found' });
    }

    investigation.evidence.pull({ _id: evidenceId });
    await investigation.save();

    res.status(200).json({
      success: true,
      message: 'Evidence removed',
      data: { investigation },
    });
  } catch (error) {
    next(error);
  }
};

export const analyzeInvestigation = async (req, res, next) => {
  let investigation;
  try {
    const { id } = req.params;
    const userId = req.user.id;

    investigation = await Investigation.findOne({ _id: id, userId });
    if (!investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found' });
    }

    if (!investigation.evidence || investigation.evidence.length === 0) {
      return res.status(400).json({ success: false, message: 'No evidence to analyze. Please add evidence first.' });
    }

    // If investigation already has analysis (e.g., from URL scan), return it
    if (investigation.aiAnalysis?.summary) {
      return res.status(200).json({
        success: true,
        message: 'Analysis already complete',
        data: { investigation },
      });
    }

    // Run OCR on image/screenshot evidence first so OCR text is available in combined analysis.
    for (let i = 0; i < investigation.evidence.length; i++) {
      const ev = investigation.evidence[i];
      if (!ev.aiAnalysis && (ev.type === 'image' || ev.type === 'screenshot') && ev.value) {
        try {
          const ocrText = ev.value.startsWith('data:image/')
            ? await extractTextFromImage(ev.value).catch(() => '')
            : '';
          if (ocrText) {
            investigation.evidence[i].ocrText = ocrText;
          }
        } catch { void 0; }
      }
    }

    const combinedInput = investigation.evidence
      .map((e) => {
        const val = (e.value && e.value.startsWith('data:image/')) ? '[Image File Attached]' : (e.value || '');
        return `[${e.type}] ${e.label || ''}: ${val} ${e.ocrText ? `\nExtracted OCR Text: ${e.ocrText}` : ''}`.trim();
      })
      .filter(Boolean)
      .join('\n---\n');

    // If evidence contains URL, fetch website content for better analysis
    let websiteContent = '';
    const urlEvidence = investigation.evidence.find(e => e.type === 'url' && e.value?.startsWith('http'));
    if (urlEvidence) {
      try {
        const fetchRes = await fetch(urlEvidence.value, {
          timeout: 10000,
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ScamShield/1.0)' },
        });
        const html = await fetchRes.text().catch(() => '');
        if (html) {
          const cleanText = html
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 2000);
          const titleMatch = html.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
          const title = titleMatch ? titleMatch[1] : '';
          websiteContent = `\n\n━━━ WEBSITE CONTENT (fetched from URL) ━━━\nTitle: ${title}\nContent: ${cleanText}`;
        }
      } catch (e) {
        console.warn('[analyzeInvestigation] URL fetch failed:', e.message);
      }
    }

    // Safely call Groq — catch any API-level errors (400, 429, 503 etc.) and fall back
    let analysis;
    try {
      analysis = await analyzeContent({
        inputType: 'text',
        value: `Investigation: ${investigation.title}\n\nEvidence:\n${combinedInput}${websiteContent}`,
      });
    } catch (aiErr) {
      console.error('[analyzeInvestigation] AI error — using fallback:', aiErr.message);
      analysis = {
        summary: 'AI analysis is temporarily unavailable. Please try again shortly.',
        riskLevel: 'unknown',
        score: 0,
        threats: [],
        indicators: [],
        recommendations: ['Review evidence manually', 'Try running analysis again in a few minutes'],
        model: null,
        processingTimeMs: 0,
      };
    }

    for (let i = 0; i < investigation.evidence.length; i++) {
      const ev = investigation.evidence[i];
      if (!ev.aiAnalysis && (ev.type === 'image' || ev.type === 'screenshot')) {
        if (ev.fileUrl || ev.value) {
          try {
            const single = await analyzeContent({
              inputType: 'image',
              value: ev.value,
              fileUrl: ev.fileUrl,
            });
            investigation.evidence[i].aiAnalysis = single;
          } catch (e) {
            console.warn('[analyzeInvestigation] per-item OCR/AI failed:', e.message);
          }
        }
      }
    }

    investigation.aiAnalysis = {
      summary: analysis.summary || null,
      riskLevel: analysis.riskLevel || null,
      score: analysis.score ?? null,
      threats: analysis.threats || [],
      indicators: analysis.indicators || [],
      recommendations: analysis.recommendations || [],
      connections: [],
      model: analysis.model || null,
      processedAt: new Date(),
    };

    const nodes = [];
    const edges = [];
    investigation.evidence.forEach((ev, idx) => {
      const nodeId = `evidence-${idx}`;
      nodes.push({
        type: ev.type,
        value: ev.value || ev.fileUrl || '',
        label: ev.label || ev.type,
        risk: ev.aiAnalysis?.score || 0,
      });
      if (idx > 0) {
        edges.push({
          source: `evidence-${idx - 1}`,
          target: nodeId,
          relationship: 'related',
          weight: 0.5,
        });
      }
    });
    investigation.networkNodes = nodes;
    investigation.networkEdges = edges;

    investigation.status = 'completed';
    await investigation.save();

    await createAndSendNotification(
      req.user.id,
      'investigation_completed',
      'Investigation Completed',
      `AI analysis for "${investigation.title}" is complete. Risk level: ${investigation.aiAnalysis?.riskLevel || 'assessed'}.`,
      { actionUrl: `/dashboard/investigations`, metadata: { investigationId: investigation._id } }
    );

    res.status(200).json({
      success: true,
      message: 'Analysis complete',
      data: { investigation },
    });
  } catch (error) {
    await createAndSendNotification(
      req.user.id,
      'investigation_failed',
      'Investigation Failed',
      `AI analysis for "${investigation?.title || 'investigation'}" could not be completed. Please try again.`,
      { actionUrl: `/dashboard/investigations` }
    );
    next(error);
  }
};

export const escalateToCase = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const investigation = await Investigation.findOne({ _id: id, userId });
    if (!investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found' });
    }

    if (investigation.caseFile) {
      return res.status(400).json({ success: false, message: 'Already escalated to a case' });
    }

    const caseFile = await CaseFile.create({
      userId,
      title: investigation.title,
      description: investigation.description,
      severity: investigation.priority === 'critical' ? 'critical' : investigation.priority === 'high' ? 'high' : investigation.priority === 'medium' ? 'medium' : 'low',
      investigations: [investigation._id],
      evidenceSummary: {
        totalItems: investigation.evidence.length,
        types: [...new Set(investigation.evidence.map((e) => e.type))],
        keyFindings: investigation.aiAnalysis?.threats || [],
      },
      aiSummary: investigation.aiAnalysis
        ? {
            overview: investigation.aiAnalysis.summary,
            riskAssessment: investigation.aiAnalysis.riskLevel,
            recommendations: investigation.aiAnalysis.recommendations,
            generatedAt: new Date(),
          }
        : undefined,
      timeline: [
        {
          action: 'case_created',
          description: 'Case created from investigation escalation',
          performedBy: userId,
          timestamp: new Date(),
        },
      ],
      networkNodes: investigation.networkNodes || [],
      networkEdges: investigation.networkEdges || [],
      tags: investigation.tags || [],
    });

    investigation.caseFile = caseFile._id;
    investigation.status = 'escalated';
    await investigation.save();

    res.status(201).json({
      success: true,
      message: 'Investigation escalated to case',
      data: { caseFile, investigation },
    });
  } catch (error) {
    next(error);
  }
};

export const getInvestigationGraph = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const investigation = await Investigation.findOne({ _id: id, userId });
    if (!investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found' });
    }

    res.status(200).json({
      success: true,
      data: {
        nodes: investigation.networkNodes || [],
        edges: investigation.networkEdges || [],
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Phone Validation (Veriphone + MongoDB + Groq) ────────────────────────────

export const phoneLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many phone validation requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const validatePhone = async (req, res, next) => {
  try {
    const rawPhone = (req.body.phone || '').toString().trim();
    if (!rawPhone) {
      return res.status(400).json({ success: false, message: 'Phone number is required.' });
    }

    // Sanitize: keep only +, digits, spaces, dashes, parens
    const phone = rawPhone.replace(/[^+\d\s\-().]/g, '').trim();
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Invalid phone number format.' });
    }

    const apiKey = (process.env.VERIPHONE_API_KEY || '').trim();
    if (!apiKey) {
      console.error('[PhoneValidation] VERIPHONE_API_KEY is not set in .env');
      return res.status(503).json({ success: false, message: 'Phone validation service is not configured.' });
    }

    // 1. Call Veriphone API
    let veriphoneData = null;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const url = `https://api.veriphone.io/v2/verify?phone=${encodeURIComponent(phone)}&key=${apiKey}`;
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const status = response.status;
        console.error(`[PhoneValidation] Veriphone error HTTP ${status}`);
        return res.status(502).json({ success: false, message: 'Unable to verify this phone number at the moment.' });
      }
      veriphoneData = await response.json();

      // Veriphone returns status field for errors
      if (veriphoneData.status && veriphoneData.status !== 'success') {
        console.error('[PhoneValidation] Veriphone API error:', veriphoneData.message || veriphoneData.status);
        return res.status(502).json({ success: false, message: 'Unable to verify this phone number at the moment.' });
      }
    } catch (err) {
      console.error('[PhoneValidation] Fetch error:', err.message);
      if (err.name === 'AbortError') {
        return res.status(504).json({ success: false, message: 'Phone validation request timed out. Please try again.' });
      }
      return res.status(502).json({ success: false, message: 'Unable to verify this phone number at the moment.' });
    }

    // 2. Query MongoDB for previous reports mentioning this phone number
    const Report = (await import('../models/Report.js')).default;
    const cleanDigits = phone.replace(/\D/g, '');
    const queryRegex = new RegExp(cleanDigits.length > 5 ? cleanDigits : phone.replace(/[+()\s\-]/g, '\\s*'), 'i');

    const communityReports = await Report.find({
      $or: [
        { title: { $regex: queryRegex } },
        { description: { $regex: queryRegex } },
        { 'evidence.content': { $regex: queryRegex } },
      ],
    }).lean();

    const totalReports = communityReports.length;
    let firstReportDate = null;
    let lastReportDate = null;
    let commonScamCategories = [];
    let riskLevel = 'low';

    if (totalReports > 0) {
      const sortedReports = [...communityReports].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      firstReportDate = sortedReports[0].createdAt;
      lastReportDate = sortedReports[sortedReports.length - 1].createdAt;

      const categoryCounts = {};
      communityReports.forEach((r) => {
        if (r.category) categoryCounts[r.category] = (categoryCounts[r.category] || 0) + 1;
      });
      commonScamCategories = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([cat]) => cat);

      if (totalReports >= 20) riskLevel = 'critical';
      else if (totalReports >= 10) riskLevel = 'high';
      else if (totalReports >= 3)  riskLevel = 'medium';
    }

    const communityData = { totalReports, firstReportDate, lastReportDate, commonScamCategories, riskLevel };

    // 3. Groq AI analysis
    const { chatCompletion, isGroqAvailable } = await import('../utils/groq.js');
    const { safeParseJSON } = await import('../utils/aiHelpers.js');

    let aiResult = null;
    if (isGroqAvailable()) {
      const prompt = `You are a phone scam analysis expert. Analyze the following phone number data and provide a scam risk assessment.

Phone Number: ${phone}

Veriphone Verification Data:
- Valid: ${veriphoneData.phone_valid}
- International Format: ${veriphoneData.international_number || 'N/A'}
- Local Format: ${veriphoneData.local_number || 'N/A'}
- Country: ${veriphoneData.country || 'N/A'} (${veriphoneData.country_code || 'N/A'})
- Carrier: ${veriphoneData.carrier || 'N/A'}
- Phone Type: ${veriphoneData.phone_type || 'N/A'}
- Region: ${veriphoneData.phone_region || 'N/A'}

Community Reports from Database:
- Total reports: ${totalReports}
- Risk level: ${riskLevel}
- Common scam categories: ${commonScamCategories.join(', ') || 'None'}
- First reported: ${firstReportDate ? new Date(firstReportDate).toDateString() : 'N/A'}
- Last reported: ${lastReportDate ? new Date(lastReportDate).toDateString() : 'N/A'}

Respond ONLY with valid JSON:
{
  "summary": "2-3 sentence overall assessment",
  "scamExplanation": "Detailed explanation of why this number may be suspicious or safe",
  "warningSigns": ["sign 1", "sign 2"],
  "safetyRecommendations": ["rec 1", "rec 2", "rec 3"],
  "overallRisk": "low|medium|high|critical"
}`;

      try {
        const completion = await chatCompletion({ messages: [{ role: 'user', content: prompt }], temperature: 0.3, maxTokens: 900 });
        const raw = completion.choices?.[0]?.message?.content || '';
        aiResult = safeParseJSON(raw) || {
          summary: raw.slice(0, 300) || 'Analysis completed.',
          scamExplanation: 'See warning signs and recommendations.',
          warningSigns: [],
          safetyRecommendations: ['Do not share personal information with unknown callers.'],
          overallRisk: riskLevel,
        };
      } catch (groqErr) {
        console.error('[PhoneValidation] Groq error:', groqErr.message);
        aiResult = { summary: 'AI analysis unavailable.', scamExplanation: '', warningSigns: [], safetyRecommendations: ['Verify caller identity before sharing any information.'], overallRisk: riskLevel };
      }
    } else {
      aiResult = { summary: 'AI analysis unavailable — Groq not configured.', scamExplanation: '', warningSigns: [], safetyRecommendations: ['Verify caller identity before sharing any information.'], overallRisk: riskLevel };
    }

    // 4. Save investigation record
    const scoreMap = { critical: 90, high: 70, medium: 45, low: 15 };
    const riskScore = scoreMap[aiResult.overallRisk || riskLevel] || 15;

    const savedInvestigation = await Investigation.create({
      userId: req.user.id,
      title: `Phone: ${veriphoneData.international_number || phone}`,
      description: `Phone verification investigation for ${phone}`,
      evidence: [{ type: 'phone', value: phone, label: 'Phone Number' }],
      priority: riskScore >= 70 ? 'high' : riskScore >= 45 ? 'medium' : 'low',
      status: 'in_progress',
      aiAnalysis: {
        summary: aiResult.summary || null,
        riskLevel: aiResult.overallRisk || riskLevel,
        score: riskScore,
        threats: aiResult.warningSigns || [],
        indicators: commonScamCategories,
        recommendations: aiResult.safetyRecommendations || [],
        processedAt: new Date(),
      },
      tags: ['phone-validation', 'veriphone'],
      investigationType: 'phone',
      veriphoneResponse: veriphoneData,
    });

    // 5. Return response
    return res.status(200).json({
      success: true,
      data: {
        phone,
        validation: {
          phone_valid: veriphoneData.phone_valid,
          phone_type: veriphoneData.phone_type || '',
          carrier: veriphoneData.carrier || '',
          country: veriphoneData.country || '',
          country_code: veriphoneData.country_code || '',
          phone_region: veriphoneData.phone_region || '',
          international_number: veriphoneData.international_number || phone,
          local_number: veriphoneData.local_number || '',
        },
        community: communityData,
        aiAnalysis: aiResult,
        investigationId: savedInvestigation._id,
      },
    });
  } catch (error) {
    console.error('[PhoneValidation] Unexpected error:', error.message, error.stack);
    next(error);
  }
};
