import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';

export function ProfileSetupPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    displayName: user?.displayName || user?.fullName || '',
    bio: '',
    favoriteColor: '',
    favoriteMusic: '',
    favoriteFood: '',
    favoriteMovie: '',
    otherInterests: '',
    hobbies: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.patch('/auth/me', {
        displayName: form.displayName,
        bio: form.bio,
        favoriteColor: form.favoriteColor,
        favoriteMusic: form.favoriteMusic,
        favoriteFood: form.favoriteFood,
        favoriteMovie: form.favoriteMovie,
        otherInterests: form.otherInterests,
        hobbies: form.hobbies.split(',').map((h) => h.trim()).filter(Boolean),
        profileCompleted: true,
      });
      setUser(res.data.user);
      navigate('/app');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-5">
      <div className="card w-full max-w-2xl p-8">
        <div className="flex items-center gap-2 mb-6">
          <span className="text-2xl">🐱</span>
          <span className="font-extrabold text-xl text-lavender-dark">Moodly</span>
        </div>
        <h1 className="text-3xl font-extrabold mb-2">Make your profile feel like you</h1>
        <p className="text-ink/60 mb-6">Add the little details your friends love. You can change these later.</p>
        {error && <div className="mb-4 rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm font-medium">{error}</div>}
        <form onSubmit={submit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Display name</label>
              <input className="input" name="displayName" value={form.displayName} onChange={onChange} placeholder="How friends see you" />
            </div>
            <div>
              <label className="label">Favorite color</label>
              <input className="input" name="favoriteColor" value={form.favoriteColor} onChange={onChange} placeholder="Lavender, obviously" />
            </div>
          </div>
          <div>
            <label className="label">Bio</label>
            <textarea className="input min-h-[100px]" name="bio" value={form.bio} onChange={onChange} placeholder="A little about you..." />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Favorite music</label>
              <input className="input" name="favoriteMusic" value={form.favoriteMusic} onChange={onChange} placeholder="Artist / genre" />
            </div>
            <div>
              <label className="label">Favorite food</label>
              <input className="input" name="favoriteFood" value={form.favoriteFood} onChange={onChange} placeholder="Comfort food" />
            </div>
            <div>
              <label className="label">Favorite movie</label>
              <input className="input" name="favoriteMovie" value={form.favoriteMovie} onChange={onChange} placeholder="Movie you love" />
            </div>
            <div>
              <label className="label">Hobbies (comma separated)</label>
              <input className="input" name="hobbies" value={form.hobbies} onChange={onChange} placeholder="drawing, baking, games" />
            </div>
          </div>
          <div>
            <label className="label">Other interests</label>
            <input className="input" name="otherInterests" value={form.otherInterests} onChange={onChange} placeholder="Anything else?" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => navigate('/app')} className="btn-secondary">Skip for now</button>
            <button className="btn-primary" disabled={loading}>{loading ? 'Saving...' : 'Save profile'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
