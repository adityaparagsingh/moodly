import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = (location.state as any)?.from || '/app';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(identifier, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-5">
      <div className="card w-full max-w-md p-8">
        <Link to="/" className="inline-flex items-center gap-2 mb-6">
          <span className="text-2xl">🐱</span>
          <span className="font-extrabold text-xl text-lavender-dark">Moodly</span>
        </Link>
        <h1 className="text-3xl font-extrabold mb-2">Welcome back</h1>
        <p className="text-ink/60 mb-6">Your favorite people missed you. 💜</p>
        {error && <div className="mb-4 rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm font-medium">{error}</div>}
        <form onSubmit={onSubmit} className="space-y-4">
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
        <p className="mt-6 text-sm text-center text-ink/60">
          New here? <Link to="/register" className="text-lavender-dark font-bold">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
