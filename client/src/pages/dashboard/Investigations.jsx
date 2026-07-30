import { useState, useEffect, useCallback, useRef } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { motion } from 'framer-motion';
import jsQR from 'jsqr';
import {
  Search, Plus, AlertCircle, Shield, ShieldAlert, Loader, Globe, Mail, Phone,
  QrCode, Image as ImageIcon, Wallet, FileText, Brain, X, Trash2, ChevronDown,
  ChevronRight, Users, Link as LinkIcon, AlertTriangle, Download, Upload, Server,
  Lock, CheckCircle2, XCircle, Info, Sparkles, Send, MapPin
} from 'lucide-react';
import { investigationAPI } from '../../utils/api';
import { toast } from '../../components/shared/Toast';
import NetworkGraph from '../../components/shared/NetworkGraph';
import PremiumComingSoon from '../../components/shared/PremiumComingSoon';

const FILE_TYPES = ['image', 'qr_code', 'screenshot'];

const SCAN_TYPES = [
  { value: 'url', label: 'Website URL', icon: Globe, placeholder: 'https://suspicious-site.com' },
  { value: 'email', label: 'Email Address', icon: Mail, placeholder: 'suspicious@email.com' },
  { value: 'phone', label: 'Phone Number', icon: Phone, placeholder: '+1 (555) 123-4567' },
  { value: 'text', label: 'Text Message', icon: FileText, placeholder: 'Paste suspicious text message...' },
  { value: 'image', label: 'Screenshot / Image', icon: ImageIcon, placeholder: 'Upload or paste image URL' },
  { value: 'wallet', label: 'Crypto Wallet', icon: Wallet, placeholder: '0x... or bc1...' },
  { value: 'qr_code', label: 'QR Code', icon: QrCode, placeholder: 'Paste QR data or upload image' },
];

const EVIDENCE_TYPES = [
  { value: 'url', label: 'URL/Website', icon: Globe },
  { value: 'email', label: 'Email Address', icon: Mail },
  { value: 'phone', label: 'Phone Number', icon: Phone },
  { value: 'text', label: 'Text/Message', icon: FileText },
  { value: 'wallet', label: 'Crypto Wallet', icon: Wallet },
  { value: 'qr_code', label: 'QR Code', icon: QrCode },
  { value: 'image', label: 'Image/Screenshot', icon: ImageIcon },
  { value: 'file', label: 'Document', icon: FileText },
];

export default function Investigations() {
  const reportRef = useRef(null);
  const fileInputRef = useRef(null);

  const [investigations, setInvestigations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showNewScan, setShowNewScan] = useState(false);

  const [scanType, setScanType] = useState('url');
  const [scanValue, setScanValue] = useState('');
  const [scanFile, setScanFile] = useState(null);
  const [scanning, setScanning] = useState(false);

  const [expandedId, setExpandedId] = useState(null);
  const [expandedData, setExpandedData] = useState(null);
  const [expandedLoading, setExpandedLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('evidence');
  const [analyzing, setAnalyzing] = useState(false);
  const [autoAnalyzing, setAutoAnalyzing] = useState(false);
  const [graphData, setGraphData] = useState(null);

  const [newEvidenceType, setNewEvidenceType] = useState('url');
  const [newEvidenceValue, setNewEvidenceValue] = useState('');
  const [newEvidenceLabel, setNewEvidenceLabel] = useState('');
  const [addingEvidence, setAddingEvidence] = useState(false);

  const fetchInvestigations = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      const res = await investigationAPI.getAll(params);
      setInvestigations(res.data.data.investigations);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load investigations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInvestigations(); }, [page, statusFilter]);

  useEffect(() => {
    if (!expandedId) { setExpandedData(null); setGraphData(null); return; }
    const fetchDetail = async () => {
      setExpandedLoading(true);
      setError('');
      try {
        const res = await investigationAPI.getById(expandedId);
        const inv = res.data.data.investigation;
        setExpandedData(inv);
        if (inv.aiAnalysis?.summary || inv.scanMetadata || autoAnalyzing) {
          setActiveTab('analysis');
        } else {
          setActiveTab('evidence');
        }
        setGraphData(null);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load investigation');
        setExpandedId(null);
      } finally {
        setExpandedLoading(false);
      }
    };
    fetchDetail();
  }, [expandedId]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchInvestigations();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this investigation? This action cannot be undone.')) {
      return;
    }
    try {
      await investigationAPI.delete(id);
      setInvestigations(investigations.filter(inv => inv._id !== id));
      if (expandedId === id) {
        setExpandedId(null);
        setExpandedData(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete investigation');
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setScanValue(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  // ── QR Code Detection ──────────────────────────────────────────────────
  const detectQRCode = (imageDataUrl) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });
        
        if (code) {
          resolve({ success: true, data: code.data });
        } else {
          resolve({ success: false, error: 'No QR code detected in the image. Please upload a valid QR code screenshot.' });
        }
      };
      img.onerror = () => {
        reject(new Error('Failed to load image for QR code detection'));
      };
      img.src = imageDataUrl;
    });
  };

  const handleScan = async (e) => {
    e.preventDefault();
    if (!scanValue.trim()) return;
    setScanning(true);
    setError('');
    
    // ── QR Code Validation ─────────────────────────────────────────────
    if (scanType === 'qr_code') {
      try {
        // Check if a file/image was uploaded
        if (!scanFile && !scanValue.includes('data:image')) {
          setError('Please upload a QR code image. This is not a valid QR code screenshot.');
          setScanning(false);
          return;
        }
        
        // Detect QR code in the image
        const qrResult = await detectQRCode(scanValue);
        if (!qrResult.success) {
          setError(qrResult.error || 'This is not a QR code screenshot. Please upload a valid QR code image.');
          setScanning(false);
          return;
        }
        
        // QR code detected - use the decoded data
        setScanValue(qrResult.data);
      } catch (err) {
        setError('Failed to validate QR code. Please try again with a clear QR code image.');
        setScanning(false);
        return;
      }
    }
    
    try {
      if (scanType === 'phone') {
        const res = await investigationAPI.validatePhone({ phone: scanValue });
        setShowNewScan(false);
        setScanValue('');
        setScanFile(null);
        setPage(1);
        await fetchInvestigations();
        setExpandedId(res.data.data.investigationId);
        setActiveTab('analysis');
        setScanning(false);
        return;
      }
      if (scanType === 'url') {
        const res = await investigationAPI.investigateUrl({ url: scanValue });
        setShowNewScan(false);
        setScanValue('');
        setScanFile(null);
        setPage(1);
        await fetchInvestigations();
        setExpandedId(res.data.data.investigationId);
        setActiveTab('analysis');
        setScanning(false);
        return;
      }
      if (scanType === 'email') {
        const res = await investigationAPI.investigateEmail({ email: scanValue });
        setShowNewScan(false);
        setScanValue('');
        setScanFile(null);
        setPage(1);
        await fetchInvestigations();
        setExpandedId(res.data.data.investigationId);
        setActiveTab('analysis');
        setScanning(false);
        return;
      }
      if (scanType === 'text') {
        const res = await investigationAPI.investigateText({ text: scanValue });
        setShowNewScan(false);
        setScanValue('');
        setScanFile(null);
        setPage(1);
        await fetchInvestigations();
        setExpandedId(res.data.data.investigationId);
        setActiveTab('analysis');
        setScanning(false);
        return;
      }

      // Default for image / screenshot / qr_code / wallet
      const label = scanFile ? scanFile.name.slice(0, 40) : scanValue.slice(0, 40);
      const title = `${SCAN_TYPES.find(t => t.value === scanType)?.label || 'Scan'} — ${label}`;
      const res = await investigationAPI.create({ title, description: `Investigating ${scanType}: ${label}` });
      const inv = res.data.data.investigation;
      await investigationAPI.addEvidence(inv._id, { type: scanType, value: scanValue, label });
      setShowNewScan(false);
      setScanValue('');
      setScanFile(null);
      setPage(1);
      setAutoAnalyzing(true);
      setExpandedId(inv._id);
      try {
        const analysisRes = await investigationAPI.analyze(inv._id);
        setExpandedData(analysisRes.data.data.investigation);
        setActiveTab('analysis');
        const updated = investigations.map(i => i._id === inv._id ? { ...i, aiAnalysis: analysisRes.data.data.investigation.aiAnalysis, status: 'in_progress' } : i);
        setInvestigations(updated);
      } catch (analysisErr) {
        const msg = analysisErr.response?.data?.message || 'AI analysis failed. Please try again.';
        setError(msg);
        toast.error(msg);
      }
      setAutoAnalyzing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete investigation scan');
    } finally {
      setScanning(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const fetchGraph = async (id) => {
    try {
      const res = await investigationAPI.getGraph(id);
      setGraphData(res.data.data);
      setActiveTab('graph');
    } catch (e) { void e; }
  };

  const handleAnalyze = async (id) => {
    setAnalyzing(true);
    try {
      const res = await investigationAPI.analyze(id);
      setExpandedData(res.data.data.investigation);
      setActiveTab('analysis');
      const updated = investigations.map(i => i._id === id ? { ...i, aiAnalysis: res.data.data.investigation.aiAnalysis, status: 'in_progress' } : i);
      setInvestigations(updated);
    } catch (err) {
      setError(err.response?.data?.message || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddEvidence = async (e) => {
    e.preventDefault();
    if (!newEvidenceValue.trim() || !expandedId) return;
    setAddingEvidence(true);
    try {
      const res = await investigationAPI.addEvidence(expandedId, { type: newEvidenceType, value: newEvidenceValue, label: newEvidenceLabel });
      setExpandedData(res.data.data.investigation);
      setNewEvidenceValue('');
      setNewEvidenceLabel('');
      const updated = investigations.map(i => i._id === expandedId ? { ...i, evidence: res.data.data.investigation.evidence } : i);
      setInvestigations(updated);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add evidence');
    } finally {
      setAddingEvidence(false);
    }
  };

  const handleRemoveEvidence = async (evidenceId) => {
    if (!expandedId) return;
    try {
      const res = await investigationAPI.removeEvidence(expandedId, evidenceId);
      setExpandedData(res.data.data.investigation);
    } catch (err) {
      setError('Failed to remove evidence');
    }
  };

  const downloadReport = async () => {
    if (!expandedData) return;
    const el = reportRef.current;
    if (!el) return;
    try {
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = (canvas.height * pdfW) / canvas.width;
      let heightLeft = pdfH;
      let position = 0;
      pdf.addImage(imgData, 'PNG', 0, position, pdfW, pdfH);
      heightLeft -= pdf.internal.pageSize.getHeight();
      while (heightLeft > 0) {
        position = heightLeft - pdfH;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfW, pdfH);
        heightLeft -= pdf.internal.pageSize.getHeight();
      }
      pdf.save(`ScamShield-Report-${expandedData.title.slice(0, 30).replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);
    } catch (err) {
      setError('Failed to generate PDF');
    }
  };

  const isBase64Image = (v) => typeof v === 'string' && (v.startsWith('data:image/') || v.startsWith('data:application/octet-stream'));

  const statusColors = { open: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', escalated: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400', closed: 'bg-gray-100 text-gray-800 dark:bg-[#0B1220]/30 dark:text-[#64748B]' };
  const priorityColors = { low: 'bg-gray-100 text-gray-600 dark:bg-[#1E293B] dark:text-[#64748B]', medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400', critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };

  const getRiskColorClass = (riskLevel) => {
    switch ((riskLevel || '').toLowerCase()) {
      case 'critical': return 'bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400 border-red-200 dark:border-red-800';
      case 'high': return 'bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400 border-orange-200 dark:border-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/30 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800';
      case 'safe': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
      default: return 'bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400 border-green-200 dark:border-green-800';
    }
  };

  const riskBadge = (score) => {
    if (score >= 70) return { bg: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', label: 'Critical Risk' };
    if (score >= 50) return { bg: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400', label: 'High Risk' };
    if (score >= 25) return { bg: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', label: 'Medium Risk' };
    if (score >= 10) return { bg: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', label: 'Low Risk' };
    return { bg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', label: 'Safe' };
  };

  const invType = expandedData?.investigationType || expandedData?.scanMetadata?.type;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] flex items-center">
            <Brain className="h-7 w-7 text-primary-600 mr-2.5" />
            AI Intelligence Investigation Platform
          </h1>
          <p className="text-gray-600 dark:text-[#64748B] mt-1 text-sm">
            Investigate Website URLs, Emails, Phone Numbers, Text Messages, and Images with deep threat intelligence.
          </p>
        </div>
        <button onClick={() => setShowNewScan(!showNewScan)} className="btn-primary flex items-center space-x-2">
          {showNewScan ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showNewScan ? 'Close' : 'New Investigation'}</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* New Scan Panel */}
      {showNewScan && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="card p-6 border-l-4 border-l-primary-600 shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9] mb-4 flex items-center">
            <Sparkles className="h-5 w-5 text-primary-600 mr-2" />
            Run New Intelligence Scan
          </h3>
          <form onSubmit={handleScan} className="space-y-4">
            <div className="flex flex-wrap gap-2 mb-3">
              {SCAN_TYPES.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => { setScanType(t.value); setScanValue(''); setScanFile(null); }}
                    className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all ${
                      scanType === t.value
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-300 shadow-sm'
                        : 'border-gray-200 dark:border-[#334155] text-gray-600 dark:text-[#64748B] hover:bg-gray-50 dark:hover:bg-[#273449]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-col gap-2">
              {scanType === 'text' ? (
                <textarea
                  value={scanValue}
                  onChange={(e) => setScanValue(e.target.value)}
                  placeholder={SCAN_TYPES.find(t => t.value === scanType)?.placeholder}
                  rows={4}
                  className="input-field flex-1 text-sm font-sans resize-none"
                  required
                />
              ) : (
                <input
                  type={scanType === 'url' ? 'url' : scanType === 'email' ? 'email' : 'text'}
                  value={scanValue}
                  onChange={(e) => setScanValue(e.target.value)}
                  placeholder={SCAN_TYPES.find(t => t.value === scanType)?.placeholder}
                  className="input-field flex-1 text-sm"
                  required
                />
              )}
              {FILE_TYPES.includes(scanType) && (
                <div className="flex items-center gap-2 mt-1">
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-secondary text-sm flex items-center space-x-1.5">
                    <Upload className="h-4 w-4" />
                    <span>{scanFile ? scanFile.name : 'Upload Screenshot / Image'}</span>
                  </button>
                  {scanFile && <button type="button" onClick={() => { setScanFile(null); setScanValue(''); }} className="text-xs text-red-500 hover:underline">Clear</button>}
                </div>
              )}
              {scanValue && isBase64Image(scanValue) && (
                <img src={scanValue} alt="Preview" className="max-h-40 rounded-lg border border-gray-200 dark:border-[#334155] object-contain self-start mt-2" />
              )}
              <button type="submit" disabled={scanning || !scanValue.trim()} className="btn-primary flex items-center justify-center space-x-2 self-start mt-2 px-4 sm:px-6 py-2.5 w-full sm:w-auto">
                {scanning ? <Loader className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                <span>Start Intelligence Scan</span>
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search investigations history..." className="input-field flex-1 text-sm" />
          <button type="submit" className="btn-secondary"><Search className="h-4 w-4" /></button>
        </form>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); setExpandedId(null); }} className="input-field sm:w-44 text-sm">
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="escalated">Escalated</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {/* History List */}
      {loading ? (
        <div className="flex justify-center py-12"><Loader className="h-8 w-8 animate-spin text-primary-600" /></div>
      ) : investigations.length === 0 ? (
        <div className="card p-12 text-center">
          <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9] mb-2">No Investigation History</h3>
          <p className="text-gray-600 dark:text-[#64748B] text-sm mb-4 max-w-md mx-auto">
            Scan a Website URL, Email Address, Phone Number, Text Message, or Image above to generate your first intelligence report.
          </p>
          <button onClick={() => setShowNewScan(true)} className="btn-primary">Start New Investigation</button>
        </div>
      ) : (
        <div className="space-y-3">
          {investigations.map((inv) => (
            <div key={inv._id} className="card overflow-hidden transition-all duration-200">
              <button onClick={() => toggleExpand(inv._id)} className="w-full p-4 flex items-start justify-between gap-4 hover:bg-gray-50/80 dark:hover:bg-[#273449] transition-colors text-left">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    {inv.aiAnalysis?.riskLevel === 'high' || inv.aiAnalysis?.riskLevel === 'critical' ? (
                      <ShieldAlert className="h-4 w-4 text-red-500 shrink-0" />
                    ) : (
                      <Shield className="h-4 w-4 text-primary-500 shrink-0" />
                    )}
                    {inv.scanMetadata?.websitePreview?.imageUrl && (
                      <div className="relative">
                        <img
                          src={inv.scanMetadata.websitePreview.imageUrl}
                          alt=""
                          className="h-5 w-5 rounded object-cover shrink-0"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        {inv.scanMetadata.websitePreview.isScreenshot && (
                          <span className="absolute -top-1 -right-1 text-[8px] bg-blue-500 text-white rounded-full w-3 h-3 flex items-center justify-center">📸</span>
                        )}
                      </div>
                    )}
                    <h3 className="font-semibold text-gray-900 dark:text-[#F1F5F9] truncate text-base">{inv.title}</h3>
                  </div>
                  {inv.description && <p className="text-sm text-gray-600 dark:text-[#64748B] line-clamp-1">{inv.description}</p>}
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColors[inv.status] || ''}`}>{inv.status?.replace(/_/g, ' ')}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${priorityColors[inv.priority] || ''}`}>{inv.priority}</span>
                    {inv.investigationType && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-[#1E293B] text-gray-700 dark:text-[#94A3B8] uppercase">
                        {inv.investigationType}
                      </span>
                    )}
                    {inv.aiAnalysis?.score != null && (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${riskBadge(inv.aiAnalysis.score).bg}`}>
                        Score: {inv.aiAnalysis.score}/100
                      </span>
                    )}
                    <span className="text-xs text-gray-400 ml-auto">
                      {new Date(inv.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                </div>
                <div className="flex-shrink-0 flex items-center gap-2 mt-1">
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(inv._id);
                    }}
                    className="cursor-pointer p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-[#273449] rounded-lg transition-colors inline-flex"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); handleDelete(inv._id); } }}
                    title="Delete investigation"
                  >
                    <Trash2 className="h-4 w-4" />
                  </span>
                  {expandedId === inv._id ? <ChevronDown className="h-5 w-5 text-gray-400" /> : <ChevronRight className="h-5 w-5 text-gray-400" />}
                </div>
              </button>

              {expandedId === inv._id && (
                <div className="border-t border-gray-200 dark:border-[#334155] bg-gray-50/50 dark:bg-[#0B1220]/30">
                  {expandedLoading ? (
                    <div className="flex justify-center py-8"><Loader className="h-6 w-6 animate-spin text-primary-600" /></div>
                  ) : expandedData ? (
                    <div className="p-4 sm:p-6 space-y-4">
                      {/* Sub-header & Action Buttons */}
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center space-x-2">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${statusColors[expandedData.status] || ''}`}>
                            {expandedData.status?.replace(/_/g, ' ')}
                          </span>
                          {expandedData.aiAnalysis?.score != null && (
                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${riskBadge(expandedData.aiAnalysis.score).bg}`}>
                              {riskBadge(expandedData.aiAnalysis.score).label} ({expandedData.aiAnalysis.score}/100)
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <PremiumComingSoon className="hidden sm:inline-flex" />
                          <button onClick={downloadReport} className="btn-secondary text-xs flex items-center space-x-1.5 py-1.5 px-3">
                            <Download className="h-3.5 w-3.5" />
                            <span>Export PDF Report</span>
                          </button>
                        </div>
                      </div>

                      {autoAnalyzing && (
                        <div className="flex items-center space-x-2 text-sm text-primary-600 bg-primary-50 dark:bg-primary-950/30 p-3 rounded-lg">
                          <Loader className="h-4 w-4 animate-spin" />
                          <span>AI threat intelligence running...</span>
                        </div>
                      )}

                      {/* Tabs */}
                      <div className="flex flex-wrap gap-3 border-b border-gray-200 dark:border-[#334155] pt-2">
                        {['analysis', 'evidence', 'graph'].map((tab) => (
                          <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                              activeTab === tab ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                          >
                            {tab === 'analysis' ? 'Intelligence Report' : tab === 'evidence' ? `Evidence (${expandedData.evidence?.length || 0})` : <span className="flex items-center gap-1.5">Network Graph <PremiumComingSoon /></span>}
                          </button>
                        ))}
                      </div>

                      {/* ── INTELLIGENCE REPORT TAB ── */}
                      {activeTab === 'analysis' && (
                        <div className="space-y-6 animate-fadeIn" ref={reportRef}>
                          
                          {/* 1. WEBSITE URL INTELLIGENCE REPORT */}
                          {(invType === 'url' || expandedData.scanMetadata?.type === 'url') && (
                            <div className="space-y-6">
                              <div className="card p-6 border-l-4 border-l-blue-600 bg-white dark:bg-[#1E293B]">
                                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 dark:border-[#334155] pb-4 mb-5 gap-3">
                                  <div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Website Intelligence Report</span>
                                    <h4 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] mt-1 flex items-center">
                                      <Globe className="h-5 w-5 mr-2 text-blue-500" />
                                      {expandedData.scanMetadata?.domain || expandedData.title}
                                    </h4>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getRiskColorClass(expandedData.aiAnalysis?.riskLevel || expandedData.scanMetadata?.security?.riskLevel)}`}>
                                      {expandedData.aiAnalysis?.riskLevel || expandedData.scanMetadata?.security?.riskLevel || 'Safe'} Risk
                                    </span>
                                    <span className="text-sm font-bold text-gray-600 dark:text-[#64748B] bg-gray-100 dark:bg-[#1E293B] px-3 py-1 rounded-full">
                                      Score: {expandedData.aiAnalysis?.score || expandedData.scanMetadata?.security?.score || 0}/100
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Website Purpose and Function */}
                                {(expandedData.aiAnalysis?.websiteFunction || expandedData.aiAnalysis?.summary || expandedData.aiAnalysis?.isScam !== undefined || expandedData.scanMetadata?.contentAnalysis?.headings?.length > 0) && (
                                  <div className="mt-4 space-y-3">
                                    {/* Scam Verdict - BIG & CLEAR */}
                                    {expandedData.aiAnalysis?.isScam !== undefined && (
                                      <div className={`rounded-xl p-5 border-2 ${
                                        expandedData.aiAnalysis.isScam
                                          ? 'bg-red-50 dark:bg-red-950/20 border-red-400 dark:border-red-600'
                                          : 'bg-green-50 dark:bg-green-950/20 border-green-400 dark:border-green-600'
                                      }`}>
                                        <div className="flex items-center justify-between flex-wrap gap-3">
                                          <div className="flex items-center gap-3">
                                            {expandedData.aiAnalysis.isScam ? (
                                              <ShieldAlert className="h-8 w-8 text-red-600 dark:text-red-400" />
                                            ) : (
                                              <Shield className="h-8 w-8 text-green-600 dark:text-green-400" />
                                            )}
                                            <div>
                                              <span className={`text-xl font-extrabold tracking-tight ${
                                                expandedData.aiAnalysis.isScam
                                                  ? 'text-red-700 dark:text-red-400'
                                                  : 'text-green-700 dark:text-green-400'
                                              }`}>
                                                {expandedData.aiAnalysis.isScam ? '⚠️ SCAM DETECTED' : '✅ SAFE / LEGITIMATE'}
                                              </span>
                                              <p className="text-sm mt-1 font-medium text-gray-700 dark:text-[#94A3B8] max-w-xl">
                                                {expandedData.aiAnalysis.verdict || ''}
                                              </p>
                                            </div>
                                          </div>
                                          {expandedData.aiAnalysis.riskLevel && (
                                            <span className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-bold uppercase ${getRiskColorClass(expandedData.aiAnalysis.riskLevel)}`}>
                                              {expandedData.aiAnalysis.riskLevel} Risk
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    )}



                                    {/* AI Detailed Content Summary */}
                                    {expandedData.aiAnalysis?.summary && (
                                      <div>
                                        <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 flex items-center">
                                          <Brain className="h-4 w-4 mr-1.5 text-purple-500" /> What's On This Website - AI Analysis
                                        </h5>
                                        <div className="bg-purple-50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30 rounded-xl p-5">
                                          <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-line">
                                            {expandedData.aiAnalysis.summary}
                                          </p>
                                        </div>
                                      </div>
                                    )}

                                    {/* Website Function */}
                                    {expandedData.aiAnalysis?.websiteFunction && (
                                      <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 rounded-xl p-5">
                                        <div className="flex items-start gap-3">
                                          <Globe className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                                          <div>
                                            <p className="text-xs font-semibold text-gray-500 dark:text-[#64748B] mb-1 uppercase tracking-wide">Website Purpose</p>
                                            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 leading-relaxed">
                                              {expandedData.aiAnalysis.websiteFunction}
                                            </p>
                                          </div>
                                        </div>
                                      </div>
                                    )}

                                    {/* Key Page Sections */}
                                    {expandedData.scanMetadata?.contentAnalysis?.headings?.length > 0 && (
                                      <div>
                                        <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2 flex items-center">
                                          <Info className="h-4 w-4 mr-1.5 text-green-500" /> Key Page Sections
                                        </h5>
                                        <div className="flex flex-wrap gap-1.5">
                                          {expandedData.scanMetadata.contentAnalysis.headings.slice(0, 12).map((heading, idx) => (
                                            <span key={idx} className="text-xs bg-gray-100 dark:bg-[#1E293B] text-gray-700 dark:text-[#94A3B8] px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#334155]">
                                              {heading}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Website Preview Image */}
                                {expandedData.scanMetadata?.websitePreview?.imageUrl && (
                                  <div className="mt-4">
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 flex items-center">
                                      <Globe className="h-4 w-4 mr-1.5 text-blue-500" /> Website Preview
                                    </h5>
                                    <div className="bg-gray-50 dark:bg-[#0B1220]/40 rounded-xl p-4 border border-gray-100 dark:border-[#334155]/50">
                                      <img
                                        src={expandedData.scanMetadata.websitePreview.imageUrl}
                                        alt="Website preview"
                                        className="w-full max-w-md mx-auto rounded-lg shadow-md border border-gray-200 dark:border-[#334155]"
                                        onError={(e) => {
                                          e.target.src = `https://www.google.com/s2/favicons?domain=${expandedData.scanMetadata?.domain}&sz=128`;
                                          e.target.alt = 'Website favicon';
                                        }}
                                      />
                                      {expandedData.scanMetadata.websitePreview.isScreenshot && (
                                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 text-center font-medium">
                                          📸 Actual website screenshot captured
                                        </p>
                                      )}
                                      {expandedData.scanMetadata.websitePreview.hasCustomPreview && !expandedData.scanMetadata.websitePreview.isScreenshot && (
                                        <p className="text-xs text-gray-500 mt-2 text-center">
                                          ✓ Custom website preview image detected
                                        </p>
                                      )}
                                      {!expandedData.scanMetadata.websitePreview.isScreenshot && !expandedData.scanMetadata.websitePreview.hasCustomPreview && (
                                        <p className="text-xs text-gray-400 mt-2 text-center">
                                          Website favicon
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  {/* Basic Information */}
                                  <div>
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 flex items-center">
                                      <Info className="h-4 w-4 mr-1.5 text-blue-500" /> Basic Information
                                    </h5>
                                    <div className="bg-gray-50 dark:bg-[#0B1220]/40 rounded-xl p-4 space-y-2.5 text-sm border border-gray-100 dark:border-[#334155]/50">
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Website Title</span>
                                        <span className="font-semibold text-gray-800 dark:text-gray-200 text-right truncate max-w-[50%]">{expandedData.scanMetadata?.basic?.title || 'Unknown'}</span>
                                      </div>
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Domain Name</span>
                                        <span className="font-mono text-xs text-gray-800 dark:text-gray-200">{expandedData.scanMetadata?.domain || 'N/A'}</span>
                                      </div>
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Category</span>
                                        <span className="font-semibold text-blue-600 dark:text-blue-400">{expandedData.scanMetadata?.basic?.category || 'General'}</span>
                                      </div>
                                      <div className="flex justify-between py-1">
                                        <span className="text-gray-500">Organization</span>
                                        <span className="font-medium text-gray-800 dark:text-gray-200">{expandedData.scanMetadata?.basic?.organizationName || 'Not Detectable'}</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Domain Information */}
                                  <div>
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 flex items-center">
                                      <Lock className="h-4 w-4 mr-1.5 text-blue-500" /> Domain & Registration
                                    </h5>
                                    <div className="bg-gray-50 dark:bg-[#0B1220]/40 rounded-xl p-4 space-y-2.5 text-sm border border-gray-100 dark:border-[#334155]/50">
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Domain Age</span>
                                        <span className="font-semibold text-gray-800 dark:text-gray-200">{expandedData.scanMetadata?.domainInfo?.domainAge || 'Unknown'}</span>
                                      </div>
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Registrar</span>
                                        <span className="font-medium text-gray-800 dark:text-gray-200 truncate max-w-[45%]">{expandedData.scanMetadata?.domainInfo?.registrar || 'Unknown'}</span>
                                      </div>
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">HTTPS Encryption</span>
                                        <span className={`font-bold flex items-center ${expandedData.scanMetadata?.basic?.httpsEnabled ? 'text-green-600' : 'text-red-600'}`}>
                                          {expandedData.scanMetadata?.basic?.httpsEnabled ? '✓ Enabled (HTTPS)' : '✗ Disabled (HTTP)'}
                                        </span>
                                      </div>
                                      <div className="flex justify-between py-1">
                                        <span className="text-gray-500">DNS Resolution</span>
                                        <span className="font-semibold text-gray-800 dark:text-gray-200">{expandedData.scanMetadata?.security?.dnsStatus || 'Resolved'}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Hosting Information */}
                                <div className="mt-6 border-t border-gray-100 dark:border-[#334155] pt-5">
                                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 flex items-center">
                                    <Server className="h-4 w-4 mr-1.5 text-blue-500" /> Hosting & Server Details
                                  </h5>
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 dark:bg-[#0B1220]/40 rounded-xl p-4 border border-gray-100 dark:border-[#334155]/50">
                                    <div>
                                      <span className="text-xs text-gray-400 block">IP Address</span>
                                      <span className="font-mono text-xs font-bold text-gray-800 dark:text-gray-200">{expandedData.scanMetadata?.hosting?.ipAddress || 'Unknown'}</span>
                                    </div>
                                    <div>
                                      <span className="text-xs text-gray-400 block">Hosting Provider</span>
                                      <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate block">{expandedData.scanMetadata?.hosting?.provider || 'Unknown'}</span>
                                    </div>
                                    <div>
                                      <span className="text-xs text-gray-400 block">Country</span>
                                      <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{expandedData.scanMetadata?.hosting?.country || 'Unknown'}</span>
                                    </div>
                                    <div>
                                      <span className="text-xs text-gray-400 block">City / Region</span>
                                      <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{expandedData.scanMetadata?.hosting?.city || 'Unknown'}</span>
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-2 flex items-center">
                                    <AlertTriangle className="h-3.5 w-3.5 mr-1 shrink-0" />
                                    Note: Hosting location indicates the physical data center server location, not necessarily the company's legal office address.
                                  </p>
                                </div>

                                {/* Security Analysis & AI Summary */}
                                <div className="mt-6 border-t border-gray-100 dark:border-[#334155] pt-5">
                                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2 flex items-center">
                                    <Brain className="h-4 w-4 mr-1.5 text-blue-500" /> AI Security Analysis Summary
                                  </h5>
                                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200 bg-blue-50/40 dark:bg-blue-950/20 p-3.5 rounded-xl border border-blue-100 dark:border-blue-900/30">
                                    {expandedData.aiAnalysis?.summary}
                                  </p>
                                  {expandedData.aiAnalysis?.threats?.length > 0 && (
                                    <div className="mt-4">
                                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Detected Security Issues & Warning Signs</span>
                                      <div className="flex flex-wrap gap-2">
                                        {expandedData.aiAnalysis.threats.map((issue, i) => (
                                          <span key={i} className="px-3 py-1 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 text-xs font-semibold rounded-lg border border-red-100 dark:border-red-900/30">
                                            ⚠️ {issue}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {expandedData.aiAnalysis?.recommendations?.length > 0 && (
                                    <div className="mt-4">
                                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Safety Recommendations</span>
                                      <ul className="space-y-1.5">
                                        {expandedData.aiAnalysis.recommendations.map((rec, i) => (
                                          <li key={i} className="text-sm text-gray-700 dark:text-[#94A3B8] flex items-start">
                                            <span className="text-blue-500 font-bold mr-2">•</span>
                                            <span>{rec}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                              )}

                          {/* 2. EMAIL INTELLIGENCE REPORT */}
                          {(invType === 'email' || expandedData.scanMetadata?.type === 'email') && (
                            <div className="space-y-6">
                              <div className="card p-6 border-l-4 border-l-purple-600 bg-white dark:bg-[#1E293B]">
                                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 dark:border-[#334155] pb-4 mb-5 gap-3">
                                  <div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Email Intelligence Report</span>
                                    <h4 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] mt-1 flex items-center">
                                      <Mail className="h-5 w-5 mr-2 text-purple-500" />
                                      {expandedData.scanMetadata?.email || expandedData.title}
                                    </h4>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getRiskColorClass(expandedData.aiAnalysis?.riskLevel)}`}>
                                      {expandedData.aiAnalysis?.riskLevel || 'Safe'} Risk
                                    </span>
                                    <span className="text-sm font-bold text-gray-600 dark:text-[#64748B] bg-gray-100 dark:bg-[#1E293B] px-3 py-1 rounded-full">
                                      Score: {expandedData.aiAnalysis?.score || 0}/100
                                    </span>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  {/* Email & Domain Details */}
                                  <div>
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 flex items-center">
                                      <Mail className="h-4 w-4 mr-1.5 text-purple-500" /> Email & Provider Information
                                    </h5>
                                    <div className="bg-gray-50 dark:bg-[#0B1220]/40 rounded-xl p-4 space-y-2.5 text-sm border border-gray-100 dark:border-[#334155]/50">
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Domain</span>
                                        <span className="font-mono text-xs text-gray-800 dark:text-gray-200">{expandedData.scanMetadata?.basic?.domain || 'N/A'}</span>
                                      </div>
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Email Provider</span>
                                        <span className="font-semibold text-purple-600 dark:text-purple-400">{expandedData.scanMetadata?.basic?.provider || 'Unknown'}</span>
                                      </div>
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Disposable Address</span>
                                        <span className={`font-bold ${expandedData.scanMetadata?.basic?.isDisposable ? 'text-red-600' : 'text-green-600'}`}>
                                          {expandedData.scanMetadata?.basic?.isDisposable ? '⚠️ Yes (Temporary)' : '✓ No (Permanent)'}
                                        </span>
                                      </div>
                                      <div className="flex justify-between py-1">
                                        <span className="text-gray-500">Provider Type</span>
                                        <span className="font-medium text-gray-800 dark:text-gray-200">
                                          {expandedData.scanMetadata?.basic?.isFreeProvider ? 'Free Public Provider' : 'Custom Corporate Domain'}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Mail Server (MX) & Domain Age */}
                                  <div>
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 flex items-center">
                                      <Server className="h-4 w-4 mr-1.5 text-purple-500" /> Mail Server & Reputation
                                    </h5>
                                    <div className="bg-gray-50 dark:bg-[#0B1220]/40 rounded-xl p-4 space-y-2.5 text-sm border border-gray-100 dark:border-[#334155]/50">
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">MX Server Configured</span>
                                        <span className={`font-bold ${expandedData.scanMetadata?.domainInfo?.smtpConfigured ? 'text-green-600' : 'text-red-600'}`}>
                                          {expandedData.scanMetadata?.domainInfo?.smtpConfigured ? '✓ Configured' : '✗ No MX Records'}
                                        </span>
                                      </div>
                                      <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Domain Age</span>
                                        <span className="font-semibold text-gray-800 dark:text-gray-200">{expandedData.scanMetadata?.domainInfo?.domainAge || 'Unknown'}</span>
                                      </div>
                                      <div className="flex justify-between py-1">
                                        <span className="text-gray-500">Registrar</span>
                                        <span className="font-medium text-gray-800 dark:text-gray-200 truncate max-w-[45%]">{expandedData.scanMetadata?.domainInfo?.registrar || 'Unknown'}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* AI Analysis & Recommendations */}
                                <div className="mt-6 border-t border-gray-100 dark:border-[#334155] pt-5">
                                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2 flex items-center">
                                    <Brain className="h-4 w-4 mr-1.5 text-purple-500" /> AI Email Trustworthiness Analysis
                                  </h5>
                                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200 bg-purple-50/40 dark:bg-purple-950/20 p-3.5 rounded-xl border border-purple-100 dark:border-purple-900/30">
                                    {expandedData.aiAnalysis?.summary}
                                  </p>
                                  {expandedData.aiAnalysis?.threats?.length > 0 && (
                                    <div className="mt-4">
                                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Warning Signs & Spoofing Indicators</span>
                                      <div className="flex flex-wrap gap-2">
                                        {expandedData.aiAnalysis.threats.map((w, i) => (
                                          <span key={i} className="px-3 py-1 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 text-xs font-semibold rounded-lg border border-amber-100 dark:border-amber-900/30">
                                            ⚠️ {w}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {expandedData.aiAnalysis?.recommendations?.length > 0 && (
                                    <div className="mt-4">
                                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Safety Recommendations</span>
                                      <ul className="space-y-1.5">
                                        {expandedData.aiAnalysis.recommendations.map((rec, i) => (
                                          <li key={i} className="text-sm text-gray-700 dark:text-[#94A3B8] flex items-start">
                                            <span className="text-purple-500 font-bold mr-2">•</span>
                                            <span>{rec}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* 3. PHONE INVESTIGATION REPORT */}
                          {(invType === 'phone' || expandedData.scanMetadata?.type === 'phone' || (expandedData.evidence?.some(e => e.type === 'phone') && expandedData.veriphoneResponse)) && (
                            <div className="space-y-6">
                              <div className="card p-6 border-l-4 border-l-primary-500 bg-white dark:bg-[#1E293B]">
                                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-150 dark:border-[#334155] pb-4 mb-4 gap-4">
                                  <div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">Phone Intelligence Report</span>
                                    <h4 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] mt-1 flex items-center">
                                      <Phone className="h-5 w-5 mr-2 text-primary-500" />
                                      {expandedData.veriphoneResponse?.international_number || expandedData.evidence?.[0]?.value || expandedData.title}
                                    </h4>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getRiskColorClass(expandedData.aiAnalysis?.riskLevel)}`}>
                                      {expandedData.aiAnalysis?.riskLevel || 'low'} Risk
                                    </span>
                                    <span className="text-sm font-semibold text-gray-500 dark:text-[#64748B] bg-gray-100 dark:bg-[#1E293B] px-3 py-1 rounded-full">
                                      Score: {expandedData.aiAnalysis?.score || 0}/100
                                    </span>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  {/* Validation Details */}
                                  <div>
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 flex items-center">
                                      <Shield className="h-4 w-4 mr-1 text-primary-500" />
                                      Carrier & Validation
                                    </h5>
                                    <div className="bg-gray-50 dark:bg-[#0B1220]/40 rounded-xl p-4 space-y-2 text-sm border border-gray-100 dark:border-[#334155]/50">
                                      <div className="flex justify-between items-center py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Status</span>
                                        <span className={`font-semibold ${expandedData.veriphoneResponse?.phone_valid ? 'text-green-600' : 'text-red-600'}`}>
                                          {expandedData.veriphoneResponse?.phone_valid ? '✓ Valid Number' : '✗ Invalid Number'}
                                        </span>
                                      </div>
                                      <div className="flex justify-between items-center py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Carrier</span>
                                        <span className="font-medium text-gray-800 dark:text-gray-200">{expandedData.veriphoneResponse?.carrier || 'Unknown'}</span>
                                      </div>
                                      <div className="flex justify-between items-center py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Country</span>
                                        <span className="font-medium text-gray-800 dark:text-gray-200">{expandedData.veriphoneResponse?.country || 'Unknown'}</span>
                                      </div>
                                      <div className="flex justify-between items-center py-1 border-b border-gray-100 dark:border-gray-800">
                                        <span className="text-gray-500">Type</span>
                                        <span className="font-medium text-gray-800 dark:text-gray-200 uppercase text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-[#1E293B]">{expandedData.veriphoneResponse?.phone_type || 'Unknown'}</span>
                                      </div>
                                      <div className="flex justify-between items-center py-1">
                                        <span className="text-gray-500">Region</span>
                                        <span className="font-medium text-gray-800 dark:text-gray-200">{expandedData.veriphoneResponse?.phone_region || 'Not Available'}</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Community Reputation */}
                                  <div>
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 flex items-center">
                                      <Users className="h-4 w-4 mr-1 text-primary-500" />
                                      Community Reputation
                                    </h5>
                                    {expandedData.aiAnalysis?.score >= 45 || expandedData.aiAnalysis?.indicators?.length > 0 ? (
                                      <div className="bg-gray-50 dark:bg-[#0B1220]/40 rounded-xl p-4 space-y-2 text-sm border border-gray-100 dark:border-[#334155]/50">
                                        <div className="flex justify-between items-center py-1 border-b border-gray-100 dark:border-gray-800">
                                          <span className="text-gray-500">Database Reports</span>
                                          <span className="font-bold text-red-600">{expandedData.aiAnalysis?.score >= 70 ? '10+' : 'Multiple'} matches</span>
                                        </div>
                                        <div className="flex justify-between items-center py-1 border-b border-gray-100 dark:border-gray-800">
                                          <span className="text-gray-500">Risk Assessment</span>
                                          <span className="font-bold capitalize text-red-600">{expandedData.aiAnalysis?.riskLevel || 'medium'}</span>
                                        </div>
                                        <div className="py-1">
                                          <span className="text-gray-500 block mb-1">Common Scam Categories</span>
                                          <div className="flex flex-wrap gap-1.5 mt-1">
                                            {expandedData.aiAnalysis?.indicators?.map((c, i) => (
                                              <span key={i} className="px-2 py-0.5 rounded text-xs bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/30 font-medium">
                                                {c}
                                              </span>
                                            )) || <span className="text-gray-400 text-xs">None listed</span>}
                                          </div>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="bg-gray-50 dark:bg-[#0B1220]/40 rounded-xl p-4 flex flex-col items-center justify-center text-center border border-gray-100 dark:border-[#334155]/50">
                                        <Shield className="h-8 w-8 text-green-500 mb-2" />
                                        <p className="font-semibold text-gray-800 dark:text-gray-200 text-sm">No community reports found</p>
                                        <p className="text-xs text-gray-500 dark:text-[#64748B] mt-1.5 max-w-full">No community reports currently exist for this phone number. Continue to exercise caution.</p>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* AI Risk Assessment & Scam Explanation */}
                                <div className="mt-6 border-t border-gray-100 dark:border-[#334155] pt-5">
                                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2 flex items-center">
                                    <Brain className="h-4 w-4 mr-1 text-primary-500" />
                                    AI Risk Assessment & Scam Explanation
                                  </h5>
                                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200 bg-primary-50/30 dark:bg-primary-950/10 p-3.5 rounded-xl border border-primary-100 dark:border-primary-900/20">
                                    {expandedData.aiAnalysis?.summary}
                                  </p>
                                  {expandedData.aiAnalysis?.threats?.length > 0 && (
                                    <div className="mt-3">
                                      <span className="text-xs font-semibold text-gray-500 block mb-1.5">Warning Signs</span>
                                      <div className="flex flex-wrap gap-1.5">
                                        {expandedData.aiAnalysis.threats.map((w, i) => (
                                          <span key={i} className="px-2.5 py-1 text-xs bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 rounded-lg border border-amber-100 font-medium">
                                            ⚠️ {w}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {expandedData.aiAnalysis?.recommendations?.length > 0 && (
                                    <div className="mt-4">
                                      <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block mb-2">Safety Recommendations</span>
                                      <ul className="space-y-1.5">
                                        {expandedData.aiAnalysis.recommendations.map((rec, i) => (
                                          <li key={i} className="text-sm text-gray-700 dark:text-[#94A3B8] flex items-start">
                                            <span className="text-primary-500 font-bold mr-2">•</span>
                                            <span>{rec}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* 4. TEXT MESSAGE INVESTIGATION REPORT */}
                          {(invType === 'text' || expandedData.scanMetadata?.type === 'text') && (
                            <div className="space-y-6">
                              <div className="card p-6 border-l-4 border-l-amber-500 bg-white dark:bg-[#1E293B]">
                                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 dark:border-[#334155] pb-4 mb-5 gap-3">
                                  <div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Text Message Intelligence Report</span>
                                    <h4 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] mt-1 flex items-center">
                                      <FileText className="h-5 w-5 mr-2 text-amber-500" />
                                      {expandedData.scanMetadata?.patterns?.detectedScamType || 'Text Message Analysis'}
                                    </h4>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getRiskColorClass(expandedData.aiAnalysis?.riskLevel)}`}>
                                      {expandedData.aiAnalysis?.riskLevel || 'Safe'} Risk
                                    </span>
                                    <span className="text-sm font-bold text-gray-600 dark:text-[#64748B] bg-gray-100 dark:bg-[#1E293B] px-3 py-1 rounded-full">
                                      Confidence: {expandedData.scanMetadata?.aiAnalysis?.confidence || 85}%
                                    </span>
                                  </div>
                                </div>

                                {/* Detected Scam Pattern Flags */}
                                <div className="mb-5">
                                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2 flex items-center">
                                    <AlertTriangle className="h-4 w-4 mr-1.5 text-amber-500" /> Detected Scam Indicators
                                  </h5>
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {[
                                      ['Urgency Language', expandedData.scanMetadata?.patterns?.hasUrgency],
                                      ['Threats / Coercion', expandedData.scanMetadata?.patterns?.hasThreats],
                                      ['Fake Payment Claim', expandedData.scanMetadata?.patterns?.hasFakePayment],
                                      ['Fake Banking Alert', expandedData.scanMetadata?.patterns?.hasFakeBanking],
                                      ['Investment Scam Language', expandedData.scanMetadata?.patterns?.hasInvestmentScam],
                                      ['Crypto Scam Language', expandedData.scanMetadata?.patterns?.hasCryptoScam],
                                      ['Romance Scam Language', expandedData.scanMetadata?.patterns?.hasRomanceScam],
                                      ['OTP / PIN Request', expandedData.scanMetadata?.patterns?.hasOtpRequest],
                                      ['Password / Credentials Request', expandedData.scanMetadata?.patterns?.hasPasswordRequest],
                                    ].map(([label, triggered], idx) => (
                                      <div
                                        key={idx}
                                        className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                                          triggered
                                            ? 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/40'
                                            : 'bg-gray-50 dark:bg-[#0B1220]/20 text-gray-400 border-gray-100 dark:border-gray-800 opacity-60'
                                        }`}
                                      >
                                        <span>{label}</span>
                                        {triggered ? <XCircle className="h-4 w-4 shrink-0 text-red-500" /> : <CheckCircle2 className="h-4 w-4 shrink-0 text-gray-300" />}
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Original Message Preview */}
                                <div className="mb-5">
                                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-1.5">Original Message Text</h5>
                                  <div className="p-3.5 bg-gray-50 dark:bg-[#0B1220]/60 rounded-xl text-sm font-mono text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-[#334155]">
                                    "{expandedData.scanMetadata?.text || expandedData.evidence?.[0]?.value || 'N/A'}"
                                  </div>
                                </div>

                                {/* AI Explanation & Safety Recommendations */}
                                <div className="border-t border-gray-100 dark:border-[#334155] pt-5">
                                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2 flex items-center">
                                    <Brain className="h-4 w-4 mr-1.5 text-amber-500" /> AI Scam Assessment & Explanation
                                  </h5>
                                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200 bg-amber-50/40 dark:bg-amber-950/20 p-3.5 rounded-xl border border-amber-100 dark:border-amber-900/30">
                                    {expandedData.aiAnalysis?.summary}
                                  </p>
                                  {expandedData.aiAnalysis?.recommendations?.length > 0 && (
                                    <div className="mt-4">
                                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-2">Safety Recommendations</span>
                                      <ul className="space-y-1.5">
                                        {expandedData.aiAnalysis.recommendations.map((rec, i) => (
                                          <li key={i} className="text-sm text-gray-700 dark:text-[#94A3B8] flex items-start">
                                            <span className="text-amber-500 font-bold mr-2">•</span>
                                            <span>{rec}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* 5. IMAGE / SCREENSHOT / GENERAL INTELLIGENCE REPORT */}
                          {(!['url', 'email', 'phone', 'text'].includes(invType) && expandedData.aiAnalysis?.summary) && (
                            <div className="space-y-6">
                              <div className="card p-6 border-l-4 border-l-emerald-500 bg-white dark:bg-[#1E293B]">
                                <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 dark:border-[#334155] pb-4 mb-5 gap-3">
                                  <div>
                                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Media / Image Intelligence Report</span>
                                    <h4 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] mt-1 flex items-center">
                                      <ImageIcon className="h-5 w-5 mr-2 text-emerald-500" />
                                      {expandedData.title}
                                    </h4>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getRiskColorClass(expandedData.aiAnalysis?.riskLevel)}`}>
                                      {expandedData.aiAnalysis?.riskLevel || 'Safe'} Risk
                                    </span>
                                    <span className="text-sm font-bold text-gray-600 dark:text-[#64748B] bg-gray-100 dark:bg-[#1E293B] px-3 py-1 rounded-full">
                                      Score: {expandedData.aiAnalysis?.score || 0}/100
                                    </span>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                                  {expandedData.aiAnalysis.threats?.length > 0 && (
                                    <div>
                                      <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center">
                                        <AlertTriangle className="h-3.5 w-3.5 mr-1 text-red-500" /> Threats & Fake Media Indicators
                                      </h5>
                                      <div className="flex flex-wrap gap-1.5">
                                        {expandedData.aiAnalysis.threats.map((t, i) => (
                                          <span key={i} className="px-2.5 py-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-semibold border border-red-100">
                                            {t}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  {expandedData.aiAnalysis.indicators?.length > 0 && (
                                    <div>
                                      <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center">
                                        <LinkIcon className="h-3.5 w-3.5 mr-1 text-orange-500" /> Detected Categories
                                      </h5>
                                      <div className="flex flex-wrap gap-1.5">
                                        {expandedData.aiAnalysis.indicators.map((ind, i) => (
                                          <span key={i} className="px-2.5 py-1 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-lg text-xs font-semibold border border-orange-100">
                                            {ind}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="border-t border-gray-100 dark:border-[#334155] pt-5">
                                  <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2 flex items-center">
                                    <Brain className="h-4 w-4 mr-1.5 text-emerald-500" /> AI OCR & Visual Assessment
                                  </h5>
                                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                                    {expandedData.aiAnalysis.summary}
                                  </p>
                                  {expandedData.aiAnalysis.recommendations?.length > 0 && (
                                    <div className="mt-4">
                                      <h5 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Safety Recommendations</h5>
                                      <ul className="space-y-1.5">
                                        {expandedData.aiAnalysis.recommendations.map((r, i) => (
                                          <li key={i} className="text-sm text-gray-700 dark:text-[#94A3B8] flex items-start">
                                            <span className="text-emerald-500 font-bold mr-2">•</span>
                                            <span>{r}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                        </div>
                      )}

                      {/* ── EVIDENCE TAB ── */}
                      {activeTab === 'evidence' && (
                        <div className="space-y-4">
                          <div className="card p-4 bg-gray-50 dark:bg-[#1E293B]/80">
                            <h4 className="font-semibold text-gray-900 dark:text-[#F1F5F9] mb-3 text-sm">Add New Evidence</h4>
                            <form onSubmit={handleAddEvidence} className="flex flex-col sm:flex-row gap-2">
                              <select value={newEvidenceType} onChange={(e) => setNewEvidenceType(e.target.value)} className="input-field sm:w-36 text-sm">
                                {EVIDENCE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                              </select>
                              <input type="text" value={newEvidenceValue} onChange={(e) => setNewEvidenceValue(e.target.value)} placeholder="Enter value (URL, email, phone, etc.)" className="input-field flex-1 text-sm" required />
                              <input type="text" value={newEvidenceLabel} onChange={(e) => setNewEvidenceLabel(e.target.value)} placeholder="Label" className="input-field sm:w-36 text-sm" />
                              <button type="submit" disabled={addingEvidence || !newEvidenceValue.trim()} className="btn-primary flex items-center space-x-1 text-sm">
                                <Plus className="h-3.5 w-3.5" /><span>Add</span>
                              </button>
                            </form>
                          </div>

                          {expandedData.evidence?.length > 0 ? (
                            <div className="space-y-2">
                              {expandedData.evidence.map((ev, idx) => {
                                const typeInfo = EVIDENCE_TYPES.find((t) => t.value === ev.type);
                                const Icon = typeInfo?.icon || FileText;
                                return (
                                  <div key={ev._id || idx} className="flex items-start justify-between group p-3 bg-white dark:bg-[#1E293B] rounded-xl border border-gray-100 dark:border-[#334155]">
                                    <div className="flex items-start space-x-3 flex-1 min-w-0">
                                      <Icon className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                                      <div className="min-w-0">
                                        <div className="flex items-center space-x-2">
                                          <span className="text-xs font-semibold text-gray-500 uppercase">{ev.type}</span>
                                          {ev.label && <span className="text-sm font-semibold text-gray-900 dark:text-[#F1F5F9]">{ev.label}</span>}
                                        </div>
                                        {isBase64Image(ev.value) ? (
                                          <img src={ev.value} alt={ev.label || 'Evidence'} className="mt-1 max-h-40 rounded border border-gray-200 dark:border-[#475569] object-contain" />
                                        ) : (
                                          <p className="text-sm text-gray-700 dark:text-[#94A3B8] break-all mt-0.5">{ev.value}</p>
                                        )}
                                        {ev.aiAnalysis?.summary && <p className="text-xs text-gray-500 mt-1">{ev.aiAnalysis.summary}</p>}
                                      </div>
                                    </div>
                                    <button onClick={() => handleRemoveEvidence(ev._id)} className="p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="h-3.5 w-3.5" /></button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500 text-center py-4">No evidence yet. Add URLs, emails, or other evidence above.</p>
                          )}

                          {expandedData.evidence?.length > 0 && (
                            <button onClick={() => handleAnalyze(expandedData._id)} disabled={analyzing} className="btn-primary flex items-center space-x-2 text-sm">
                              {analyzing ? <Loader className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
                              <span>{analyzing ? 'Analyzing Evidence...' : 'Run Comprehensive AI Analysis'}</span>
                            </button>
                          )}
                        </div>
                      )}

                      {/* ── NETWORK GRAPH TAB ── */}
                      {activeTab === 'graph' && (
                        <div>
                          {!graphData && (
                            <div className="flex items-center gap-2 mb-3">
                              <PremiumComingSoon />
                              <button onClick={() => fetchGraph(expandedData._id)} className="btn-secondary text-sm">Load Network Graph</button>
                            </div>
                          )}
                          {graphData && <NetworkGraph data={graphData} title="Evidence Network Graph" />}
                        </div>
                      )}

                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pagination && pagination.pages > 1 && (
        <div className="flex justify-center space-x-2">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-secondary px-3 py-1 text-sm disabled:opacity-50">Previous</button>
          <span className="px-3 py-1 text-sm text-gray-600 dark:text-[#64748B]">Page {pagination.page} of {pagination.pages}</span>
          <button disabled={page >= pagination.pages} onClick={() => setPage(page + 1)} className="btn-secondary px-3 py-1 text-sm disabled:opacity-50">Next</button>
        </div>
      )}
    </div>
  );
}
