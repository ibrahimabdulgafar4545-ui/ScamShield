import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { generalAPI } from '../../utils/api';
import { Phone, Send, CheckCircle, MapPin, Shield, Loader, AlertTriangle } from 'lucide-react';

const ReportPhone = () => {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [lookupData, setLookupData] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submittedReport, setSubmittedReport] = useState(null);
  const [error, setError] = useState('');
  const [lookupError, setLookupError] = useState('');
  const debounceTimeout = useRef(null);

  useEffect(() => {
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    const cleaned=phone.replace(/\D/g,'');
    if (cleaned.length>=7) {
      setLookupLoading(true);
      setLookupError('');
      debounceTimeout.current = setTimeout(async()=>{
        try {
          const res=await generalAPI.phoneLocationLookup({ phone: phone });
          setLookupData(res.data.data);
        } catch (e) {
          setLookupError(e.response?.data?.message || 'Could not fetch details.');
          setLookupData(null);
        } finally {
          setLookupLoading(false);
        }
      }, 800);
    } else {
      setLookupData(null);
      setLookupError('');
    }
    return () => clearTimeout(debounceTimeout.current);
  }, [phone]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!phone.trim()) return setError('Enter a phone number.');
    if (!description.trim()) return setError('Add scam details.');
    setSubmitLoading(true);
    try {
      const res = await generalAPI.submitPhoneReport({ phone: phone.trim(), description: description.trim(), isAnonymous: isAnonymous });
      setSubmittedReport(res.data.data);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed. Try again later.');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (success) {
    const r = submittedReport?.report || {};
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0B1220] flex items-center justify-center p-4">
        <div className="bg-white dark:bg-[#1E293B] p-8 max-w-lg w-full text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 dark:text-[#F1F5F9] mb-2">Report Submitted!</h2>
          <p className="text-gray-600 dark:text-[#64748B] mb-6">Your report helps keep others safe. We will review it.</p>

          <div className="bg-gray-50 dark:bg-[#1E293B]/50 rounded-lg p-4 text-left mb-6 space-y-2 text-sm">
            <div><span className="font-semibold text-gray-700 dark:text-[#94A3B8]">Phone:</span> <span className="text-gray-600 dark:text-[#64748B]">{r.evidence?.[0]?.content?.replace('Phone: ', '') || '—'}</span></div>
            <div><span className="font-semibold text-gray-700 dark:text-[#94A3B8]">Status:</span> <span className="capitalize text-gray-600 dark:text-[#64748B]">{r.status?.replace(/_/g, ' ') || 'pending'}</span></div>
            {submittedReport?.location?.address && <div><span className="font-semibold text-gray-700 dark:text-[#94A3B8]">Location:</span> <span className="text-gray-600 dark:text-[#64748B]">{submittedReport.location.address}</span></div>}
            {submittedReport?.location?.city && <div><span className="font-semibold text-gray-700 dark:text-[#94A3B8]">Region:</span> <span className="text-gray-600 dark:text-[#64748B]">{submittedReport.location.city}{submittedReport.location.country ? `, ${submittedReport.location.country}` : ''}</span></div>}
            {submittedReport?.veriphoneData?.carrier && <div><span className="font-semibold text-gray-700 dark:text-[#94A3B8]">Carrier:</span> <span className="text-gray-600 dark:text-[#64748B]">{submittedReport.veriphoneData.carrier}</span></div>}
            {r.aiAnalysis && (
              <div className="border-t pt-2 mt-2">
                <span className="font-semibold text-gray-700 dark:text-[#94A3B8]">AI Review:</span>
                <span className={`ml-1 inline-block px-2 py-0.5 rounded text-xs font-medium ${r.aiAnalysis.isLikelyScam ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}>
                  {r.aiAnalysis.isLikelyScam ? 'Likely Scam' : 'Looks Legitimate'}
                </span>
                {r.aiAnalysis.confidence && <span className="ml-1 text-gray-500">({(r.aiAnalysis.confidence * 100).toFixed(0)}% confidence)</span>}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={() => { setSuccess(false); setPhone(''); setDescription(''); setIsAnonymous(false); setLookupData(null); setSubmittedReport(null); }} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Submit Another Report</button>
            <button onClick={() => navigate('/dashboard/community-map')} className="px-6 py-2 border border-gray-300 dark:border-[#475569] text-gray-700 dark:text-[#94A3B8] rounded-lg hover:bg-gray-50 dark:hover:bg-[#273449]">View Community Map</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0B1220] py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center mb-6">
          <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-[#F1F5F9]">Report Phone Number</h1>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg flex items-center text-red-700 dark:text-red-400">
            <AlertTriangle className="w-5 h-5 mr-2" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white dark:bg-[#1E293B] p-6 mb-8">
          <div className="mb-6">
            <label htmlFor="phone" className="block text-gray-700 dark:text-[#94A3B8] mb-2">Number</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Phone className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="tel"
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 801 234 5678"
                className="pl-10 block w-full rounded-lg border border-gray-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] text-gray-900 dark:text-[#F1F5F9] py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {lookupLoading && (
              <div className="mt-3 flex items-center text-blue-600">
                <Loader className="w-4 h-4 mr-2" />
                <span>Loading...</span>
              </div>
            )}
            {lookupData && !lookupLoading && (
              <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg space-y-1.5">
                {lookupData.carrier && <div className="flex items-center text-gray-600 dark:text-[#94A3B8]"><Shield className="w-4 h-4 mr-2 text-blue-500" /><span>Carrier: {lookupData.carrier}</span></div>}
                {lookupData.location && (
                  <div className="flex items-center text-gray-600 dark:text-[#94A3B8]">
                    <MapPin className="w-4 h-4 mr-2 text-blue-500 flex-shrink-0" />
                    <span>
                      {lookupData.location.city || lookupData.location.country || 'Location detected'}
                    </span>
                  </div>
                )}
                {lookupData.phone_type && <div className="flex items-center text-gray-600 dark:text-[#94A3B8]"><Phone className="w-4 h-4 mr-2 text-blue-500" /><span>Type: {lookupData.phone_type}</span></div>}
              </div>
            )}
            {lookupError && !lookupLoading && (
              <div className="mt-3 flex items-center text-red-600">
                <AlertTriangle className="w-4 h-4 mr-2" />
                <span>{lookupError}</span>
              </div>
            )}
          </div>
          {/* Description Input */}
          <div className="mb-6">
            <label htmlFor="description" className="block text-gray-700 dark:text-[#94A3B8] mb-2">Scam Description</label>
            <textarea
              id="description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the scam incident..."
              className="block w-full rounded-lg border border-gray-300 dark:border-[#475569] bg-white dark:bg-[#1E293B] text-gray-900 dark:text-[#F1F5F9] py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* Anonymous Toggle */}
          <div className="mb-8 flex items-center">
            <input
              id="anonymous"
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="anonymous" className="ml-2 text-gray-700 dark:text-[#94A3B8]">
              Submit anonymously
            </label>
            <Shield className="w-4 h-4 ml-2 text-gray-400" title="Your identity will be protected" />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitLoading}
            className="w-full flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitLoading ? (
              <>
                <Loader className="w-5 h-5 mr-2" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-5 h-5 mr-2" />
                Submit Report
              </>
            )}
          </button>
        </form>

        {/* Info Panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* How It Works */}
          <div className="bg-white dark:bg-[#1E293B] p-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">How It Works</h3>
            <ul className="space-y-3">
              <li className="flex items-start">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-medium mr-3">1</span>
                <p className="text-gray-600 dark:text-[#64748B]">Enter the suspicious phone number you received a call or message from.</p>
              </li>
              <li className="flex items-start">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-medium mr-3">2</span>
                <p className="text-gray-600 dark:text-[#64748B]">Provide details about the scam attempt, including what was said or requested.</p>
              </li>
              <li className="flex items-start">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-medium mr-3">3</span>
                <p className="text-gray-600 dark:text-[#64748B]">Our team will review your report and add the number to our scam database if verified.</p>
              </li>
            </ul>
          </div>

          {/* Safety Tips */}
          <div className="bg-white dark:bg-[#1E293B] p-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">Safety Tips</h3>
            <ul className="space-y-3">
              <li className="flex items-start">
                <AlertTriangle className="w-5 h-5 text-amber-500 mr-3 flex-shrink-0 mt-0.5" />
                <p className="text-gray-600 dark:text-[#64748B]">Never share personal information (bank details, OTPs, passwords) with unknown callers.</p>
              </li>
              <li className="flex items-start">
                <AlertTriangle className="w-5 h-5 text-amber-500 mr-3 flex-shrink-0 mt-0.5" />
                <p className="text-gray-600 dark:text-[#64748B]">Verify the identity of callers claiming to be from banks, government agencies, or companies.</p>
              </li>
              <li className="flex items-start">
                <AlertTriangle className="w-5 h-5 text-amber-500 mr-3 flex-shrink-0 mt-0.5" />
                <p className="text-gray-600 dark:text-[#64748B]">Report suspicious activity immediately to help protect others in your community.</p>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportPhone;