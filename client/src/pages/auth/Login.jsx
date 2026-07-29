import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Mail, Lock, Eye, EyeOff, AlertCircle, RefreshCw, CheckCircle, Smartphone } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import axios from 'axios';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem('rememberedEmail') || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailNotVerified, setEmailNotVerified] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  
  const { login, requiresTwoFactor, verify2FA } = useAuth();

  // Pre-fill email if remembered
  useEffect(() => {
    const saved = localStorage.getItem('rememberedEmail');
    if (saved) setEmail(saved);
  }, []);
  const navigate = useNavigate();
  const location = useLocation();
  const { theme } = useTheme();

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setEmailNotVerified(false);
    setResendMessage('');
    setLoading(true);

    try {
      const res = await login(email, password);
      if (res.requiresTwoFactor) return;
      if (document.getElementById('remember-me')?.checked) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      navigate(from, { replace: true });
    } catch (err) {
      const response = err.response?.data;
      if (response?.isEmailVerified === false) {
        setEmailNotVerified(true);
        setError('Please verify your email address before logging in.');
      } else {
        setError(response?.message || 'Login failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handle2FA = async (e) => {
    e.preventDefault();
    setError('');
    setTwoFactorLoading(true);
    try {
      await verify2FA(twoFactorCode);
      if (document.getElementById('remember-me')?.checked) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid verification code');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setResendMessage('');
    try {
      const response = await axios.post('/api/auth/resend-verification', { email });
      setResendMessage(response.data.message || 'Verification email resent! Check your inbox.');
    } catch (err) {
      setResendMessage(err.response?.data?.message || 'Failed to resend. Please try again.');
    } finally {
      setResending(false);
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
              Welcome Back
            </h2>
            <p className="text-gray-600 dark:text-[#64748B] mt-2">
              Sign in to your ScamShield AI account
            </p>
          </div>

          {error && (
            <div className={`${emailNotVerified ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 text-yellow-700 dark:text-yellow-400' : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400'} border px-4 py-3 rounded-lg mb-6`}>
              <div className="flex items-center">
                <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
                {error}
              </div>

              {emailNotVerified && (
                <div className="mt-3">
                  <button
                    onClick={handleResend}
                    disabled={resending}
                    className="w-full flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg bg-yellow-100 dark:bg-yellow-900/40 hover:bg-yellow-200 dark:hover:bg-[#273449] text-yellow-800 dark:text-yellow-300 transition-colors"
                  >
                    {resending ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Resend Verification Email
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {resendMessage && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg mb-6 flex items-center">
              <CheckCircle className="h-4 w-4 mr-2 flex-shrink-0" />
              {resendMessage}
            </div>
          )}

          {requiresTwoFactor ? (
            <form onSubmit={handle2FA} className="space-y-6">
              <div className="text-center mb-4">
                <Smartphone className="h-12 w-12 text-primary-600 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9]">Two-Factor Authentication</h3>
                <p className="text-sm text-gray-600 dark:text-[#64748B] mt-1">Enter the 6-digit code from your authenticator app</p>
              </div>
              <div>
                <input
                  type="text"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  required
                  className="input-field text-center text-2xl tracking-widest"
                  autoFocus
                />
              </div>
              <button type="submit" disabled={twoFactorLoading || twoFactorCode.length !== 6} className="btn-primary w-full flex items-center justify-center">
                {twoFactorLoading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" /> : 'Verify & Sign In'}
              </button>
            </form>
          ) : (<>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="input-field pl-10" placeholder="you@example.com" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required className="input-field pl-10 pr-10" placeholder="••••••••" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input id="remember-me" type="checkbox" defaultChecked={!!localStorage.getItem('rememberedEmail')} className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded" />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-[#94A3B8]">Remember me</label>
              </div>
              <Link to="/forgot-password" className="text-sm text-primary-600 hover:text-primary-500">Forgot password?</Link>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center">
              {loading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" /> : 'Sign In'}
            </button>
          </form>
          <p className="text-center text-sm text-gray-600 dark:text-[#64748B] mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-600 hover:text-primary-500 font-medium">Sign up</Link>
          </p>
          </>)}
        </div>
      </motion.div>
    </div>
  );
}
