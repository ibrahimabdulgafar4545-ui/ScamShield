import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Mail, Lock, Eye, EyeOff, Loader2, AlertCircle, ArrowLeft, CheckCircle, RefreshCw } from 'lucide-react';
import { authAPI } from '../../utils/api';
import { toast } from '../../components/shared/Toast';

const slide = {
  enter: (dir) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
};

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [resending, setResending] = useState(false);

  const navigate = useNavigate();
  const emailRef = useRef(null);
  const tokenRefs = useRef([]);

  const goTo = (s, dir = 1) => { setDirection(dir); setError(''); setStep(s); };

  const validateEmail = (v) => {
    if (!v.trim()) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email address';
    return '';
  };

  const validatePassword = (v) => {
    if (!v) return 'Password is required';
    if (v.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(v)) return 'Must contain an uppercase letter';
    if (!/[a-z]/.test(v)) return 'Must contain a lowercase letter';
    if (!/[0-9]/.test(v)) return 'Must contain a number';
    return '';
  };

  const handleSendReset = async () => {
    const err = validateEmail(email);
    if (err) { setError(err); return; }
    setLoading(true);
    setError('');
    try {
      await authAPI.forgotPassword({ email });
      toast.success('Reset instructions sent to your email');
      setSuccess(true);
      setStep(2);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send reset email';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await authAPI.forgotPassword({ email });
      toast.success('Reset instructions resent');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend');
    } finally {
      setResending(false);
    }
  };

  const handleVerifyToken = () => {
    if (!token.trim()) { setError('Please enter the code from the email'); return; }
    if (token.length < 20) { setError('The code seems too short. Please check and try again.'); return; }
    setStep(3);
  };

  const handleResetPassword = async () => {
    const pErr = validatePassword(password);
    const cErr = confirmPassword !== password ? 'Passwords do not match' : '';
    if (pErr || cErr) { setError(pErr || cErr); return; }
    setLoading(true);
    setError('');
    try {
      await authAPI.resetPassword({ token, password });
      toast.success('Password reset successful!');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to reset password';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <motion.div key="s1" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
      <button type="button" onClick={() => navigate('/login')} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-[#94A3B8] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-5">
        <ArrowLeft className="h-4 w-4" /> Back to Login
      </button>
      <div className="text-center mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight">Forgot password?</h1>
        <p className="text-sm text-gray-500 dark:text-[#64748B] mt-1">Enter your email and we&apos;ll send you reset instructions.</p>
      </div>
      {error && (
        <div className="flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-400 px-3.5 py-2.5 rounded-xl mb-4 text-sm">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1.5">Email Address</label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input ref={emailRef} type="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendReset()}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
            placeholder="you@example.com" autoComplete="email" />
        </div>
      </div>
      <button type="button" onClick={handleSendReset} disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm mt-6">
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Send Reset Link'}
      </button>
    </motion.div>
  );

  const renderStep2 = () => (
    <motion.div key="s2" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
      <button type="button" onClick={() => goTo(1, -1)} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-[#94A3B8] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-5">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className="text-center mb-6">
        <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight">Check your email</h1>
        <p className="text-sm text-gray-500 dark:text-[#64748B] mt-1">
          We&apos;ve sent reset instructions to{' '}
          <span className="font-medium text-gray-700 dark:text-gray-300">{email}</span>
        </p>
      </div>
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 rounded-xl p-4 mb-6">
        <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-400">
          <span className="h-5 w-5 flex-shrink-0">ℹ</span>
          <span>The email contains a secure link with a code. Click the link or copy the code below.</span>
        </div>
      </div>
      <div className="space-y-3 mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8]">Enter the code from the email</label>
        <input type="text" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste the code from the email here"
          className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 font-mono text-xs" />
      </div>
      <button type="button" onClick={handleVerifyToken}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 transition-all text-sm">
        Continue
      </button>
      <div className="flex items-center justify-between mt-4">
        <button type="button" onClick={handleResend} disabled={resending}
          className="text-sm font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300 disabled:text-gray-400 dark:disabled:text-gray-600 disabled:cursor-not-allowed transition-colors">
          {resending ? 'Sending...' : 'Resend Email'}
        </button>
      </div>
    </motion.div>
  );

  const renderStep3 = () => (
    <motion.div key="s3" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
      <button type="button" onClick={() => goTo(2, -1)} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-[#94A3B8] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-5">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className="text-center mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight">Set new password</h1>
        <p className="text-sm text-gray-500 dark:text-[#64748B] mt-1">Your new password must be different from previous ones.</p>
      </div>
      {error && (
        <div className="flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-400 px-3.5 py-2.5 rounded-xl mb-4 text-sm">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1.5">New Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
              placeholder="••••••••" autoComplete="new-password" />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors" tabIndex={-1}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1.5">Confirm Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
              placeholder="••••••••" autoComplete="new-password" />
          </div>
        </div>
      </div>
      <button type="button" onClick={handleResetPassword} disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm mt-6">
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Reset Password'}
      </button>
    </motion.div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#0B1220] py-8 px-4">
      <div className="w-full max-w-[400px]">
        <div className="bg-white dark:bg-[#111827] border border-gray-200/80 dark:border-gray-700/50 rounded-2xl p-7 shadow-sm dark:shadow-[0_1px_2px_0_rgba(0,0,0,0.3),0_1px_3px_0_rgba(0,0,0,0.35)]">
          <div className="text-center mb-6">
            <Link to="/" className="inline-flex items-center justify-center mb-4">
              <div className="bg-gradient-to-br from-primary-500 to-indigo-600 p-2 rounded-xl shadow-lg shadow-primary-500/20">
                <Shield className="h-6 w-6 text-white" />
              </div>
            </Link>
          </div>

          <AnimatePresence mode="wait" custom={direction}>
            {step === 1 ? renderStep1() : step === 2 ? renderStep2() : step === 3 ? renderStep3() : null}
          </AnimatePresence>
        </div>
        <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-5">Protected by enterprise-grade security</p>
      </div>
    </div>
  );
}