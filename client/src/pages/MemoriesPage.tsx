import { useEffect, useState } from 'react';
import { api, getErrorMessage } from '@/lib/api';
import { LoadingScreen } from '@/components/Loading';
import { Modal } from '@/components/Modal';
import { Sparkles } from 'lucide-react';

export function MemoriesPage() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomId, setRoomId] = useState('');
  const [memories, setMemories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [randomMemory, setRandomMemory] = useState<any>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/rooms');
        const rs = res.data.rooms || [];
        setRooms(rs);
        if (rs[0]) setRoomId(rs[0].id);
      } catch (e) { setErr(getErrorMessage(e)); }
      finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => {
    if (!roomId) return;
    (async () => {
      try {
        const res = await api.get(`/memories/room/${roomId}`);
        setMemories(res.data.memories || []);
      } catch (e) { setErr(getErrorMessage(e)); }
    })();
  }, [roomId]);

  const pickRandom = async () => {
    if (!roomId) return;
    const res = await api.get(`/memories/room/${roomId}/random`);
    setRandomMemory(res.data.memory);
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Friendship Jar 🫙</h1>
          <p className="text-ink/60 mt-1">Revisit the little moments that made your friendships special.</p>
        </div>
        <div className="flex gap-3">
          <select className="input !w-auto" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            {rooms.map((r) => <option key={r.id} value={r.id}>{r.emoji} {r.name}</option>)}
          </select>
          <button onClick={pickRandom} className="btn-primary"><Sparkles size={16} /> Surprise me</button>
        </div>
      </div>
      {err && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{err}</div>}
      {rooms.length === 0 ? (
        <div className="card p-10 text-center text-ink/60">Join or create a room to start collecting memories.</div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {memories.map((m) => (
            <div key={m.id} className="card p-5 bg-gradient-to-b from-white to-lavender-bg/40">
              <div className="flex items-center justify-between mb-3">
                <span className="text-3xl">{m.emoji || '💜'}</span>
                <span className="text-xs text-ink/45 font-semibold">{m.memoryDate}</span>
              </div>
              <h3 className="font-extrabold mb-2">{m.title || 'A sweet memory'}</h3>
              <p className="text-sm text-ink/70 whitespace-pre-wrap line-clamp-5">{m.description}</p>
              <div className="mt-4 text-xs text-ink/50">Saved by @{m.author?.username}{m.relatedPerson?.username ? ` • about @${m.relatedPerson.username}` : ''}</div>
            </div>
          ))}
          {memories.length === 0 && <div className="card p-8 text-ink/60">No memories in this jar yet. Add a rating note and save it as a memory.</div>}
        </div>
      )}

      <Modal open={!!randomMemory} onClose={() => setRandomMemory(null)} title="Surprise memory 💜">
        {randomMemory && (
          <div className="space-y-3">
            <div className="text-5xl text-center">{randomMemory.emoji || '💜'}</div>
            <p className="bg-lavender-bg p-4 rounded-2xl text-ink/75 whitespace-pre-wrap">{randomMemory.description}</p>
            <div className="text-sm text-ink/55 flex justify-between"><span>@{randomMemory.author?.username}</span><span>{randomMemory.memoryDate}</span></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
