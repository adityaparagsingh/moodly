import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '@/lib/api';
import { Avatar } from '@/components/Avatar';
import { LoadingScreen } from '@/components/Loading';
import { UserPlus, Check, X, Trash2, Search } from 'lucide-react';

export function FriendsPage() {
  const [friends, setFriends] = useState<any[]>([]);
  const [incoming, setIncoming] = useState<any[]>([]);
  const [outgoing, setOutgoing] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const [fRes, rRes] = await Promise.all([api.get('/friends'), api.get('/friends/requests')]);
      setFriends(fRes.data.friends || []);
      setIncoming(rRes.data.incoming || []);
      setOutgoing(rRes.data.outgoing || []);
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    if (!q.trim()) return setResults([]);
    try {
      const res = await api.get('/friends/search', { params: { q } });
      setResults(res.data.users || []);
    } catch (e) { setErr(getErrorMessage(e)); }
  };

  const sendRequest = async (username: string) => {
    setErr(''); setMsg('');
    try {
      await api.post('/friends/request', { toUsername: username });
      setMsg(`Friend request sent to @${username} 💜`);
      await load();
    } catch (e) { setErr(getErrorMessage(e)); }
  };

  const accept = async (id: string) => { await api.post(`/friends/requests/${id}/accept`); await load(); };
  const reject = async (id: string) => { await api.post(`/friends/requests/${id}/reject`); await load(); };
  const cancel = async (id: string) => { await api.post(`/friends/requests/${id}/cancel`); await load(); };
  const removeFriend = async (id: string) => { if (!confirm('Remove this friend?')) return; await api.delete(`/friends/${id}`); await load(); };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Friends</h1>
        <p className="text-ink/60 mt-1">Find your people and keep them close.</p>
      </div>

      {msg && <div className="rounded-2xl bg-green-50 text-green-700 px-4 py-3 text-sm">{msg}</div>}
      {err && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{err}</div>}

      <section className="card p-6">
        <h2 className="text-lg font-extrabold mb-3">Find someone by username</h2>
        <form onSubmit={search} className="flex gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" />
            <input className="input pl-11" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search username or name..." />
          </div>
          <button className="btn-primary">Search</button>
        </form>
        {results.length > 0 && (
          <div className="mt-4 space-y-2">
            {results.map((u) => (
              <div key={u.id} className="flex items-center gap-3 p-3 rounded-2xl bg-lavender-bg">
                <Avatar name={u.displayName || u.username} src={u.avatarUrl} />
                <div className="flex-1 min-w-0">
                  <div className="font-bold truncate">{u.displayName || u.fullName}</div>
                  <div className="text-xs text-ink/50">@{u.username}</div>
                </div>
                <button onClick={() => sendRequest(u.username)} className="btn-secondary !py-2 !px-4 text-sm"><UserPlus size={16} /> Add</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card p-6">
          <h2 className="text-lg font-extrabold mb-4">Friend requests</h2>
          <div className="space-y-3">
            {incoming.length === 0 && <p className="text-sm text-ink/55">No incoming requests right now.</p>}
            {incoming.map((r) => (
              <div key={r.id} className="flex items-center gap-3 p-3 rounded-2xl bg-lavender-bg">
                <Avatar name={r.from.displayName || r.from.username} src={r.from.avatarUrl} />
                <div className="flex-1 min-w-0">
                  <div className="font-bold truncate">{r.from.displayName}</div>
                  <div className="text-xs text-ink/50">@{r.from.username}</div>
                </div>
                <button onClick={() => accept(r.id)} className="p-2 rounded-full bg-green-100 text-green-700"><Check size={16} /></button>
                <button onClick={() => reject(r.id)} className="p-2 rounded-full bg-red-100 text-red-600"><X size={16} /></button>
              </div>
            ))}
          </div>
          {outgoing.length > 0 && <div className="mt-5">
            <h3 className="text-sm font-bold text-ink/60 mb-2">Sent</h3>
            <div className="space-y-2">
              {outgoing.map((r) => (
                <div key={r.id} className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-lavender-light">
                  <Avatar name={r.to.displayName || r.to.username} src={r.to.avatarUrl} size={34} />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate">@{r.to.username}</div>
                  </div>
                  <button onClick={() => cancel(r.id)} className="text-xs font-bold text-ink/50 hover:text-red-500">Cancel</button>
                </div>
              ))}
            </div>
          </div>}
        </section>

        <section className="card p-6">
          <h2 className="text-lg font-extrabold mb-4">Your friends ({friends.length})</h2>
          <div className="space-y-3">
            {friends.length === 0 && <p className="text-sm text-ink/55">No friends yet. Search for a username to get started.</p>}
            {friends.map((f) => (
              <div key={f.id} className="flex items-center gap-3 p-3 rounded-2xl bg-lavender-bg">
                <Avatar name={f.displayName || f.username} src={f.avatarUrl} />
                <div className="flex-1 min-w-0">
                  <Link to={`/app/u/${f.username}`} className="font-bold truncate hover:text-lavender-dark block">{f.displayName}</Link>
                  <div className="text-xs text-ink/50">@{f.username}</div>
                </div>
                <Link to={`/app/chat?user=${f.id}`} className="text-xs font-bold text-lavender-dark bg-white px-3 py-2 rounded-full">Chat</Link>
                <button onClick={() => removeFriend(f.id)} className="p-2 rounded-full hover:bg-red-50 text-ink/40 hover:text-red-500" title="Remove friend"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
