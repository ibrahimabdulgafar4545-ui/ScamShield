import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Mail, Lock, Eye, EyeOff, Loader2, AlertCircle, ArrowLeft, Smartphone, CheckCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import useGoogleSignIn from '../../hooks/useGoogleSignIn';
import { toast } from '../../components/shared/Toast';
import { authAPI } from '../../utils/api';

const slide = {
  enter: (dir) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
};

export default function Login() {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [emailNotVerified, setEmailNotVerified] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpSuccess, setOtpSuccess] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);

  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);

  const { login, requiresTwoFactor, verify2FA, verifySuccess } = useAuth();
  const { signIn: googleSignIn, loading: googleLoading } = useGoogleSignIn();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';
  const otpRefs = useRef([]);
  const emailRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('rememberedEmail');
    if (saved) { setEmail(saved); setRememberMe(true); }
  }, []);

  useEffect(() => {
    if (step === 2) emailRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (otpRefs.current[0]) otpRefs.current[0].focus();
  }, [emailNotVerified]);

  useEffect(() => {
    if (!emailNotVerified) return;
    if (countdown <= 0) { setCanResend(true); return; }
    const t = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [emailNotVerified, countdown]);

  const goTo = (s, dir = 1) => { setDirection(dir); setError(''); setStep(s); };

  const validateEmail = (v) => {
    if (!v.trim()) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email address';
    return '';
  };

  const handleContinueToPassword = () => {
    const err = validateEmail(email);
    if (err) { setError(err); return; }
    setError('');
    goTo(3);
  };

  const handleSignIn = async () => {
    if (!password) { setError('Password is required'); return; }
    setLoading(true);
    setError('');
    setEmailNotVerified(false);
    try {
      const res = await login(email, password);
      if (res.requiresTwoFactor) return;
      if (rememberMe) localStorage.setItem('rememberedEmail', email);
      else localStorage.removeItem('rememberedEmail');
      toast.success('Signed in successfully');
      navigate(from, { replace: true });
    } catch (err) {
      const response = err.response?.data;
      if (response?.isEmailVerified === false) {
        setEmailNotVerified(true);
        setCountdown(60);
        setCanResend(false);
      } else if (response?.requiresTwoFactor) {
        return;
      } else {
        const msg = response?.message || 'Invalid email or password';
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (i, val) => {
    if (val && !/^\d$/.test(val)) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    setOtpError('');
    if (val && i < 5) otpRefs.current[i + 1]?.focus();
  };

  const handleOtpKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const handleVerifyOtp = async () => {
    const code = otp.join('');
    if (code.length !== 6) { setOtpError('Please enter all 6 digits'); return; }
    setOtpLoading(true);
    setOtpError('');
    try {
      const response = await authAPI.verifyEmail({ email, code });
      const { user, token } = response.data.data;
      setOtpSuccess(true);
      verifySuccess(user, token);
      toast.success('Email verified! Signed in.');
      setTimeout(() => navigate('/dashboard', { replace: true }), 1500);
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Invalid code. Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResend) return;
    setResending(true);
    try {
      await authAPI.resendVerification({ email });
      toast.success('New code sent!');
      setCountdown(60);
      setCanResend(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend');
    } finally {
      setResending(false);
    }
  };

  const handle2FA = async (e) => {
    e.preventDefault();
    setError('');
    setTwoFactorLoading(true);
    try {
      await verify2FA(twoFactorCode);
      if (rememberMe) localStorage.setItem('rememberedEmail', email);
      else localStorage.removeItem('rememberedEmail');
      toast.success('Two-factor authentication successful');
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid verification code';
      setError(msg);
      toast.error(msg);
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    try {
      setError('');
      const result = await googleSignIn();
      if (result) {
        toast.success('Signed in with Google');
        navigate(from, { replace: true });
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Google Sign-In failed';
      setError(msg);
    }
  };

  const renderStep1 = () => (
    <motion.div key="s1" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
      <div className="text-center mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight">Welcome Back</h1>
        <p className="text-sm text-gray-500 dark:text-[#64748B] mt-1">AI-powered scam detection and cybersecurity.</p>
      </div>
      {error && (
        <div className="flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-400 px-3.5 py-2.5 rounded-xl mb-4 text-sm">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <button type="button" onClick={handleGoogleAuth} disabled={googleLoading}
        className="w-full flex items-center justify-center gap-3 px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-200 bg-white dark:bg-transparent hover:bg-gray-50 dark:hover:bg-gray-800/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm font-medium">
        {googleLoading ? <Loader2 className="h-5 w-5 animate-spin text-gray-400" /> : (
          <svg className="h-5 w-5 flex-shrink-0" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
        )}
        Continue with Google
      </button>
      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200 dark:border-gray-700/50" /></div>
        <div className="relative flex justify-center text-xs uppercase tracking-wider">
          <span className="px-4 bg-white dark:bg-[#111827] text-gray-400 dark:text-gray-500">Or</span>
        </div>
      </div>
      <button type="button" onClick={() => goTo(2)}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 transition-all text-sm">
        <Mail className="h-4 w-4" />
        Continue with Email
      </button>
      <p className="text-center text-sm text-gray-500 dark:text-[#64748B] mt-5">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-semibold text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300 transition-colors">Create Account</Link>
      </p>
    </motion.div>
  );

  const renderStep2 = () => (
    <motion.div key="s2" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
      <button type="button" onClick={() => goTo(1, -1)} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-[#94A3B8] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-5">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight mb-1">Enter your email</h1>
      <p className="text-sm text-gray-500 dark:text-[#64748B] mb-5">We&apos;ll check if you have an account.</p>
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
          <input ref={emailRef} type="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleContinueToPassword()}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
            placeholder="you@example.com" autoComplete="email" />
        </div>
      </div>
      <button type="button" onClick={handleContinueToPassword}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 transition-all text-sm mt-6">
        Continue
      </button>
    </motion.div>
  );

  const renderStep3 = () => (
    <motion.div key="s3" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
      <button type="button" onClick={() => goTo(2, -1)} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-[#94A3B8] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-5">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>
      <div className="mb-5">
        <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Signing in as</p>
        <p className="text-sm font-medium text-gray-900 dark:text-[#F1F5F9]">{email}</p>
      </div>
      <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight mb-1">Enter your password</h1>
      <p className="text-sm text-gray-500 dark:text-[#64748B] mb-5">Welcome back! Enter your password to continue.</p>
      {error && (
        <div className="flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-400 px-3.5 py-2.5 rounded-xl mb-4 text-sm">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1.5">Password</label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSignIn()}
            className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500"
            placeholder="Enter your password" autoComplete="current-password" />
          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors" tabIndex={-1}>
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between mt-4">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-primary-600 focus:ring-primary-500/50 bg-white dark:bg-[#0F1729] cursor-pointer" />
          <span className="text-sm text-gray-600 dark:text-[#94A3B8]">Remember me</span>
        </label>
        <Link to="/forgot-password" className="text-sm font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300 transition-colors">Forgot password?</Link>
      </div>
      <button type="button" onClick={handleSignIn} disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm mt-5">
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Sign In'}
      </button>
    </motion.div>
  );

  const renderTwoFactor = () => (
    <motion.div key="2fa" custom={1} variants={slide} initial="enter" animate="center" transition={{ duration: 0.25, ease: 'easeInOut' }}>
      <div className="text-center mb-6">
        <div className="bg-gradient-to-br from-primary-500 to-indigo-600 p-2.5 rounded-2xl inline-flex mb-3 shadow-lg shadow-primary-500/20">
          <Smartphone className="h-5 w-5 text-white" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight">Two-Factor Auth</h1>
        <p className="text-sm text-gray-500 dark:text-[#64748B] mt-1">Enter the 6-digit code from your authenticator app</p>
      </div>
      {error && (
        <div className="flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-400 px-3.5 py-2.5 rounded-xl mb-4 text-sm">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <input type="text" inputMode="numeric" value={twoFactorCode} onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" maxLength={6} autoFocus
        className="w-full text-center text-2xl tracking-[0.5em] py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all" />
      <button type="button" onClick={handle2FA} disabled={twoFactorLoading || twoFactorCode.length !== 6}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm mt-5">
        {twoFactorLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Verify & Sign In'}
      </button>
    </motion.div>
  );

  const renderOtpVerification = () => (
    <motion.div key="otp" custom={1} variants={slide} initial="enter" animate="center" transition={{ duration: 0.25, ease: 'easeInOut' }}>
      {otpSuccess ? (
        <div className="text-center py-6">
          <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9]">Email Verified!</h2>
          <p className="text-sm text-gray-500 dark:text-[#64748B] mt-1">Signing you in...</p>
        </div>
      ) : (
        <>
          <button type="button" onClick={() => { setEmailNotVerified(false); setOtp(['', '', '', '', '', '']); setOtpError(''); setStep(3); }} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-[#94A3B8] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-5">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <div className="text-center mb-6">
            <div className="bg-amber-100 dark:bg-amber-900/30 p-2.5 rounded-2xl inline-flex mb-3">
              <Mail className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight">Verify your email</h1>
            <p className="text-sm text-gray-500 dark:text-[#64748B] mt-1">
              A 6-digit code was sent to{' '}
              <span className="font-medium text-gray-700 dark:text-gray-300">{email}</span>
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Please verify before signing in.</p>
          </div>
          {otpError && (
            <div className="flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-400 px-3.5 py-2.5 rounded-xl mb-4 text-sm">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>{otpError}</span>
            </div>
          )}
          <div className="flex justify-center gap-2.5 mb-6">
            {otp.map((d, i) => (
              <input key={i} ref={(el) => (otpRefs.current[i] = el)} type="text" inputMode="numeric" maxLength={1} value={d} onChange={(e) => handleOtpChange(i, e.target.value)} onKeyDown={(e) => handleOtpKeyDown(i, e)} onFocus={(e) => e.target.select()} autoComplete="one-time-code"
                className="w-11 h-12 text-center text-lg font-semibold rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 transition-all" />
            ))}
          </div>
          <button type="button" onClick={handleVerifyOtp} disabled={otpLoading || otp.join('').length !== 6}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm">
            {otpLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Verify'}
          </button>
          <div className="flex items-center justify-between mt-4">
            <button type="button" onClick={handleResendOtp} disabled={!canResend || resending}
              className="text-sm font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300 disabled:text-gray-400 dark:disabled:text-gray-600 disabled:cursor-not-allowed transition-colors">
              {resending ? 'Sending...' : 'Resend Code'}
            </button>
            <span className="text-sm text-gray-400 dark:text-gray-500">{canResend ? '' : `Resend in ${countdown}s`}</span>
          </div>
          <button type="button" onClick={() => { setEmailNotVerified(false); setOtp(['', '', '', '', '', '']); setOtpError(''); goTo(2); }}
            className="w-full text-center text-sm text-gray-500 dark:text-[#64748B] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mt-3 underline underline-offset-2">
            Change Email
          </button>
        </>
      )}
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
            {emailNotVerified ? renderOtpVerification() :
             requiresTwoFactor ? renderTwoFactor() :
             step === 1 ? renderStep1() :
             step === 2 ? renderStep2() :
             step === 3 ? renderStep3() : null}
          </AnimatePresence>
        </div>
        <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-5">Protected by enterprise-grade security</p>
      </div>
    </div>
  );
}
