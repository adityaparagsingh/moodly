import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';
import { LoadingScreen } from '@/components/Loading';
import { Send } from 'lucide-react';
import { io, Socket } from 'socket.io-client';

export function ChatPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('user') || '';
  const [conversations, setConversations] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [other, setOther] = useState<any>(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = async () => {
    const res = await api.get('/chat/conversations');
    setConversations(res.data.conversations || []);
  };

  const loadMessages = async (uid: string) => {
    if (!uid) { setMessages([]); setOther(null); return; }
    const res = await api.get(`/chat/${uid}/messages`);
    setMessages(res.data.messages || []);
    setOther(res.data.user || null);
  };

  useEffect(() => {
    (async () => {
      try { await loadConversations(); } catch (e) { setErr(getErrorMessage(e)); }
      finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    loadMessages(selectedId).catch((e) => setErr(getErrorMessage(e)));
  }, [selectedId]);

  useEffect(() => {
    if (!user?.id) return;
    const base = (import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5001/api`).replace(/\/api$/, '');
    const socket = io(base, { withCredentials: true, auth: { userId: user.id } });
    socket.emit('join-user', user.id);
    socket.on('chat:message', (msg: any) => {
      if (msg.from === selectedId || msg.to === selectedId || msg.from === user.id || msg.to === user.id) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        loadConversations().catch(() => {});
      }
    });
    socketRef.current = socket;
    return () => { socket.disconnect(); };
  }, [user?.id, selectedId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !selectedId) return;
    const value = text.trim();
    setText('');
    try {
      const res = await api.post(`/chat/${selectedId}/messages`, { text: value });
      setMessages((prev) => (prev.some((m) => m.id === res.data.message.id) ? prev : [...prev, res.data.message]));
      loadConversations().catch(() => {});
    } catch (e) { setErr(getErrorMessage(e)); }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Chat</h1>
        <p className="text-ink/60 mt-1">Send cute messages to your friends. 💜</p>
      </div>
      {err && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{err}</div>}

      <div className="grid lg:grid-cols-3 gap-5 min-h-[65vh]">
        <div className="card p-4 lg:col-span-1">
          <h2 className="font-extrabold mb-3">Conversations</h2>
          <div className="space-y-2">
            {conversations.length === 0 && <p className="text-sm text-ink/55">No friends yet. Add friends to start chatting.</p>}
            {conversations.map((c: any) => (
              <button key={c.user.id} onClick={() => setSearchParams({ user: c.user.id })}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left transition ${selectedId === c.user.id ? 'bg-lavender-light/70' : 'hover:bg-lavender-bg'}`}>
                <Avatar name={c.user.displayName || c.user.username} src={c.user.avatarUrl} />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm truncate">{c.user.displayName || c.user.fullName}</div>
                  <div className="text-xs text-ink/50 truncate">{c.lastMessage?.text || `@${c.user.username}`}</div>
                </div>
                {c.unreadCount > 0 && <span className="text-[11px] font-bold bg-lavender-dark text-white px-2 py-0.5 rounded-full">{c.unreadCount}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="card p-4 lg:col-span-2 flex flex-col min-h-[60vh]">
          {!selectedId ? (
            <div className="flex-1 flex items-center justify-center text-center text-ink/55">
              <div>
                <div className="text-5xl mb-3">💬</div>
                <p className="font-semibold">Pick a friend to start chatting</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 pb-3 border-b border-lavender-light mb-3">
                <Avatar name={other?.displayName || other?.username || 'Friend'} src={other?.avatarUrl} />
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold">{other?.displayName || 'Chat'}</div>
                  <div className="text-xs text-ink/50">@{other?.username}</div>
                </div>
                {other?.username && <Link to={`/app/u/${other.username}`} className="btn-secondary !py-2 !px-4 text-sm">View profile</Link>}
              </div>

              <div className="flex-1 overflow-auto space-y-3 pr-1">
                {messages.map((m) => {
                  const mine = m.from === user?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm ${mine ? 'bg-lavender-dark text-white rounded-br-md' : 'bg-lavender-light/70 text-ink rounded-bl-md'}`}>
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        <div className={`text-[10px] mt-1 ${mine ? 'text-white/70' : 'text-ink/45'}`}>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={send} className="mt-4 flex gap-2">
                <input className="input flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a cute message..." maxLength={2000} />
                <button className="btn-primary !px-4" disabled={!text.trim()}><Send size={18} /></button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
