import dns from 'dns';
import { URL as NodeURL } from 'url';
import Investigation from '../models/Investigation.js';
import { chatCompletion, isGroqAvailable } from '../utils/groq.js';
import { safeParseJSON } from '../utils/aiHelpers.js';

const URL_SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorte.st', 'short.io'
]);

const SUSPICIOUS_TLDS = new Set([
  '.tk', '.ml', '.ga', '.cf', '.gq', '.xyz', '.top', '.click', '.download', '.zip', '.review', '.bid', '.trade', '.party', '.faith', '.science'
]);

const KNOWN_BRANDS = [
  'google', 'facebook', 'apple', 'microsoft', 'amazon', 'paypal', 'netflix', 'instagram', 'twitter', 'linkedin', 'bankofamerica', 'chase', 'wellsfargo', 'citibank', 'zenith', 'gtbank', 'accessbank', 'uba', 'firstbank'
];

const PHISHING_KEYWORDS = [
  'login', 'signin', 'verify', 'verification', 'secure', 'update', 'account', 'password', 'credential', 'banking', 'wallet', 'recover', 'reset', 'confirm'
];

const safeFetch = async (url, opts = {}) => {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), opts.timeout || 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, ...opts });
    clearTimeout(tid);
    return res;
  } catch (e) {
    clearTimeout(tid);
    throw e;
  }
};

const extractMeta = (html) => {
  const get = (rx) => {
    const m = html.match(rx);
    return m ? (m[1] || m[2] || '').trim().slice(0, 300) : null;
  };
  const title = get(/<title[^>]*>([^<]{1,200})<\/title>/i) || get(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) || get(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  const description = get(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) || get(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i) || get(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
  const image = get(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) || get(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) || get(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i) || get(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i);
  return { title: title || null, description: description || null, image: image || null };
};

const extractMainContent = (html) => {
  try {
    // Remove script, style, nav, header, footer, and other non-content elements
    let content = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
      .replace(/<header[\s\S]*?<\/header>/gi, ' ')
      .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
      .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Extract MORE content for better analysis (increased from 1500 to 3000)
    const mainContent = content.slice(0, 3000);
    
    // Extract ALL headings for complete website structure
    const headings = [];
    const h1Matches = html.match(/<h1[^>]*>([^<]+)<\/h1>/gi);
    const h2Matches = html.match(/<h2[^>]*>([^<]+)<\/h2>/gi);
    const h3Matches = html.match(/<h3[^>]*>([^<]+)<\/h3>/gi);
    if (h1Matches) headings.push(...h1Matches.slice(0, 3).map(h => h.replace(/<[^>]+>/g, '')));
    if (h2Matches) headings.push(...h2Matches.slice(0, 8).map(h => h.replace(/<[^>]+>/g, '')));
    if (h3Matches) headings.push(...h3Matches.slice(0, 5).map(h => h.replace(/<[^>]+>/g, '')));

    // Extract links to understand website purpose
    const links = [];
    const linkMatches = html.match(/<a[^>]+href=["']([^"']+)["'][^>]*>([^<]+)<\/a>/gi);
    if (linkMatches) {
      links.push(...linkMatches.slice(0, 15).map(l => {
        const hrefMatch = l.match(/href=["']([^"']+)["']/);
        const textMatch = l.match(/>([^<]+)<\//);
        return hrefMatch && textMatch ? `${textMatch[1].trim()}: ${hrefMatch[1]}` : null;
      }).filter(Boolean));
    }

    // Extract ALL images with alt text for visual analysis
    const images = [];
    const imgMatches = html.match(/<img[^>]+>/gi);
    if (imgMatches) {
      images.push(...imgMatches.slice(0, 20).map(img => {
        const srcMatch = img.match(/src=["']([^"']+)["']/i);
        const altMatch = img.match(/alt=["']([^"']*)["']/i);
        const src = srcMatch ? srcMatch[1] : null;
        const alt = altMatch ? altMatch[1] : '';
        if (!src) return null;
        // Resolve relative URLs
        let absSrc = src;
        if (src && !src.match(/^https?:\/\//i)) {
          try { absSrc = new NodeURL(src, baseUrl).href; } catch { absSrc = src; }
        }
        // Generate description from filename and alt text
        let description = alt || '';
        if (!description) {
          const filename = absSrc.split('/').pop().split('?')[0].split('.')[0];
          description = `Image: ${filename.replace(/[-_]/g, ' ')}`;
        }
        return { src: absSrc, alt: alt || null, description: description.slice(0, 100) };
      }).filter(Boolean));
    }

    return {
      text: mainContent,
      headings: headings.slice(0, 15),
      links: links.slice(0, 15),
      images: images.slice(0, 20),
      wordCount: content.split(/\s+/).length
    };
  } catch (error) {
    return { text: '', headings: [], links: [], wordCount: 0 };
  }
};

const extractWebsitePreview = async (url, html, baseUrl) => {
  try {
    const parsed = new NodeURL(baseUrl);
    const domain = parsed.hostname;
    const isFreeDomain = domain.endsWith('.vercel.app') || 
                         domain.endsWith('.netlify.app') || 
                         domain.endsWith('.pages.dev') ||
                         domain.endsWith('.herokuapp.com') ||
                         domain.endsWith('.replit.app') ||
                         domain.endsWith('.codepen.io') ||
                         domain.endsWith('.github.io') ||
                         domain.endsWith('.surge.sh') ||
                         domain.endsWith('.fly.dev') ||
                         domain.endsWith('.railway.app');

    // Try to find Open Graph or Twitter Card image first
    const ogImageMatch = html.match(/<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/i) 
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/i);
    const twitterImageMatch = html.match(/<meta[^>]+(?:property|name)=["']twitter:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']twitter:image["']/i);
    
    let previewImage = ogImageMatch?.[1] || twitterImageMatch?.[1] || null;
    
    // If we found an image, make sure it's an absolute URL
    if (previewImage && !previewImage.match(/^https?:\/\//i)) {
      try {
        previewImage = new NodeURL(previewImage, baseUrl).href;
      } catch {
        previewImage = null;
      }
    }

    // For free domains or if no preview image found, try Microlink API for actual screenshot
    if (!previewImage || isFreeDomain) {
      try {
        const microlinkUrl = `https://api.microlink.io/?url=${encodeURIComponent(baseUrl)}&screenshot=true&meta=false&waitUntil=networkidle2&timeout=10000`;
        const microlinkRes = await safeFetch(microlinkUrl, { timeout: 12000 });
        if (microlinkRes.ok) {
          const microlinkData = await microlinkRes.json();
          if (microlinkData.data?.screenshot?.url) {
            previewImage = microlinkData.data.screenshot.url;
            return {
              previewImage,
              hasCustomPreview: false,
              isScreenshot: true,
              provider: 'microlink'
            };
          }
        }
      } catch (e) {
        console.warn('[URL] Microlink screenshot failed:', e.message);
      }
    }

    // Fallback to Google favicon service
    if (!previewImage) {
      previewImage = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
    }
    
    return {
      previewImage,
      hasCustomPreview: !!(ogImageMatch || twitterImageMatch),
      isScreenshot: false,
      provider: previewImage.includes('google.com/s2/favicons') ? 'favicon' : 'meta'
    };
  } catch (error) {
    console.error('[URL] Preview extraction error:', error.message);
    return {
      previewImage: `https://www.google.com/s2/favicons?domain=${new NodeURL(baseUrl).hostname}&sz=128`,
      hasCustomPreview: false,
      isScreenshot: false,
      provider: 'favicon'
    };
  }
};

const getRdap = async (domain) => {
  try {
    const res = await safeFetch(`https://rdap.org/domain/${domain}`, { timeout: 8000 });
    if (!res.ok) return null;
    const data = await res.json();
    const events = data.events || [];
    const reg = events.find(e => e.eventAction === 'registration');
    const exp = events.find(e => e.eventAction === 'expiration');
    let registrar = null;
    for (const ent of (data.entities || [])) {
      if (ent.roles?.includes('registrar')) {
        for (const f of (ent.vcardArray?.[1] || [])) {
          if (f[0] === 'fn') { registrar = f[3]; break; }
        }
        if (!registrar && ent.handle) registrar = ent.handle;
        break;
      }
    }
    const regDate = reg?.eventDate ? new Date(reg.eventDate) : null;
    const expDate = exp?.eventDate ? new Date(exp.eventDate) : null;
    let domainAge = null;
    let ageDays = null;
    if (regDate) {
      ageDays = Math.floor((Date.now() - regDate.getTime()) / 86400000);
      const yrs = Math.floor(ageDays / 365);
      const mos = Math.floor(ageDays / 30);
      domainAge = yrs > 0 ? `${yrs} year${yrs > 1 ? 's' : ''}` : `${mos} month${mos !== 1 ? 's' : ''}`;
    }
    return {
      registrationDate: regDate?.toISOString() || null,
      expirationDate: expDate?.toISOString() || null,
      domainAge,
      ageDays,
      registrar: registrar || null,
      nameservers: (data.nameservers || []).map(n => n.ldhName).filter(Boolean),
      status: (data.status || []).filter(s => !s.includes('http')),
    };
  } catch (e) {
    return null;
  }
};

const getGeo = async (ip) => {
  try {
    const res = await safeFetch(`http://ip-api.com/json/${ip}?fields=status,country,regionName,city,isp,org,as,lat,lon`, { timeout: 6000 });
    if (!res.ok) return null;
    const d = await res.json();
    if (d.status !== 'success') return null;
    return { country: d.country, region: d.regionName, city: d.city, isp: d.isp, org: d.org, asn: d.as, lat: d.lat, lon: d.lon };
  } catch {
    return null;
  }
};

const categorize = (title, desc, domain, html) => {
  const t = [title, desc, domain, (html || '').slice(0, 2000)].join(' ').toLowerCase();
  if (/(bank|banking|finance|financial|credit|loan|mortgage)/.test(t)) return 'Banking';
  if (/(shop|store|buy|cart|checkout|ecommerce|product|price)/.test(t)) return 'Shopping';
  if (/(crypto|bitcoin|ethereum|blockchain|token|nft|defi)/.test(t)) return 'Cryptocurrency';
  if (/(gov|government|official|ministry|federal|national)/.test(t)) return 'Government';
  if (/(news|media|press|article|journalist|breaking)/.test(t)) return 'News / Media';
  if (/(social|profile|friend|follow|post|share|network)/.test(t)) return 'Social Media';
  if (/(university|college|school|education|learn|course|student)/.test(t)) return 'Education';
  if (/(health|medical|hospital|doctor|clinic|pharma)/.test(t)) return 'Healthcare';
  if (/(tech|software|app|api|cloud|developer|saas|platform)/.test(t)) return 'Technology';
  return 'General';
};

const analyzeSecurity = (parsed, rdap, finalUrl, inputUrl, wasFetched) => {
  const issues = [], flags = [];
  let score = 0;
  const httpsEnabled = parsed.protocol === 'https:';
  if (!httpsEnabled) { issues.push('No HTTPS encryption detected'); score += 20; flags.push('no_https'); }
  const host = parsed.hostname;
  const isShortened = URL_SHORTENERS.has(host);
  if (isShortened) { issues.push('Shortened/redirect URL detected'); score += 15; flags.push('shortened_url'); }
  const tld = '.' + host.split('.').pop().toLowerCase();
  if (SUSPICIOUS_TLDS.has(tld)) { issues.push(`Suspicious top-level domain: ${tld}`); score += 25; flags.push('suspicious_tld'); }
  if (rdap?.ageDays != null && rdap.ageDays < 30) { issues.push('Domain is newly registered (< 30 days)'); score += 40; flags.push('newly_registered'); }
  else if (rdap?.ageDays != null && rdap.ageDays < 90) { issues.push('Domain registered less than 90 days ago'); score += 20; flags.push('recently_registered'); }
  const domainBase = host.replace(/^www\./, '').toLowerCase().replace(/[.-]/g, '');
  for (const brand of KNOWN_BRANDS) {
    const hostClean = host.replace(/^www\./, '').toLowerCase();
    if (domainBase.includes(brand) && hostClean !== `${brand}.com` && hostClean !== `${brand}.org` && hostClean !== `${brand}.net`) {
      issues.push(`Possible brand impersonation: "${brand}"`);
      score += 35;
      flags.push('typosquatting');
      break;
    }
  }
  const fullUrl = (parsed.hostname + parsed.pathname).toLowerCase();
  const foundKws = PHISHING_KEYWORDS.filter(k => fullUrl.includes(k));
  if (foundKws.length >= 2) { issues.push(`Phishing keywords in URL: ${foundKws.join(', ')}`); score += 20; flags.push('phishing_keywords'); }
  const subCount = parsed.hostname.split('.').length - 2;
  if (subCount > 2) { issues.push('Excessive subdomains detected'); score += 15; flags.push('deep_subdomains'); }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) { issues.push('URL uses raw IP address instead of domain'); score += 25; flags.push('ip_as_domain'); }
  const wasRedirected = wasFetched && finalUrl && finalUrl !== inputUrl;
  if (wasRedirected) { issues.push('URL redirects to a different address'); score += 10; flags.push('redirect'); }
  score = Math.min(score, 100);
  const riskLevel = score >= 70 ? 'critical' : score >= 50 ? 'high' : score >= 25 ? 'medium' : score >= 10 ? 'low' : 'safe';
  return { httpsEnabled, isShortened, suspiciousTld: SUSPICIOUS_TLDS.has(tld), wasRedirected, foundKeywords: foundKws, issues, flags, score, riskLevel };
};

export const investigateUrl = async (req, res, next) => {
  try {
    const rawUrl = (req.body.url || '').trim();
    if (!rawUrl) return res.status(400).json({ success: false, message: 'URL is required.' });
    let parsed;
    try { parsed = new NodeURL(rawUrl.match(/^https?:\/\//i) ? rawUrl : `https://${rawUrl}`); }
    catch { return res.status(400).json({ success: false, message: 'Invalid URL format.' }); }
    const domain = parsed.hostname.replace(/^www\./, '');
    const normalizedUrl = parsed.href;

    let html = '', finalUrl = normalizedUrl, httpStatus = null, wasFetched = false;
    try {
      const pr = await safeFetch(normalizedUrl, {
        timeout: 12000,
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ScamShield/1.0)' },
      });
      html = await pr.text().catch(() => '');
      finalUrl = pr.url || normalizedUrl;
      httpStatus = pr.status;
      wasFetched = true;
    } catch (e) { console.warn('[URL] Page fetch failed:', e.message); }

    const { title, description, image: metaImage } = extractMeta(html);
    const category = categorize(title, description, domain, html);
    const websitePreview = await extractWebsitePreview(normalizedUrl, html, normalizedUrl);
    const mainContent = extractMainContent(html);

    let ip = null;
    try { const addrs = await dns.promises.resolve4(parsed.hostname); ip = addrs[0] || null; }
    catch { try { const v6 = await dns.promises.resolve6(parsed.hostname); ip = v6[0] || null; } catch {} }

    const [geo, rdap] = await Promise.all([
      ip ? getGeo(ip) : Promise.resolve(null),
      getRdap(domain),
    ]);

    const security = analyzeSecurity(parsed, rdap, finalUrl, normalizedUrl, wasFetched);

    let ai = null;
    if (isGroqAvailable()) {
      const imageDescriptions = mainContent.images.map(img => `- ${img.description}${img.alt ? ` (alt: "${img.alt}")` : ''}`).join('\n') || 'No images found on page';
      const prompt = `You are a cybersecurity expert AI. Your job is to thoroughly analyze a website and tell the user EXACTLY what this website is about, what it does, what content is on it, and clearly state if it is a SCAM or LEGITIMATE.

IMPORTANT: Read the website content below carefully and analyze it in detail. Do NOT give generic responses - specifically describe what you find on this actual website.

URL: ${normalizedUrl}
Domain: ${domain}
Website Title: ${title || 'Unknown'}
Meta Description: ${description || 'N/A'}
Detected Category: ${category}

━━━ PAGE CONTENT (read and analyze this carefully) ━━━
${mainContent.text.slice(0, 2000)}

━━━ PAGE HEADINGS (shows what the website talks about) ━━━
${mainContent.headings.slice(0, 10).join('\n') || 'No headings found'}

━━━ PAGE LINKS (shows what the website links to) ━━━
${mainContent.links.slice(0, 10).join('\n') || 'No links extracted'}

━━━ WEBSITE IMAGES (visual content analysis - alt text and filenames) ━━━
${imageDescriptions}

━━━ TECHNICAL INFO ━━━
Security: ${security.httpsEnabled ? 'HTTPS Enabled' : 'No HTTPS'}
Domain Age: ${rdap?.domainAge || 'Unknown'}
Registrar: ${rdap?.registrar || 'Unknown'}
Hosting: ${geo?.country || 'Unknown'} (${geo?.isp || 'Unknown'})
Security Score: ${security.score}/100
Page Word Count: ${mainContent.wordCount || 'Unknown'}
Total Images Found: ${mainContent.images.length}

Now, based on ALL of the above information including the images, respond with ONLY valid JSON:
{
  "isScam": true or false,
  "riskLevel": "safe|low|medium|high|critical",
  "confidence": 0-100,
  "summary": "THOROUGH analysis (4-6 sentences) explaining EXACTLY what this website is about based on the actual content I provided. Mention specific features, pages, services, and visual elements found on the site. Describe what the images show. If it's a scam, explain why. If it's legitimate, explain what it does.",
  "verdict": "ONE clear sentence that directly states whether this is a scam or legitimate website, and why.",
  "websiteFunction": "In 2-3 clear sentences, explain what this website actually does based on the content and images I provided above. Include specific details about the services, products, or information the website offers, and describe what the visual elements (images) suggest about the website's purpose."
}"`;
      try {
        const c = await chatCompletion({ messages: [{ role: 'user', content: prompt }], temperature: 0.2, maxTokens: 800 });
        ai = safeParseJSON(c.choices?.[0]?.message?.content || '');
      } catch (e) { console.warn('[URL] Groq error:', e.message); }
    }
    if (!ai) ai = { summary: 'AI analysis temporarily unavailable.', category, isScam: security.score >= 70, riskLevel: security.riskLevel, confidence: 60, organizationName: null, warningSigns: security.issues, safeAdvice: ['Verify this website before entering personal information.'], verdict: 'Manual review recommended.' };

    const finalRisk = ai.riskLevel || security.riskLevel;
    const scoreMap = { critical: 90, high: 70, medium: 45, low: 15, safe: 5 };
    const finalScore = scoreMap[finalRisk] || security.score;

    const scanMetadata = {
      type: 'url',
      url: normalizedUrl,
      domain,
      basic: { title: title || domain, websiteName: title ? title.slice(0, 40) : domain, domainName: domain, organizationName: ai.organizationName || null, description: description || 'No description meta tag found.', category: ai.category || category, httpsEnabled: security.httpsEnabled, httpStatus, finalUrl: finalUrl !== normalizedUrl ? finalUrl : null },
      domainInfo: rdap || { registrationDate: null, expirationDate: null, domainAge: 'Unknown', registrar: 'Unknown', nameservers: [], status: [] },
      hosting: { ipAddress: ip || 'Unknown', provider: geo?.isp || geo?.org || 'Unknown', country: geo?.country || 'Unknown', region: geo?.region || 'Unknown', city: geo?.city || 'Unknown', asn: geo?.asn || 'Unknown', coordinates: (geo?.lat && geo?.lon) ? [geo.lon, geo.lat] : null },
      security: { ...security, sslStatus: security.httpsEnabled ? 'Valid HTTPS Certificate' : 'Missing HTTPS Encryption', dnsStatus: ip ? 'Resolved' : 'Failed to Resolve' },
      aiAnalysis: ai,
      websitePreview: {
        imageUrl: websitePreview.previewImage,
        hasCustomPreview: websitePreview.hasCustomPreview,
        isScreenshot: websitePreview.isScreenshot,
        metaImage: metaImage
      },
      contentAnalysis: {
        headings: mainContent.headings,
        links: mainContent.links,
        images: mainContent.images,
        contentSnippet: mainContent.text.slice(0, 300),
        wordCount: mainContent.wordCount
      }
    };

    const inv = await Investigation.create({
      userId: req.user.id,
      title: `URL: ${domain}`,
      description: `Website investigation for ${normalizedUrl}`,
      evidence: [{ type: 'url', value: normalizedUrl, label: 'Website URL' }],
      priority: finalScore >= 70 ? 'high' : finalScore >= 45 ? 'medium' : 'low',
      status: 'in_progress',
      investigationType: 'url',
      tags: ['url-investigation', ...security.flags.slice(0, 3)],
      aiAnalysis: { summary: ai.summary, riskLevel: finalRisk, score: finalScore, threats: ai.warningSigns || [], indicators: security.flags, recommendations: ai.safeAdvice || [], processedAt: new Date() },
      scanMetadata,
    });

    return res.status(200).json({ success: true, data: { investigationId: inv._id, investigation: inv, ...scanMetadata } });
  } catch (err) { console.error('[investigateUrl]', err.message); next(err); }
};
