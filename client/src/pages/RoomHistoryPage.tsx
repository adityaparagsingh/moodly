import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, getErrorMessage } from '@/lib/api';
import { LoadingScreen } from '@/components/Loading';
import { Avatar } from '@/components/Avatar';

export function RoomHistoryPage() {
  const { roomId } = useParams();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [mood, setMood] = useState('');

  const load = async () => {
    if (!roomId) return;
    setLoading(true);
    try {
      const res = await api.get(`/ratings/room/${roomId}/history`, { params: { q: q || undefined, mood: mood || undefined, limit: 50 } });
      setItems(res.data.ratings || []);
    } catch (e) { setErr(getErrorMessage(e)); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [roomId]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Rating history</h1>
          <p className="text-ink/60 mt-1">Look back at the moods and moments in this room.</p>
        </div>
        <Link to={`/app/rooms/${roomId}`} className="btn-secondary">Back to room</Link>
      </div>
      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <input className="input" placeholder="Search notes..." value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input sm:max-w-[180px]" value={mood} onChange={(e) => setMood(e.target.value)}>
          <option value="">All moods</option>
          <option value="5">🥳 Amazing</option>
          <option value="4">😁 Good</option>
          <option value="3">😐 Neutral</option>
          <option value="2">😔 Bad</option>
          <option value="1">😭 Very Bad</option>
        </select>
        <button onClick={load} className="btn-primary">Filter</button>
      </div>
      {err && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{err}</div>}
      {loading ? <LoadingScreen /> : (
        <div className="space-y-3">
          {items.length === 0 && <div className="card p-8 text-ink/60">No ratings found.</div>}
          {items.map((r) => (
            <div key={r.id} className="card p-4 flex gap-4">
              <div className="text-3xl">{r.moodEmoji}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{r.author?.displayName}</span>
                  <span className="text-ink/40">→</span>
                  <span className="font-semibold">{r.targetUser?.displayName}</span>
                  <span className="text-xs text-ink/45 ml-auto">{r.date}</span>
                </div>
                {r.note && <p className="text-sm text-ink/70 mt-1">{r.note}</p>}
                {r.stickerSnapshot?.name && <div className="text-xs text-lavender-dark mt-2 font-semibold">Sticker: {r.stickerSnapshot.emoji} {r.stickerSnapshot.name}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
