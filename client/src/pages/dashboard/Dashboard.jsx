import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield, Plus, AlertTriangle, Globe, Calendar,
  Search, Loader, ArrowRight, FileText,
  Mail, Phone, Wallet,
} from 'lucide-react';
import { generalAPI } from '../../utils/api';

const TYPE_ICONS = {
  url: Globe,
  email: Mail,
  phone: Phone,
  wallet: Wallet,
  qr_code: Shield,
  image: FileText,
  text: FileText,
};

const CATEGORY_COLORS = {
  phishing: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  scam: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  fraud: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  malware: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  other: 'bg-gray-100 text-gray-700 dark:bg-[#1E293B] dark:text-[#94A3B8]',
};

const riskBadge = (score) => {
  if (score == null) return 'bg-gray-100 text-gray-500 dark:bg-[#1E293B] dark:text-[#64748B]';
  if (score >= 70) return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  if (score >= 40) return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
  return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
};

const riskLabel = (score) => {
  if (score == null) return 'Unknown';
  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
};

const formatDate = (d) => {
  if (!d) return '—';
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="card p-5 flex items-center space-x-4">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9]">{value}</p>
        <p className="text-sm text-gray-500 dark:text-[#64748B]">{label}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await generalAPI.getDashboardStats();
        setData(res.data.data);
      } catch { /* ignore */ }
      setLoading(false);
    };
    fetch();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  const { recentInvestigations = [], recentAlerts = [], stats = {} } = data || {};

  return (
    <div className="space-y-8 max-w-5xl">

      {/* Section 1: Welcome + Start Investigation */}
      <div className="card p-4 sm:p-8 bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <h1 className="text-xl sm:text-3xl font-bold">Welcome to ScamShield AI</h1>
        <p className="mt-2 text-primary-100 max-w-2xl text-sm sm:text-base">
          Your intelligent cybersecurity companion. Investigate suspicious links, emails, messages,
          and more using AI-powered analysis and community threat intelligence.
        </p>
        <button
          onClick={() => navigate('/dashboard/investigations')}
          className="mt-4 sm:mt-6 w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 bg-white text-primary-700 font-semibold rounded-lg hover:bg-primary-50 dark:hover:bg-[#273449] transition-colors shadow-lg text-sm sm:text-base"
        >
          <Plus className="h-5 w-5 mr-2" />
          Start New Investigation
        </button>
      </div>

      {/* Section 2: Recent Investigations */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] flex items-center">
            <Shield className="h-5 w-5 text-primary-600 mr-2" />
            Recent Investigations
          </h2>
          <button
            onClick={() => navigate('/dashboard/investigations')}
            className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-sm font-medium flex items-center"
          >
            View all <ArrowRight className="h-4 w-4 ml-1" />
          </button>
        </div>
        <div className="card divide-y divide-gray-100 dark:divide-[#334155]">
          {recentInvestigations.length === 0 ? (
            <div className="p-8 text-center">
              <Search className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-[#64748B] mb-3">No investigations yet.</p>
              <button onClick={() => navigate('/dashboard/investigations')} className="btn-primary text-sm inline-flex items-center">
                <Plus className="h-4 w-4 mr-1.5" /> Start an Investigation
              </button>
            </div>
          ) : (
            recentInvestigations.map((inv) => {
              const firstEvidence = inv.evidence?.[0];
              const Icon = TYPE_ICONS[firstEvidence?.type] || Shield;
              return (
                <div key={inv._id} className="flex items-center justify-between p-3 sm:p-4 hover:bg-gray-50 dark:hover:bg-[#273449] transition-colors gap-2">
                  <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                    <Icon className="h-5 w-5 text-primary-500 flex-shrink-0 hidden sm:block" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-[#F1F5F9] truncate">{inv.title}</p>
                      <div className="flex items-center space-x-2 sm:space-x-3 mt-0.5">
                        <span className="text-xs text-gray-500 flex items-center">
                          <Calendar className="h-3 w-3 mr-1 inline" />
                          {formatDate(inv.createdAt)}
                        </span>
                        <span className="text-xs text-gray-500 capitalize">{inv.status?.replace(/_/g, ' ')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    {inv.aiAnalysis?.score != null && (
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${riskBadge(inv.aiAnalysis.score)}`}>
                        {riskLabel(inv.aiAnalysis.score)}
                      </span>
                    )}
                    <button
                      onClick={() => navigate('/dashboard/investigations')}
                      className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-xs font-medium flex-shrink-0"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Section 3: Recent Community Alerts */}
      <div>
        <div className="flex items-center mb-4">
          <AlertTriangle className="h-5 w-5 text-orange-500 mr-2" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9]">Recent Community Alerts</h2>
        </div>
        <div className="card divide-y divide-gray-100 dark:divide-[#334155]">
          {recentAlerts.length === 0 ? (
            <div className="p-8 text-center">
              <Shield className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-[#64748B]">No community alerts yet.</p>
            </div>
          ) : (
            recentAlerts.map((alert) => {
              const isLikelyScam = alert.aiAnalysis?.isLikelyScam;
              return (
                <div key={alert._id} className="flex items-center justify-between p-3 sm:p-4 gap-2">
                  <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                    <span className={`px-1.5 sm:px-2 py-0.5 rounded text-xs font-medium uppercase ${CATEGORY_COLORS[alert.category] || CATEGORY_COLORS.other}`}>
                      {alert.category}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-[#F1F5F9] truncate">{alert.title}</p>
                      <div className="flex items-center space-x-2 sm:space-x-3 mt-0.5">
                        {alert.location?.country && (
                          <span className="text-xs text-gray-500 flex items-center">
                            <Globe className="h-3 w-3 mr-1 inline" />
                            {alert.location.country}
                          </span>
                        )}
                        <span className="text-xs text-gray-500 flex items-center">
                          <Calendar className="h-3 w-3 mr-1 inline" />
                          {formatDate(alert.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ${isLikelyScam === true ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : isLikelyScam === false ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : riskBadge(alert.aiAnalysis?.score)}`}>
                    {isLikelyScam === true ? 'Scam' : isLikelyScam === false ? 'Not a Scam' : riskLabel(alert.aiAnalysis?.score)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Section 4: Summary */}
      <div>
        <div className="flex items-center mb-4">
          <Shield className="h-5 w-5 text-primary-600 mr-2" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9]">Summary</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard icon={Shield} label="Total Investigations" value={stats.totalInvestigations ?? 0} color="bg-primary-600" />
          <StatCard icon={AlertTriangle} label="High Risk Findings" value={stats.highRiskDetections ?? 0} color="bg-red-600" />
        </div>
      </div>
    </div>
  );
}
