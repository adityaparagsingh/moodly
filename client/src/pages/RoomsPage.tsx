import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '@/lib/api';
import { LoadingScreen } from '@/components/Loading';
import { Modal } from '@/components/Modal';
import { Plus, Users } from 'lucide-react';

export function RoomsPage() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', emoji: '💜' });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/rooms');
      setRooms(res.data.rooms || []);
    } catch (e) { setErr(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setErr('');
    try {
      await api.post('/rooms', form);
      setOpen(false);
      setForm({ name: '', description: '', emoji: '💜' });
      await load();
    } catch (e) { setErr(getErrorMessage(e)); }
    finally { setSaving(false); }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Rooms</h1>
          <p className="text-ink/60 mt-1">Cozy spaces for your friend groups.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={18} /> Create room</button>
      </div>
      {err && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{err}</div>}

      {rooms.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="text-5xl mb-3">🏠</div>
          <h2 className="text-xl font-extrabold mb-2">No rooms yet</h2>
          <p className="text-ink/60 mb-5">Create a room and invite your favorite people.</p>
          <button onClick={() => setOpen(true)} className="btn-primary">Create your first room</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {rooms.map((room) => (
            <Link key={room.id} to={`/app/rooms/${room.id}`} className="card p-6 hover:-translate-y-1 transition-transform">
              <div className="flex items-start justify-between gap-3">
                <div className="w-14 h-14 rounded-2xl bg-lavender-light flex items-center justify-center text-3xl">{room.emoji || '💜'}</div>
                <span className="text-xs font-bold bg-lavender-bg text-lavender-dark px-3 py-1 rounded-full">{room.myRole}</span>
              </div>
              <h3 className="mt-4 font-extrabold text-xl">{room.name}</h3>
              <p className="text-sm text-ink/60 mt-1 line-clamp-2 min-h-[40px]">{room.description || 'A cozy space for your people.'}</p>
              <div className="mt-4 flex items-center gap-2 text-sm text-ink/50"><Users size={16} /> Open room</div>
            </Link>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create a room">
        <form onSubmit={create} className="space-y-4">
          <div>
            <label className="label">Room name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Sunshine Squad" required />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input min-h-[90px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What's this room for?" />
          </div>
          <div>
            <label className="label">Room emoji</label>
            <input className="input" value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} placeholder="💜" />
          </div>
          <button className="btn-primary w-full" disabled={saving}>{saving ? 'Creating...' : 'Create room'}</button>
        </form>
      </Modal>
    </div>
  );
}
