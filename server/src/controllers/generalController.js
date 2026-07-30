import Investigation from '../models/Investigation.js';
import Report from '../models/Report.js';
import ContactMessage from '../models/ContactMessage.js';
import Notification from '../models/Notification.js';
import { chatCompletion, isGroqAvailable } from '../utils/groq.js';
import { sendNotificationToUser } from '../utils/websocket.js';
import { sendPushNotification } from '../utils/pushNotifications.js';

// ── Geocode a region string to [lng, lat] using Nominatim ────────────────────
// Returns { coordinates, displayName, precision: 'region'|'country'|null }
const geocodeRegion = async (regionStr, country) => {
  const cleanRegion = (regionStr || '').trim();
  const cleanCountry = (country || '').trim();

  // Only attempt region-level geocoding when we have a real region string
  // that is meaningfully different from the country name
  const hasRealRegion =
    cleanRegion.length > 0 &&
    cleanRegion.toLowerCase() !== cleanCountry.toLowerCase() &&
    cleanRegion.toLowerCase() !== 'unknown' &&
    cleanRegion.toLowerCase() !== 'n/a';

  const nominatimFetch = async (query) => {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&addressdetails=0`;
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'ScamShield-AI/1.0' } });
    clearTimeout(tid);
    const data = await res.json();
    return data && data[0] ? data[0] : null;
  };

  try {
    // 1. Try region + country first (if region is meaningful)
    if (hasRealRegion) {
      const regionResult = await nominatimFetch(`${cleanRegion}, ${cleanCountry}`);
      if (regionResult) {
        return {
          coordinates: [parseFloat(regionResult.lon), parseFloat(regionResult.lat)],
          displayName: regionResult.display_name,
          precision: 'region',
        };
      }
    }

    // 2. Fall back to country-level only if we have a country
    if (cleanCountry) {
      const countryResult = await nominatimFetch(cleanCountry);
      if (countryResult) {
        return {
          coordinates: [parseFloat(countryResult.lon), parseFloat(countryResult.lat)],
          displayName: countryResult.display_name,
          precision: 'country',
        };
      }
    }
  } catch (e) {
    console.warn('[geocodeRegion] Failed:', e.message);
  }
  return null;
};

export const getMapReports = async (req, res, next) => {
  try {
    const reports = await Report.find({
      status: { $in: ['pending', 'under_review', 'resolved'] },
      'location.coordinates': { $exists: true, $ne: [] },
    })
      .sort({ createdAt: -1 })
      .limit(200)
      .select('title category description location aiAnalysis createdAt')
      .lean();

    res.status(200).json({
      success: true,
      data: { reports },
    });
  } catch (error) {
    next(error);
  }
};

export const submitContact = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    const contact = await ContactMessage.create({
      name,
      email,
      subject,
      message,
    });

    return res.status(201).json({
      success: true,
      message: 'Contact message sent successfully',
      data: { contact },
    });
  } catch (error) {
    next(error);
  }
};

export const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [
      recentInvestigations,
      recentAlerts,
      totalInvestigations,
      highRiskDetections,
      communityReports,
      aiAnalysesCompleted,
    ] = await Promise.all([
      Investigation.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Report.find({ status: 'resolved' })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title category location country aiAnalysis createdAt')
        .lean(),
      Investigation.countDocuments({ userId }),
      Investigation.countDocuments({ userId, 'aiAnalysis.score': { $gte: 70 } }),
      Report.countDocuments({ userId }),
      Investigation.countDocuments({ userId, aiAnalysis: { $ne: null } }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        recentInvestigations,
        recentAlerts,
        stats: {
          totalInvestigations,
          highRiskDetections,
          communityReports,
          aiAnalysesCompleted,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Phone lookup: validate + geocode (no report saved) ───────────────────────
export const phoneLocationLookup = async (req, res, next) => {
  try {
    const rawPhone = (req.body.phone || '').toString().trim();
    if (!rawPhone) {
      return res.status(400).json({ success: false, message: 'Phone number is required.' });
    }
    const phone = rawPhone.replace(/[^+\d\s\-().]/g, '').trim();
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Invalid phone number format.' });
    }

    const apiKey = (process.env.VERIPHONE_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(503).json({ success: false, message: 'Phone lookup service not configured.' });
    }

    // 1. Veriphone
    let vData = null;
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 10000);
      const vpRes = await fetch(
        `https://api.veriphone.io/v2/verify?phone=${encodeURIComponent(phone)}&key=${apiKey}`,
        { signal: ctrl.signal }
      );
      clearTimeout(tid);
      if (!vpRes.ok) {
        return res.status(502).json({ success: false, message: 'Unable to verify this phone number at the moment.' });
      }
      vData = await vpRes.json();
      if (vData.status && vData.status !== 'success') {
        return res.status(502).json({ success: false, message: 'Unable to verify this phone number at the moment.' });
      }
    } catch (err) {
      return res.status(502).json({ success: false, message: 'Unable to verify this phone number at the moment.' });
    }

    // 2. Geocode the region — only use phone_region if it's different from country
    const region = vData.phone_region || '';
    const geoResult = await geocodeRegion(region, vData.country);

    return res.status(200).json({
      success: true,
      data: {
        phone,
        phone_valid: vData.phone_valid,
        phone_type: vData.phone_type || '',
        carrier: vData.carrier || '',
        country: vData.country || '',
        country_code: vData.country_code || '',
        phone_region: vData.phone_region || '',
        international_number: vData.international_number || phone,
        local_number: vData.local_number || '',
        location: geoResult
          ? {
              coordinates: geoResult.coordinates,
              address: geoResult.displayName,
              city: geoResult.precision === 'region' ? (vData.phone_region || vData.country) : vData.country,
              country: vData.country || '',
              precision: geoResult.precision, // 'region' | 'country'
            }
          : null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── Phone report: validate + geocode + save report ───────────────────────────
export const submitPhoneReport = async (req, res, next) => {
  try {
    const { phone, description, isAnonymous } = req.body;
    const userId = req.user.id;

    if (!phone || !description) {
      return res.status(400).json({ success: false, message: 'Phone number and description are required.' });
    }

    const cleanPhone = phone.replace(/[^+\d\s\-().]/g, '').trim();
    const apiKey = (process.env.VERIPHONE_API_KEY || '').trim();

    let vData = null;
    let locationData = null;

    if (apiKey) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 10000);
        const vpRes = await fetch(
          `https://api.veriphone.io/v2/verify?phone=${encodeURIComponent(cleanPhone)}&key=${apiKey}`,
          { signal: ctrl.signal }
        );
        clearTimeout(tid);
        if (vpRes.ok) {
          vData = await vpRes.json();
          if (vData.status && vData.status !== 'success') vData = null;
        }
      } catch (e) {
        console.warn('[submitPhoneReport] Veriphone error:', e.message);
      }

      if (vData) {
        const region = vData.phone_region || vData.country || '';
        const geoResult = await geocodeRegion(region, vData.country);
        if (geoResult) {
          locationData = {
            type: 'Point',
            coordinates: geoResult.coordinates,
            address: geoResult.displayName,
            city: vData.phone_region || vData.country || '',
            country: vData.country || '',
          };
        }
      }
    }

    const intlNumber = vData?.international_number || cleanPhone;
    const carrier = vData?.carrier || '';
    const country = vData?.country || '';
    const region = vData?.phone_region || '';

    const report = await Report.create({
      userId,
      title: `Phone Scam: ${intlNumber}`,
      description: `${description}\n\nCarrier: ${carrier || 'N/A'} | Country: ${country || 'N/A'} | Region: ${region || 'N/A'}`,
      category: 'scam',
      status: 'pending',
      isAnonymous: Boolean(isAnonymous),
      evidence: [{ type: 'text', content: `Phone: ${intlNumber}` }],
      ...(locationData ? { location: locationData } : {}),
    });

    if (isGroqAvailable()) {
      try {
        const completion = await chatCompletion({
          messages: [
            { role: 'system', content: 'You are a scam report analyzer. Analyze the phone scam report below. Return ONLY valid JSON with no markdown: { "isLikelyScam": boolean, "confidence": number (0-1), "riskLevel": "low"|"medium"|"high", "reasoning": "brief explanation in 1-2 sentences" }' },
            { role: 'user', content: `Phone: ${intlNumber}\nDescription: ${description}` },
          ],
          temperature: 0.1,
          maxTokens: 300,
        });
        const text = completion.choices?.[0]?.message?.content || '';
        const cleaned = text.replace(/```json\s*/g, '').replace(/```/g, '').trim();
        report.aiAnalysis = JSON.parse(cleaned);
        await report.save();
      } catch (e) {
        console.warn('[submitPhoneReport] AI analysis error:', e.message);
      }
    }

    await Notification.create({
      userId: userId,
      type: 'phone_multiple_reports',
      title: 'Report Submitted',
      message: `Your phone scam report for ${intlNumber || cleanPhone} has been submitted and is under review.`,
      icon: 'phone',
      actionUrl: '/dashboard/investigations',
    });

    return res.status(201).json({
      success: true,
      message: 'Phone report submitted successfully.',
      data: {
        report,
        veriphoneData: vData,
        location: locationData,
      },
    });
  } catch (error) {
    next(error);
  }
};
