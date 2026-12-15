import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export function JoinRoomPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [room, setRoom] = useState<any>(null);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        // need auth for this endpoint in our implementation; if not logged in we'll show login CTA
        if (!user) return;
        const res = await api.get(`/rooms/join/${token}/info`);
        setRoom(res.data.room);
      } catch (e) {
        setError(getErrorMessage(e));
      }
    })();
  }, [token, user]);

  const join = async () => {
    if (!token) return;
    setJoining(true); setError('');
    try {
      const res = await api.post(`/rooms/join/${token}`);
      navigate(`/app/rooms/${res.data.roomId}`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally { setJoining(false); }
  };

  if (loading) return <div className="min-h-screen gradient-hero flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-5">
      <div className="card w-full max-w-md p-8 text-center">
        <div className="text-5xl mb-3">💌</div>
        <h1 className="text-2xl font-extrabold mb-2">You're invited to a Moodly room</h1>
        {!user ? (
          <>
            <p className="text-ink/60 mb-6">Log in or create an account to join this room.</p>
            <div className="flex gap-3 justify-center">
              <Link to="/login" state={{ from: `/join/${token}` }} className="btn-secondary">Log in</Link>
              <Link to="/register" className="btn-primary">Sign up</Link>
            </div>
          </>
        ) : (
          <>
            {room ? (
              <>
                <p className="text-ink/70 mb-1"><span className="text-2xl mr-2">{room.emoji}</span><span className="font-bold">{room.name}</span></p>
                <p className="text-sm text-ink/55 mb-6">{room.description || 'A cozy space for favorite people.'}</p>
                {error && <div className="mb-4 rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{error}</div>}
                <button onClick={join} disabled={joining} className="btn-primary w-full">{joining ? 'Joining...' : 'Join room'}</button>
              </>
            ) : error ? (
              <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{error}</div>
            ) : (
              <p className="text-ink/60">Loading invite...</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
