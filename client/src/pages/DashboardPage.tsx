import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';
import { Avatar } from '@/components/Avatar';
import { LoadingScreen } from '@/components/Loading';
import { CalendarHeart, Users, DoorOpen, Bell, ArrowRight, Plus } from 'lucide-react';

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/dashboard');
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-lavender-dark">Moodly dashboard</p>
          <h1 className="text-3xl md:text-4xl font-extrabold mt-1">Hey, {user?.displayName || user?.username}! 💜</h1>
          <p className="text-ink/60 mt-2">A little space for your favorite people.</p>
        </div>
        <Link to="/app/rooms" className="btn-primary w-fit"><Plus size={18} /> New room</Link>
      </div>

      {error && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{error}</div>}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={<DoorOpen size={20} />} label="My rooms" value={data?.stats?.roomsCount ?? 0} />
        <StatCard icon={<Users size={20} />} label="Friends" value={data?.stats?.friendsCount ?? 0} />
        <StatCard icon={<Bell size={20} />} label="Unread" value={data?.stats?.unreadCount ?? 0} />
        <StatCard icon={<CalendarHeart size={20} />} label="Recent moods" value={data?.recentRatings?.length ?? 0} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold">My Rooms</h2>
            <Link to="/app/rooms" className="text-sm font-bold text-lavender-dark flex items-center gap-1">See all <ArrowRight size={14} /></Link>
          </div>
          <div className="space-y-3">
            {(data?.rooms || []).length === 0 && <Empty text="No rooms yet. Create one for your favorite people!" />}
            {(data?.rooms || []).slice(0, 4).map((room: any) => (
              <Link key={room.id} to={`/app/rooms/${room.id}`} className="flex items-center gap-4 p-4 rounded-2xl bg-lavender-bg/70 hover:bg-lavender-light/50 transition">
                <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-2xl shadow-sm">{room.emoji || '💜'}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold truncate">{room.name}</div>
                  <div className="text-sm text-ink/55 truncate">{room.description || 'A cozy room for your people'}</div>
                </div>
                <span className="text-xs font-bold text-lavender-dark bg-white px-3 py-1 rounded-full">{room.myRole}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold">Recent Memories</h2>
            <Link to="/app/memories" className="text-sm font-bold text-lavender-dark flex items-center gap-1">Open jar <ArrowRight size={14} /></Link>
          </div>
          <div className="space-y-3">
            {(data?.recentMemories || []).length === 0 && <Empty text="No memories saved yet. Add a note and drop it in the jar." />}
            {(data?.recentMemories || []).map((m: any) => (
              <div key={m.id} className="p-4 rounded-2xl bg-blush/30 border border-blush/60">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-lg">{m.emoji || '💜'}</span>
                  <span className="font-bold text-sm">{m.title || 'A sweet memory'}</span>
                  <span className="ml-auto text-xs text-ink/45">{m.memoryDate}</span>
                </div>
                <p className="text-sm text-ink/70 line-clamp-2">{m.description}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-extrabold">Recent Mood Entries</h2>
          <Link to="/app/rooms" className="text-sm font-bold text-lavender-dark flex items-center gap-1">Go to rooms <ArrowRight size={14} /></Link>
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          {(data?.recentRatings || []).length === 0 && <Empty text="No mood entries yet. Open a room and add your first rating." />}
          {(data?.recentRatings || []).map((r: any) => (
            <div key={r.id} className="p-4 rounded-2xl bg-lavender-bg/60 border border-lavender-light/60 flex gap-3">
              <div className="text-3xl">{r.moodEmoji}</div>
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">
                  {r.author?.displayName || 'Someone'} rated {r.targetUser?.displayName || 'someone'}
                </div>
                <div className="text-xs text-ink/50">{r.room?.emoji} {r.room?.name} • {r.date}</div>
                {r.note && <p className="text-sm text-ink/70 mt-1 line-clamp-2">{r.note}</p>}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="card p-5">
      <div className="w-10 h-10 rounded-2xl bg-lavender-light text-lavender-dark flex items-center justify-center mb-3">{icon}</div>
      <div className="text-2xl font-extrabold">{value}</div>
      <div className="text-sm text-ink/60 font-medium">{label}</div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="p-5 rounded-2xl bg-lavender-bg text-sm text-ink/60 border border-dashed border-lavender-light">{text}</div>;
}
