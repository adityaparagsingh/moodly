import { useEffect, useState } from 'react';
import { api, getErrorMessage } from '@/lib/api';
import { LoadingScreen } from '@/components/Loading';
import { Bell, CheckCheck } from 'lucide-react';

export function NotificationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/notifications');
      setItems(res.data.notifications || []);
    } catch (e) { setErr(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const markAll = async () => {
    await api.post('/notifications/read-all');
    await load();
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Notifications</h1>
          <p className="text-ink/60 mt-1">Little updates from your people.</p>
        </div>
        <button onClick={markAll} className="btn-secondary"><CheckCheck size={16} /> Mark all read</button>
      </div>
      {err && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{err}</div>}
      <div className="space-y-3">
        {items.length === 0 && (
          <div className="card p-10 text-center text-ink/60">
            <Bell className="mx-auto mb-3 text-lavender-dark" />
            No notifications yet.
          </div>
        )}
        {items.map((n) => (
          <div key={n.id} className={`card p-4 flex gap-3 ${!n.readAt ? 'border-lavender/40 bg-lavender-bg/30' : ''}`}>
            <div className="w-10 h-10 rounded-2xl bg-lavender-light text-lavender-dark flex items-center justify-center shrink-0"><Bell size={18} /></div>
            <div className="min-w-0">
              <div className="font-bold">{n.title}</div>
              <div className="text-sm text-ink/70">{n.message}</div>
              <div className="text-xs text-ink/45 mt-1">{new Date(n.createdAt).toLocaleString()}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
