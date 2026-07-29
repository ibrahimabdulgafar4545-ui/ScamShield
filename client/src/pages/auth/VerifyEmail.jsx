import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Mail, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { authAPI } from '../../utils/api';

export default function VerifyEmail() {
  const [email, setEmail] = useState(() => localStorage.getItem('verificationEmail') || '');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('idle'); // idle, loading, success, error
  const [message, setMessage] = useState('');
  const [resendStatus, setResendStatus] = useState('idle'); // idle, loading, success, error
  const [resendMessage, setResendMessage] = useState('');

  const navigate = useNavigate();
  const { verifySuccess } = useAuth();

  const handleVerify = async (e) => {
    e.preventDefault();
    if (code.length !== 6 || isNaN(code)) {
      setStatus('error');
      setMessage('Please enter a valid 6-digit verification code.');
      return;
    }

    setStatus('loading');
    setMessage('');

    try {
      const response = await authAPI.verifyEmail({ email, code });
      const { user, token } = response.data.data;

      setStatus('success');
      setMessage('Your email has been verified successfully!');

      // Automatically log the user in
      verifySuccess(user, token);

      // Clean up verification email
      localStorage.removeItem('verificationEmail');

      // Redirect to dashboard after short delay
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.message || 'Verification failed. Please check the code and try again.');
    }
  };

  const handleResend = async () => {
    if (!email) {
      setResendStatus('error');
      setResendMessage('Please enter your email address to resend the code.');
      return;
    }

    setResendStatus('loading');
    setResendMessage('');

    try {
      const response = await authAPI.resendVerification({ email });
      setResendStatus('success');
      setResendMessage(response.data.message || 'Verification code resent successfully!');
      // Auto-clear success message after 5 seconds
      setTimeout(() => setResendMessage(''), 5000);
    } catch (err) {
      setResendStatus('error');
      setResendMessage(err.response?.data?.message || 'Failed to resend code. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#0B1220] py-12 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full"
      >
        <div className="card">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center space-x-2 mb-4">
              <img src="/scamlogo.png" alt="ScamShield" className="h-10 w-10" />
            </Link>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-[#F1F5F9]">
              Verify Your Email
            </h2>
            <p className="text-gray-600 dark:text-[#64748B] mt-2">
              Enter the 6-digit code sent to your email address
            </p>
          </div>

          {status === 'success' ? (
            <div className="text-center py-6">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-[#F1F5F9] mb-2">
                Verification Successful!
              </h3>
              <p className="text-gray-600 dark:text-[#64748B]">
                {message} Redirecting you to your dashboard...
              </p>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="input-field pl-10"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-2">
                  6-Digit Verification Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  required
                  className="input-field text-center font-mono text-3xl tracking-[0.5em] pl-4 py-3"
                  placeholder="000000"
                />
              </div>

              {status === 'error' && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg flex items-center">
                  <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                  <span className="text-sm">{message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={status === 'loading'}
                className="btn-primary w-full flex items-center justify-center py-3 text-base"
              >
                {status === 'loading' ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  'Verify Code'
                )}
              </button>

              <div className="border-t border-gray-200 dark:border-gray-800 pt-6 text-center">
                <p className="text-sm text-gray-600 dark:text-[#64748B] mb-3">
                  Didn't receive the code? Check spam or click below:
                </p>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendStatus === 'loading'}
                  className="inline-flex items-center text-sm font-medium text-primary-600 hover:text-primary-500 transition-colors"
                >
                  {resendStatus === 'loading' ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      Resending...
                    </>
                  ) : (
                    'Resend Verification Code'
                  )}
                </button>

                {resendMessage && (
                  <div className={`mt-4 px-4 py-2 rounded-lg text-sm border flex items-center justify-center ${
                    resendStatus === 'success'
                      ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400'
                      : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400'
                  }`}>
                    {resendStatus === 'success' ? (
                      <CheckCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                    )}
                    {resendMessage}
                  </div>
                )}
              </div>
            </form>
          )}

          <p className="text-center text-sm text-gray-600 dark:text-[#64748B] mt-6">
            Want to use a different account?{' '}
            <Link to="/login" className="text-primary-600 hover:text-primary-500 font-medium">
              Sign In
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
