import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';
import { motion } from 'framer-motion';

export function LoginPage() {
  const { login, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<'otp' | 'password'>('otp');

  // OTP state
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [fullName, setFullName] = useState('');

  // password state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const from = (location.state as any)?.from || '/app';

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setMsg(''); setLoading(true);
    try {
      const res = await api.post('/auth/otp/send', { phone });
      setOtpSent(true);
      setDevOtp(res.data.devOtp || '');
      setMsg(res.data.message || 'OTP sent!');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const payload: any = { phone, code };
      if (fullName.trim()) payload.fullName = fullName.trim();
      const res = await api.post('/auth/otp/verify', payload);
      setUser(res.data.user);
      navigate(res.data.isNew ? '/setup-profile' : from, { replace: true });
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };

  const onPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(identifier, password);
      navigate(from, { replace: true });
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-5">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-md p-8">
        <Link to="/" className="inline-flex items-center gap-2 mb-6">
          <span className="text-2xl">🐱</span>
          <span className="font-extrabold text-xl text-lavender-dark">Moodly</span>
        </Link>
        <h1 className="text-3xl font-extrabold mb-2">Welcome to Moodly</h1>
        <p className="text-ink/60 mb-5">Log in or create an account with your mobile number. 💜</p>

        <div className="flex gap-2 mb-5 bg-lavender-bg p-1 rounded-2xl">
          <button onClick={() => setMode('otp')} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${mode==='otp' ? 'bg-white shadow-sm text-lavender-dark' : 'text-ink/55'}`}>Mobile OTP</button>
          <button onClick={() => setMode('password')} className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${mode==='password' ? 'bg-white shadow-sm text-lavender-dark' : 'text-ink/55'}`}>Email/Password</button>
        </div>

        {error && <div className="mb-4 rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm font-medium">{error}</div>}
        {msg && <div className="mb-4 rounded-2xl bg-green-50 text-green-700 px-4 py-3 text-sm font-medium">{msg}</div>}

        {mode === 'otp' ? (
          !otpSent ? (
            <form onSubmit={sendOtp} className="space-y-4">
              <div>
                <label className="label">Mobile number</label>
                <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 9876543210" required />
                <p className="text-xs text-ink/45 mt-1">Include country code (e.g. +91...)</p>
              </div>
              <button className="btn-primary w-full" disabled={loading}>{loading ? 'Sending OTP...' : 'Send OTP'}</button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
              <div>
                <label className="label">Mobile number</label>
                <input className="input bg-lavender-bg" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="label">OTP code</label>
                <input className="input text-center text-2xl tracking-[0.4em] font-bold" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0,6))} placeholder="000000" required />
              </div>
              <div>
                <label className="label">Your name (for new accounts)</label>
                <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name (optional if already registered)" />
              </div>
              {devOtp && <div className="rounded-2xl bg-lavender-light/70 text-lavender-dark px-4 py-3 text-sm font-semibold">Demo OTP: {devOtp}</div>}
              <button className="btn-primary w-full" disabled={loading || code.length < 4}>{loading ? 'Verifying...' : 'Verify & continue'}</button>
              <button type="button" onClick={() => { setOtpSent(false); setCode(''); setDevOtp(''); setMsg(''); }} className="w-full text-sm font-semibold text-ink/55 hover:text-lavender-dark">Change number / resend</button>
            </form>
          )
        ) : (
          <form onSubmit={onPasswordLogin} className="space-y-4">
            <div>
              <label className="label">Email or username</label>
              <input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="you@moodly.app or username" required />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="label">Password</label>
                <span className="text-xs text-ink/45 mb-1.5">Forgot password? Contact support (demo)</span>
              </div>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" required />
            </div>
            <button className="btn-primary w-full" disabled={loading}>{loading ? 'Logging in...' : 'Log in'}</button>
          </form>
        )}

        <p className="mt-6 text-sm text-center text-ink/60">
          Prefer email signup? <Link to="/register" className="text-lavender-dark font-bold">Create an account</Link>
        </p>
      </motion.div>
    </div>
  );
}
