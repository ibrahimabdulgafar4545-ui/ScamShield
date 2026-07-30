import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Mail, Lock, User, Eye, EyeOff, Loader2, AlertCircle, ArrowLeft, CheckCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import useGoogleSignIn from '../../hooks/useGoogleSignIn';
import { toast } from '../../components/shared/Toast';
import { authAPI } from '../../utils/api';

const slide = {
  enter: (dir) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
};

export default function Register() {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpSuccess, setOtpSuccess] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);

  const { register, verifySuccess } = useAuth();
  const { signIn: googleSignIn, loading: googleLoading } = useGoogleSignIn();
  const navigate = useNavigate();
  const otpRefs = useRef([]);
  const fullNameRef = useRef(null);

  useEffect(() => {
    if (otpRefs.current[0]) otpRefs.current[0].focus();
  }, [step]);

  useEffect(() => {
    if (step !== 4) return;
    if (countdown <= 0) { setCanResend(true); return; }
    const t = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [step, countdown]);

  const goTo = (s, dir = 1) => { setDirection(dir); setError(''); setStep(s); };

  const validateEmail = (v) => {
    if (!v.trim()) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email address';
    return '';
  };

  const validateFullName = (v) => {
    if (!v.trim()) return 'Full name is required';
    if (v.trim().length < 2) return 'Name must be at least 2 characters';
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

  const validateConfirmPassword = (v) => {
    if (!v) return 'Please confirm your password';
    if (v !== password) return 'Passwords do not match';
    return '';
  };

  const handleBlur = (f) => setTouched((p) => ({ ...p, [f]: true }));

  const step2Valid = () => !validateFullName(fullName) && !validateEmail(email);

  const handleContinueToPassword = () => {
    setTouched({ fullName: true, email: true });
    if (!step2Valid()) return;
    setDirection(1);
    setStep(3);
  };

  const handleCreateAccount = async () => {
    setTouched({ password: true, confirmPassword: true });
    const pErr = validatePassword(password);
    const cErr = validateConfirmPassword(confirmPassword);
    if (pErr || cErr) { setError(pErr || cErr); return; }

    setLoading(true);
    setError('');
    try {
      const res = await register(fullName, email, password);
      toast.success(res?.message || 'Account created!');
      goTo(4);
      setCountdown(60);
      setCanResend(false);
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      setError(msg);
      toast.error(msg);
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
      toast.success('Email verified!');
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Invalid code. Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResend = async () => {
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

  const handleGoogleAuth = async () => {
    try {
      setError('');
      const result = await googleSignIn();
      if (result) {
        toast.success('Account created with Google');
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Google Sign-In failed';
      setError(msg);
    }
  };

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
            {step === 1 && (
              <motion.div key="s1" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
                <div className="text-center mb-6">
                  <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight">Create your account</h1>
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
                  Already have an account?{' '}
                  <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300 transition-colors">Sign In</Link>
                </p>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="s2" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
                <button type="button" onClick={() => goTo(1, -1)} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-[#94A3B8] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-5">
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight mb-1">Your details</h1>
                <p className="text-sm text-gray-500 dark:text-[#64748B] mb-5">Enter your name and email to get started.</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1.5">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input ref={fullNameRef} type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} onBlur={() => handleBlur('fullName')}
                        className={`w-full pl-9 pr-3 py-2.5 rounded-xl border bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 ${(touched.fullName && validateFullName(fullName)) ? 'border-red-300 dark:border-red-700' : 'border-gray-300 dark:border-gray-600'}`}
                        placeholder="John Doe" autoComplete="name" />
                    </div>
                    {touched.fullName && validateFullName(fullName) && <p className="text-xs text-red-500 dark:text-red-400 mt-1.5">{validateFullName(fullName)}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => handleBlur('email')}
                        className={`w-full pl-9 pr-3 py-2.5 rounded-xl border bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 ${(touched.email && validateEmail(email)) ? 'border-red-300 dark:border-red-700' : 'border-gray-300 dark:border-gray-600'}`}
                        placeholder="you@example.com" autoComplete="email" />
                    </div>
                    {touched.email && validateEmail(email) && <p className="text-xs text-red-500 dark:text-red-400 mt-1.5">{validateEmail(email)}</p>}
                  </div>
                </div>
                <button type="button" onClick={handleContinueToPassword}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 transition-all text-sm mt-6">
                  Continue
                </button>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="s3" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
                <button type="button" onClick={() => goTo(2, -1)} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-[#94A3B8] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-5">
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight mb-1">Set a password</h1>
                <p className="text-sm text-gray-500 dark:text-[#64748B] mb-5">Create a strong password to secure your account.</p>
                {error && (
                  <div className="flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-400 px-3.5 py-2.5 rounded-xl mb-4 text-sm">
                    <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1.5">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} onBlur={() => handleBlur('password')}
                        className={`w-full pl-9 pr-10 py-2.5 rounded-xl border bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 ${(touched.password && validatePassword(password)) ? 'border-red-300 dark:border-red-700' : 'border-gray-300 dark:border-gray-600'}`}
                        placeholder="Create a strong password" autoComplete="new-password" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors" tabIndex={-1}>
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {touched.password && validatePassword(password) && <p className="text-xs text-red-500 dark:text-red-400 mt-1.5">{validatePassword(password)}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-[#94A3B8] mb-1.5">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} onBlur={() => handleBlur('confirmPassword')}
                        className={`w-full pl-9 pr-10 py-2.5 rounded-xl border bg-white dark:bg-[#0F1729] text-gray-900 dark:text-[#F1F5F9] placeholder-gray-400 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500 ${(touched.confirmPassword && validateConfirmPassword(confirmPassword)) ? 'border-red-300 dark:border-red-700' : 'border-gray-300 dark:border-gray-600'}`}
                        placeholder="Confirm your password" autoComplete="new-password" />
                      <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors" tabIndex={-1}>
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {touched.confirmPassword && validateConfirmPassword(confirmPassword) && <p className="text-xs text-red-500 dark:text-red-400 mt-1.5">{validateConfirmPassword(confirmPassword)}</p>}
                  </div>
                </div>
                <button type="button" onClick={handleCreateAccount} disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 text-white font-semibold shadow-lg shadow-primary-500/25 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm mt-6">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Create Account'}
                </button>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="s4" custom={direction} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: 'easeInOut' }}>
                {otpSuccess ? (
                  <div className="text-center py-6">
                    <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9]">Email Verified!</h2>
                    <p className="text-sm text-gray-500 dark:text-[#64748B] mt-1">Redirecting to your dashboard...</p>
                  </div>
                ) : (
                  <>
                    <button type="button" onClick={() => { setStep(1); setOtp(['', '', '', '', '', '']); setOtpError(''); }} className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-[#94A3B8] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mb-5">
                      <ArrowLeft className="h-4 w-4" /> Back
                    </button>
                    <div className="text-center mb-6">
                      <div className="bg-gradient-to-br from-primary-500 to-indigo-600 p-2.5 rounded-2xl inline-flex mb-3 shadow-lg shadow-primary-500/20">
                        <Mail className="h-5 w-5 text-white" />
                      </div>
                      <h1 className="text-xl font-bold text-gray-900 dark:text-[#F1F5F9] tracking-tight">Verify your email</h1>
                      <p className="text-sm text-gray-500 dark:text-[#64748B] mt-1">
                        Enter the 6-digit code sent to{' '}
                        <span className="font-medium text-gray-700 dark:text-gray-300">{email}</span>
                      </p>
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
                      <button type="button" onClick={handleResend} disabled={!canResend || resending}
                        className="text-sm font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400 dark:hover:text-primary-300 disabled:text-gray-400 dark:disabled:text-gray-600 disabled:cursor-not-allowed transition-colors">
                        {resending ? 'Sending...' : 'Resend Code'}
                      </button>
                      <span className="text-sm text-gray-400 dark:text-gray-500">{canResend ? '' : `Resend in ${countdown}s`}</span>
                    </div>
                    <button type="button" onClick={() => { setStep(2); setOtp(['', '', '', '', '', '']); setOtpError(''); }}
                      className="w-full text-center text-sm text-gray-500 dark:text-[#64748B] hover:text-gray-700 dark:hover:text-gray-300 transition-colors mt-3 underline underline-offset-2">
                      Change Email
                    </button>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-5">Protected by enterprise-grade security</p>
      </div>
    </div>
  );
}
