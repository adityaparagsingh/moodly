import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', username: '', email: '', password: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setLoading(true);
    try {
      await register({ fullName: form.fullName, username: form.username.toLowerCase().trim(), email: form.email, password: form.password });
      navigate('/setup-profile');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-5">
      <div className="card w-full max-w-lg p-8">
        <Link to="/" className="inline-flex items-center gap-2 mb-6">
          <span className="text-2xl">🐱</span>
          <span className="font-extrabold text-xl text-lavender-dark">Moodly</span>
        </Link>
        <h1 className="text-3xl font-extrabold mb-2">Create your space</h1>
        <p className="text-ink/60 mb-6">A little home for your favorite people. 💜</p>
        {error && <div className="mb-4 rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm font-medium">{error}</div>}
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label">Full name</label>
            <input className="input" name="fullName" value={form.fullName} onChange={onChange} placeholder="Your full name" required />
          </div>
          <div>
            <label className="label">Username</label>
            <input className="input" name="username" value={form.username} onChange={onChange} placeholder="lowercase_name" required />
            <p className="text-xs text-ink/45 mt-1">Lowercase letters, numbers, _ and .</p>
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" name="email" type="email" value={form.email} onChange={onChange} placeholder="you@example.com" required />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input className="input pr-16" name="password" type={showPw ? 'text' : 'password'} value={form.password} onChange={onChange} placeholder="Min 8 characters" required />
                <button type="button" onClick={() => setShowPw(v=>!v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-lavender-dark">{showPw ? 'Hide' : 'Show'}</button>
              </div>
            </div>
            <div>
              <label className="label">Confirm password</label>
              <input className="input" name="confirmPassword" type={showPw ? 'text' : 'password'} value={form.confirmPassword} onChange={onChange} placeholder="Repeat password" required />
            </div>
          </div>
          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</button>
        </form>
        <p className="mt-6 text-sm text-center text-ink/60">
          Already have an account? <Link to="/login" className="text-lavender-dark font-bold">Log in</Link>
        </p>
      </div>
    </div>
  );
}
