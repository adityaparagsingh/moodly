import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, getErrorMessage } from '@/lib/api';
import { Avatar } from '@/components/Avatar';
import { LoadingScreen } from '@/components/Loading';
import { MessageCircle, Users } from 'lucide-react';

export function UserProfilePage() {
  const { username } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/users/${username}/profile`);
        setData(res.data);
      } catch (e) { setErr(getErrorMessage(e)); }
      finally { setLoading(false); }
    })();
  }, [username]);

  if (loading) return <LoadingScreen />;
  if (err) return <div className="card p-6 text-red-600">{err}</div>;
  if (!data?.user) return <div className="card p-6">User not found.</div>;

  const u = data.user;
  const friends = data.friends || [];

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="card p-6 md:p-8">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <Avatar name={u.displayName || u.username} src={u.avatarUrl} size={96} />
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-3xl font-extrabold">{u.displayName || u.fullName}</h1>
            <p className="text-ink/55">@{u.username}</p>
            {u.bio && <p className="mt-3 text-ink/75">{u.bio}</p>}
            <div className="mt-4 flex flex-wrap gap-3 justify-center sm:justify-start">
              <div className="bg-lavender-light text-lavender-dark px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2">
                <Users size={16} /> {data.friendsCount} friends
              </div>
              <Link to={`/app/chat?user=${u.id}`} className="btn-primary !py-2 !px-4 text-sm"><MessageCircle size={16} /> Message</Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="text-lg font-extrabold mb-4">About</h2>
          <div className="space-y-2 text-sm">
            <Info label="Favorite color" value={u.favoriteColor} />
            <Info label="Favorite music" value={u.favoriteMusic} />
            <Info label="Favorite food" value={u.favoriteFood} />
            <Info label="Favorite movie" value={u.favoriteMovie} />
            <Info label="Hobbies" value={(u.hobbies || []).join(', ')} />
            <Info label="Other interests" value={u.otherInterests} />
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-extrabold mb-4">Friends ({data.friendsCount})</h2>
          <div className="space-y-3">
            {friends.length === 0 && <p className="text-sm text-ink/55">No friends to show yet.</p>}
            {friends.map((f: any) => (
              <Link key={f.id} to={`/app/u/${f.username}`} className="flex items-center gap-3 p-2 rounded-2xl hover:bg-lavender-bg transition">
                <Avatar name={f.displayName || f.username} src={f.avatarUrl} size={36} />
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">{f.displayName || f.fullName}</div>
                  <div className="text-xs text-ink/45">@{f.username}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return <div><span className="font-semibold text-ink/60">{label}:</span> <span className="text-ink/80">{value}</span></div>;
}
