import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';
import { Avatar } from '@/components/Avatar';
import { Camera } from 'lucide-react';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    displayName: user?.displayName || '',
    bio: user?.bio || '',
    favoriteColor: user?.favoriteColor || '',
    favoriteMusic: user?.favoriteMusic || '',
    favoriteFood: user?.favoriteFood || '',
    favoriteMovie: user?.favoriteMovie || '',
    otherInterests: user?.otherInterests || '',
    hobbies: (user?.hobbies || []).join(', '),
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState('');

  if (!user) return null;
  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setErr(''); setMsg('');
    try {
      const res = await api.patch('/auth/me', {
        ...form,
        hobbies: form.hobbies.split(',').map((h) => h.trim()).filter(Boolean),
        profileCompleted: true,
      });
      setUser(res.data.user);
      setMsg('Profile saved! 💜');
    } catch (e) { setErr(getErrorMessage(e)); }
    finally { setSaving(false); }
  };

  const onAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(''); setMsg('');
    setUploading(true);
    const preview = URL.createObjectURL(file);
    setLocalPreview(preview);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const res = await api.post('/users/me/avatar', fd);
      setUser(res.data.user);
      setLocalPreview(res.data.avatarUrl || preview);
      setMsg('Profile picture updated! ✨');
    } catch (e) {
      setErr(getErrorMessage(e));
      setLocalPreview('');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-extrabold">Your profile</h1>
        <p className="text-ink/60 mt-1">Make it feel like you.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="card p-6 flex flex-col sm:flex-row items-center gap-5">
        <div className="relative group">
          <motion.div whileHover={{ scale: 1.03 }} className="relative">
            <Avatar name={user.displayName || user.username} src={localPreview || user.avatarUrl} size={96} />
            <label className="absolute inset-0 rounded-full bg-ink/35 opacity-0 group-hover:opacity-100 transition flex items-center justify-center cursor-pointer">
              <div className="text-white text-center">
                <Camera size={22} className="mx-auto" />
                <span className="text-[11px] font-bold">Change</span>
              </div>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={onAvatarChange} disabled={uploading} />
            </label>
          </motion.div>
          {uploading && <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-[11px] font-bold bg-lavender-light text-lavender-dark px-2 py-1 rounded-full whitespace-nowrap">Uploading...</div>}
        </div>
        <div className="text-center sm:text-left">
          <div className="text-2xl font-extrabold">{user.displayName || user.fullName}</div>
          <div className="text-ink/55">@{user.username} • {user.email}</div>
          <p className="text-sm text-ink/50 mt-2">Tap your photo to upload a new profile picture. ✨</p>
        </div>
      </motion.div>

      {msg && <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="rounded-2xl bg-green-50 text-green-700 px-4 py-3 text-sm">{msg}</motion.div>}
      {err && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{err}</div>}

      <motion.form initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} onSubmit={save} className="card p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="label">Display name</label><input className="input" name="displayName" value={form.displayName} onChange={onChange} /></div>
          <div><label className="label">Favorite color</label><input className="input" name="favoriteColor" value={form.favoriteColor} onChange={onChange} /></div>
        </div>
        <div><label className="label">Bio</label><textarea className="input min-h-[100px]" name="bio" value={form.bio} onChange={onChange} /></div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="label">Favorite music</label><input className="input" name="favoriteMusic" value={form.favoriteMusic} onChange={onChange} /></div>
          <div><label className="label">Favorite food</label><input className="input" name="favoriteFood" value={form.favoriteFood} onChange={onChange} /></div>
          <div><label className="label">Favorite movie</label><input className="input" name="favoriteMovie" value={form.favoriteMovie} onChange={onChange} /></div>
          <div><label className="label">Hobbies (comma separated)</label><input className="input" name="hobbies" value={form.hobbies} onChange={onChange} /></div>
        </div>
        <div><label className="label">Other interests</label><input className="input" name="otherInterests" value={form.otherInterests} onChange={onChange} /></div>
        <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</motion.button>
      </motion.form>
    </div>
  );
}
