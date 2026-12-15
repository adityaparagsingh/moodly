import { useEffect, useState } from 'react';
import { api, getErrorMessage } from '@/lib/api';
import { LoadingScreen } from '@/components/Loading';
import { Modal } from '@/components/Modal';
import { Plus, Trash2 } from 'lucide-react';

const CATEGORIES = ['Happy','Sad','Excited','Angry','Sleepy','Love','Funny','Random','Custom'] as const;

export function StickersPage() {
  const [stickers, setStickers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ name: '', description: '', emoji: '😊', category: 'Happy' as typeof CATEGORIES[number] });

  const load = async () => {
    try {
      const res = await api.get('/stickers/mine');
      setStickers(res.data.stickers || []);
    } catch (e) { setErr(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/stickers', { ...form, visibility: 'private' });
      setOpen(false);
      setForm({ name: '', description: '', emoji: '😊', category: 'Happy' });
      await load();
    } catch (e) { setErr(getErrorMessage(e)); }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this sticker?')) return;
    await api.delete(`/stickers/${id}`);
    await load();
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">My Stickers</h1>
          <p className="text-ink/60 mt-1">Make your moods feel more like you.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={18} /> Create sticker</button>
      </div>
      {err && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{err}</div>}

      {stickers.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="text-5xl mb-3">🎨</div>
          <h2 className="text-xl font-extrabold mb-2">No custom stickers yet</h2>
          <p className="text-ink/60 mb-5">Create your first sticker and use it in your mood ratings.</p>
          <button onClick={() => setOpen(true)} className="btn-primary">Create a sticker</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {stickers.map((s) => (
            <div key={s.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div className="text-4xl">{s.emoji || '🖼️'}</div>
                <button onClick={() => remove(s.id)} className="text-ink/30 hover:text-red-500"><Trash2 size={16} /></button>
              </div>
              <h3 className="font-extrabold mt-3">{s.name}</h3>
              <p className="text-sm text-ink/60 mt-1 min-h-[40px]">{s.description || 'A custom Moodly sticker.'}</p>
              <span className="inline-block mt-3 text-xs font-bold bg-lavender-light text-lavender-dark px-3 py-1 rounded-full">{s.category}</span>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create a sticker">
        <form onSubmit={create} className="space-y-4">
          <div>
            <label className="label">Sticker name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="My Happy Potato" required />
          </div>
          <div>
            <label className="label">Emoji</label>
            <input className="input" value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} placeholder="🥔" required />
            <p className="text-xs text-ink/45 mt-1">Tip: use any emoji. Image uploads work when Cloudinary is configured on the server.</p>
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[90px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does this sticker mean?" />
          </div>
          <button className="btn-primary w-full">Save sticker</button>
        </form>
      </Modal>
    </div>
  );
}
