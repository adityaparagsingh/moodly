import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { api, getErrorMessage } from '@/lib/api';
import { Avatar } from '@/components/Avatar';
import { Modal } from '@/components/Modal';
import { LoadingScreen } from '@/components/Loading';
import { useAuth } from '@/context/AuthContext';
import { ChevronLeft, ChevronRight, Copy, Sparkles, Heart, Trash2, Plus } from 'lucide-react';

const MOODS = [
  { value: 1, emoji: '😭', label: 'Very Bad' },
  { value: 2, emoji: '😔', label: 'Bad' },
  { value: 3, emoji: '😐', label: 'Neutral' },
  { value: 4, emoji: '😁', label: 'Good' },
  { value: 5, emoji: '🥳', label: 'Amazing' },
];

export function RoomDetailPage() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const [room, setRoom] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [invite, setInvite] = useState<any>(null);
  const [ratings, setRatings] = useState<any[]>([]);
  const [memories, setMemories] = useState<any[]>([]);
  const [stickers, setStickers] = useState<any[]>([]);
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  // rating form
  const [targetUserId, setTargetUserId] = useState('');
  const [moodValue, setMoodValue] = useState(3);
  const [note, setNote] = useState('');
  const [customStickerId, setCustomStickerId] = useState<string>('');
  const [saveAsMemory, setSaveAsMemory] = useState(false);
  const [saving, setSaving] = useState(false);

  // jar
  const [randomMemory, setRandomMemory] = useState<any>(null);
  const [jarOpen, setJarOpen] = useState(false);

  const [streak, setStreak] = useState<any>(null);

  const loadRoom = async () => {
    if (!roomId) return;
    const res = await api.get(`/rooms/${roomId}`);
    setRoom(res.data.room);
    setMembers(res.data.members || []);
    setInvite(res.data.invite);
  };
  const loadRatings = async () => {
    if (!roomId) return;
    const res = await api.get(`/ratings/room/${roomId}`, { params: { month } });
    setRatings(res.data.ratings || []);
  };
  const loadMemories = async () => {
    if (!roomId) return;
    const res = await api.get(`/memories/room/${roomId}`);
    setMemories(res.data.memories || []);
  };
  const loadStickers = async () => {
    if (!roomId) return;
    try {
      const [mine, roomStickers] = await Promise.all([api.get('/stickers/mine'), api.get(`/stickers/room/${roomId}`)]);
      const merged = [...(mine.data.stickers || []), ...(roomStickers.data.stickers || [])];
      const dedup = Array.from(new Map(merged.map((s: any) => [s.id, s])).values());
      setStickers(dedup);
    } catch {
      // ignore
    }
  };

  const loadStreak = async () => {
    if (!roomId) return;
    try { const res = await api.get(`/streaks/room/${roomId}/me`); setStreak(res.data.streak); } catch {}
  };
  const loadAll = async () => {
    setLoading(true); setErr('');
    try {
      await Promise.all([loadRoom(), loadRatings(), loadMemories(), loadStickers(), loadStreak()]);
    } catch (e) { setErr(getErrorMessage(e)); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadAll(); /* eslint-disable-next-line */ }, [roomId]);
  useEffect(() => { loadRatings().catch(() => {}); /* eslint-disable-next-line */ }, [month]);

  const days = useMemo(() => {
    const start = dayjs(month + '-01');
    const startDay = start.day(); // 0 sun
    const total = start.daysInMonth();
    const cells: Array<{ date: string | null; day?: number }> = [];
    for (let i = 0; i < startDay; i++) cells.push({ date: null });
    for (let d = 1; d <= total; d++) {
      const date = start.date(d).format('YYYY-MM-DD');
      cells.push({ date, day: d });
    }
    return cells;
  }, [month]);

  const ratingsByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const r of ratings) {
      map[r.date] = map[r.date] || [];
      map[r.date].push(r);
    }
    return map;
  }, [ratings]);

  const openDate = (date: string) => {
    setSelectedDate(date);
    setTargetUserId(members.find((m) => m.user.id !== user?.id)?.user.id || members[0]?.user.id || '');
    setMoodValue(3);
    setNote('');
    setCustomStickerId('');
    setSaveAsMemory(false);
    setMsg('');
    setErr('');
  };

  const submitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId || !selectedDate || !targetUserId) return;
    setSaving(true); setErr('');
    try {
      await api.post(`/ratings/room/${roomId}`, {
        targetUserId,
        date: selectedDate,
        moodValue,
        note,
        customStickerId: customStickerId || null,
        saveAsMemory,
      });
      setMsg('Mood saved! 💜');
      await Promise.all([loadRatings(), loadMemories(), loadStreak()]);
      setSelectedDate(null);
    } catch (e) { setErr(getErrorMessage(e)); }
    finally { setSaving(false); }
  };

  const copyInvite = async () => {
    if (!invite?.url) return;
    await navigator.clipboard.writeText(invite.url);
    setMsg('Invite link copied!');
    setTimeout(() => setMsg(''), 2000);
  };

  const pickRandom = async () => {
    if (!roomId) return;
    try {
      const res = await api.get(`/memories/room/${roomId}/random`);
      setRandomMemory(res.data.memory);
      setJarOpen(true);
    } catch (e) { setErr(getErrorMessage(e)); }
  };

  const deleteMemory = async (id: string) => {
    if (!confirm('Remove this memory?')) return;
    await api.delete(`/memories/${id}`);
    await loadMemories();
  };

  const selectedMood = MOODS.find((m) => m.value === moodValue) || MOODS[2];

  if (loading) return <LoadingScreen />;
  if (!room) return <div className="card p-6">Room not found.</div>;

  return (
    <div className="space-y-6">
      <div className="card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-lavender-light flex items-center justify-center text-4xl">{room.emoji || '💜'}</div>
          <div>
            <p className="text-sm font-semibold text-lavender-dark">Room</p>
            <h1 className="text-3xl font-extrabold">{room.name}</h1>
            <p className="text-ink/60">{room.description || 'A cozy space for your favorite people.'}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {invite?.url && <button onClick={copyInvite} className="btn-secondary"><Copy size={16} /> Copy invite link</button>}
          <button onClick={pickRandom} className="btn-primary"><Sparkles size={16} /> Surprise memory</button>
          <Link to={`/app/rooms/${roomId}/history`} className="btn-secondary">History</Link>
        </div>
      </div>

      {msg && <div className="rounded-2xl bg-green-50 text-green-700 px-4 py-3 text-sm">{msg}</div>}
      {err && <div className="rounded-2xl bg-red-50 text-red-600 px-4 py-3 text-sm">{err}</div>}

      <div className="grid xl:grid-cols-3 gap-6">
        <section className="card p-6 xl:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-extrabold">Mood Calendar</h2>
              <p className="text-sm text-ink/55">Tap a day to add how someone made you feel.</p>
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 rounded-full hover:bg-lavender-light" onClick={() => setMonth(dayjs(month + '-01').subtract(1, 'month').format('YYYY-MM'))}><ChevronLeft size={18} /></button>
              <div className="font-bold min-w-[140px] text-center">{dayjs(month + '-01').format('MMMM YYYY')}</div>
              <button className="p-2 rounded-full hover:bg-lavender-light" onClick={() => setMonth(dayjs(month + '-01').add(1, 'month').format('YYYY-MM'))}><ChevronRight size={18} /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-ink/45 mb-2">
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {days.map((cell, i) => {
              const dayRatings = cell.date ? (ratingsByDate[cell.date] || []) : [];
              const last = dayRatings[0];
              const isToday = cell.date === dayjs().format('YYYY-MM-DD');
              return (
                <button
                  key={i}
                  disabled={!cell.date}
                  onClick={() => cell.date && openDate(cell.date)}
                  className={`min-h-[84px] rounded-2xl border p-2 text-left transition ${cell.date ? 'bg-white hover:bg-lavender-bg border-lavender-light' : 'bg-transparent border-transparent'} ${isToday ? 'ring-2 ring-lavender' : ''}`}
                >
                  {cell.day && <>
                    <div className="text-xs font-bold text-ink/50">{cell.day}</div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {last && <span className="text-xl">{last.moodEmoji}</span>}
                      {dayRatings.length > 1 && <span className="text-[10px] font-bold text-lavender-dark bg-lavender-light px-1.5 py-0.5 rounded-full">+{dayRatings.length - 1}</span>}
                    </div>
                  </>}
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-extrabold mb-3">Your streak 🔥</h2>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-lavender-bg rounded-2xl p-3"><div className="text-2xl font-extrabold text-lavender-dark">{streak?.currentStreak ?? 0}</div><div className="text-[11px] text-ink/55 font-semibold">Current</div></div>
              <div className="bg-lavender-bg rounded-2xl p-3"><div className="text-2xl font-extrabold text-lavender-dark">{streak?.longestStreak ?? 0}</div><div className="text-[11px] text-ink/55 font-semibold">Longest</div></div>
              <div className="bg-lavender-bg rounded-2xl p-3"><div className="text-2xl font-extrabold text-lavender-dark">{streak?.totalActiveDays ?? 0}</div><div className="text-[11px] text-ink/55 font-semibold">Total days</div></div>
            </div>
            <p className="text-xs text-ink/50 mt-3">Streak counts once per day when you add a mood in this room.</p>
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-extrabold mb-3">Members</h2>
            <div className="space-y-3">
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-3">
                  <Avatar name={m.user.displayName} src={m.user.avatarUrl} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{m.user.displayName}</div>
                    <div className="text-xs text-ink/45">@{m.user.username}</div>
                  </div>
                  <span className="text-[11px] font-bold text-lavender-dark bg-lavender-light px-2 py-1 rounded-full">{m.role}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-extrabold">Friendship Jar 🫙</h2>
              <span className="text-xs font-bold text-ink/45">{memories.length} memories</span>
            </div>
            <div className="bg-gradient-to-b from-lavender-light/60 to-blush/40 rounded-3xl p-5 border border-lavender-light text-center">
              <div className="text-5xl mb-2">🫙</div>
              <p className="text-sm text-ink/65 mb-4">Tiny moments, saved forever.</p>
              <button onClick={pickRandom} className="btn-secondary !py-2 text-sm"><Sparkles size={14} /> Surprise me with a memory!</button>
            </div>
            <div className="mt-4 space-y-2 max-h-[280px] overflow-auto pr-1">
              {memories.slice(0, 6).map((m) => (
                <div key={m.id} className="p-3 rounded-2xl bg-lavender-bg/70 border border-lavender-light/60">
                  <div className="flex items-start gap-2">
                    <span>{m.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold truncate">{m.title || 'A sweet memory'}</div>
                      <p className="text-xs text-ink/65 line-clamp-2">{m.description}</p>
                      <div className="text-[11px] text-ink/45 mt-1">{m.memoryDate} • @{m.author?.username}</div>
                    </div>
                    {(m.author?.id === user?.id || room.myRole === 'owner') && (
                      <button onClick={() => deleteMemory(m.id)} className="text-ink/30 hover:text-red-500"><Trash2 size={14} /></button>
                    )}
                  </div>
                </div>
              ))}
              {memories.length === 0 && <p className="text-sm text-ink/55">No memories yet. Save one when you add a rating.</p>}
            </div>
          </div>
        </section>
      </div>

      <section className="card p-6">
        <h2 className="text-xl font-extrabold mb-4">Recent ratings</h2>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {ratings.slice(0, 9).map((r) => (
            <div key={r.id} className="p-4 rounded-2xl bg-lavender-bg/60 border border-lavender-light/60">
              <div className="flex items-center gap-3">
                <div className="text-3xl">{r.moodEmoji}</div>
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{r.author?.displayName} → {r.targetUser?.displayName}</div>
                  <div className="text-xs text-ink/50">{r.date}</div>
                </div>
              </div>
              {r.note && <p className="text-sm text-ink/70 mt-2 line-clamp-3">{r.note}</p>}
              {r.stickerSnapshot?.name && <div className="mt-2 text-xs font-semibold text-lavender-dark">Sticker: {r.stickerSnapshot.emoji} {r.stickerSnapshot.name}</div>}
            </div>
          ))}
          {ratings.length === 0 && <p className="text-sm text-ink/55">No ratings this month yet. Pick a date on the calendar!</p>}
        </div>
      </section>

      <Modal open={!!selectedDate} onClose={() => setSelectedDate(null)} title={`How did it feel? (${selectedDate})`} wide>
        <form onSubmit={submitRating} className="space-y-5">
          <div>
            <label className="label">Who are you rating?</label>
            <div className="grid sm:grid-cols-2 gap-2">
              {members.map((m) => (
                <button type="button" key={m.user.id} onClick={() => setTargetUserId(m.user.id)} className={`flex items-center gap-3 p-3 rounded-2xl border text-left ${targetUserId === m.user.id ? 'border-lavender bg-lavender-light/50' : 'border-lavender-light bg-white'}`}>
                  <Avatar name={m.user.displayName} src={m.user.avatarUrl} size={36} />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{m.user.displayName}</div>
                    <div className="text-xs text-ink/45">@{m.user.username}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Mood</label>
            <div className="bg-lavender-bg rounded-2xl p-5 border border-lavender-light">
              <div className="text-center mb-4">
                <div className="text-6xl mb-2 transition-transform">{selectedMood.emoji}</div>
                <div className="font-extrabold text-lavender-dark">{selectedMood.label}</div>
              </div>
              <input type="range" min={1} max={5} step={1} value={moodValue} onChange={(e) => setMoodValue(Number(e.target.value))} className="w-full accent-[#7652A8]" />
              <div className="flex justify-between mt-3 text-2xl">
                {MOODS.map((m) => <button type="button" key={m.value} onClick={() => setMoodValue(m.value)} className={`transition ${moodValue === m.value ? 'scale-125' : 'opacity-50'}`}>{m.emoji}</button>)}
              </div>
            </div>
          </div>

          <div>
            <label className="label">Add a custom sticker (optional)</label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setCustomStickerId('')} className={`px-3 py-2 rounded-full text-sm border ${!customStickerId ? 'bg-lavender-light border-lavender text-lavender-dark font-bold' : 'border-lavender-light'}`}>None</button>
              {stickers.slice(0, 10).map((s) => (
                <button type="button" key={s.id} onClick={() => setCustomStickerId(s.id)} className={`px-3 py-2 rounded-full text-sm border ${customStickerId === s.id ? 'bg-lavender-light border-lavender text-lavender-dark font-bold' : 'border-lavender-light bg-white'}`}>
                  {s.emoji || '🖼️'} {s.name}
                </button>
              ))}
              {stickers.length === 0 && <span className="text-sm text-ink/50">No stickers yet — create some on the Stickers page.</span>}
            </div>
          </div>

          <div>
            <label className="label">Tell us what happened today...</label>
            <textarea className="input min-h-[120px]" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write a little note..." />
            <div className="text-xs text-ink/45 mt-1 text-right">{note.length}/1000</div>
          </div>

          <label className="flex items-center gap-3 p-3 rounded-2xl bg-blush/30 border border-blush cursor-pointer">
            <input type="checkbox" checked={saveAsMemory} onChange={(e) => setSaveAsMemory(e.target.checked)} className="accent-[#7652A8] w-4 h-4" />
            <span className="text-sm font-semibold">Save this as a Friendship Jar memory 🫙</span>
          </label>

          <button className="btn-primary w-full" disabled={saving || !targetUserId}>{saving ? 'Saving...' : 'Save mood'}</button>
        </form>
      </Modal>

      <Modal open={jarOpen} onClose={() => setJarOpen(false)} title="A memory from the jar 🫙">
        {randomMemory ? (
          <div className="space-y-3">
            <div className="text-5xl text-center">{randomMemory.emoji || '💜'}</div>
            <h4 className="text-xl font-extrabold text-center">{randomMemory.title || 'A sweet memory'}</h4>
            <p className="text-ink/75 whitespace-pre-wrap bg-lavender-bg p-4 rounded-2xl">{randomMemory.description}</p>
            <div className="flex items-center justify-between text-sm text-ink/55">
              <span>by @{randomMemory.author?.username}</span>
              <span>{randomMemory.memoryDate}</span>
            </div>
            <button onClick={pickRandom} className="btn-secondary w-full"><Sparkles size={16} /> Pick another memory</button>
          </div>
        ) : (
          <p className="text-ink/60">No memories in this jar yet. Save a rating note as a memory to get started.</p>
        )}
      </Modal>
    </div>
  );
}
