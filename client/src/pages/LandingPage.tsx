import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, CalendarHeart, Sticker, Sparkles, Users, ArrowRight } from 'lucide-react';

const features = [
  { icon: Users, title: 'Friend Rooms', desc: 'Create cozy rooms for your favorite people and stay connected.', color: 'bg-lavender-light' },
  { icon: CalendarHeart, title: 'Mood Calendar', desc: 'Rate your days with cute emojis and heartfelt notes.', color: 'bg-blush' },
  { icon: Heart, title: 'Friendship Jar', desc: 'Save little memories and pull out a surprise whenever you need it.', color: 'bg-lavender-light' },
  { icon: Sticker, title: 'Custom Stickers', desc: 'Make your own mood stickers that feel exactly like you.', color: 'bg-blush' },
];

export function LandingPage() {
  return (
    <div className="min-h-screen gradient-hero text-ink overflow-x-hidden">
      <header className="max-w-7xl mx-auto px-5 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white shadow-card flex items-center justify-center text-2xl">🐱</div>
          <span className="font-extrabold text-2xl text-lavender-dark">Moodly</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="font-semibold text-lavender-dark px-4 py-2 hover:bg-white/60 rounded-full">Log in</Link>
          <Link to="/register" className="btn-primary !py-2.5">Get Started</Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 pt-8 md:pt-16 pb-20">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 bg-white/80 border border-lavender-light rounded-full px-4 py-2 text-sm font-semibold text-lavender-dark mb-5 shadow-sm">
              <Sparkles size={16} /> a cozy social space for real feelings
            </div>
            <h1 className="text-5xl md:text-6xl font-extrabold leading-tight text-ink">
              A little space for your <span className="text-lavender-dark">favorite people.</span> 💜
            </h1>
            <p className="mt-5 text-lg text-ink/70 max-w-xl">
              Moodly is where friendships feel soft and seen. Track moods, keep memories, share cute stickers, and grow your streak together.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/register" className="btn-primary text-lg px-7">Get Started <ArrowRight size={18} /></Link>
              <Link to="/login" className="btn-secondary text-lg px-7">I have an account</Link>
            </div>
            <div className="mt-8 flex items-center gap-4 text-sm text-ink/60">
              <div className="flex -space-x-2">
                {['🧸','🌸','✨','🐱'].map((e,i)=>(<div key={i} className="w-9 h-9 rounded-full bg-white border-2 border-lavender-light flex items-center justify-center">{e}</div>))}
              </div>
              <span>Made for memories, moods & tiny moments.</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.1 }} className="relative">
            <div className="card p-6 md:p-8 bg-white/90 backdrop-blur">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="text-sm text-ink/50 font-semibold">Today's mood room</p>
                  <h3 className="text-2xl font-extrabold">Sunshine Squad ☀️</h3>
                </div>
                <div className="bg-lavender-light text-lavender-dark px-3 py-1 rounded-full text-sm font-bold">🔥 7 day streak</div>
              </div>
              <div className="grid grid-cols-5 gap-2 mb-6">
                {['😭','😔','😐','😁','🥳'].map((m, i) => (
                  <div key={m} className={`rounded-2xl py-4 text-center text-2xl ${i===4 ? 'bg-lavender-light ring-2 ring-lavender scale-105' : 'bg-lavender-bg'}`}>{m}</div>
                ))}
              </div>
              <div className="bg-lavender-bg rounded-2xl p-4 border border-lavender-light">
                <p className="text-sm font-bold text-lavender-dark mb-1">Memory Jar 🫙</p>
                <p className="text-ink/70 text-sm">“We laughed so hard at lunch today that we cried. Best day.”</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-ink/50">saved by @mimi • Apr 12</span>
                  <span className="text-xs font-bold text-lavender-dark">open jar →</span>
                </div>
              </div>
            </div>
            <div className="absolute -top-4 -right-2 md:-right-6 bg-white card px-4 py-3 rotate-6">
              <div className="text-sm font-bold">new sticker!</div>
              <div className="text-2xl">🥔✨</div>
            </div>
            <div className="absolute -bottom-3 -left-2 md:-left-6 bg-white card px-4 py-3 -rotate-6">
              <div className="text-sm font-bold text-lavender-dark">surprise memory 💌</div>
            </div>
          </motion.div>
        </div>

        <section className="mt-24">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-extrabold">Everything your friendships need</h2>
            <p className="text-ink/65 mt-3">Cute on the outside, thoughtful on the inside.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card p-6 hover:-translate-y-1 transition-transform">
                  <div className={`w-12 h-12 ${f.color} rounded-2xl flex items-center justify-center text-lavender-dark mb-4`}><Icon size={22} /></div>
                  <h3 className="font-extrabold text-lg mb-2">{f.title}</h3>
                  <p className="text-sm text-ink/65 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-24 card p-8 md:p-10 bg-gradient-to-r from-lavender-light/70 to-blush/60 border-none">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h2 className="text-3xl font-extrabold">Ready to make a tiny home for your people?</h2>
              <p className="text-ink/70 mt-2">Start a room, invite your friends, and save your first memory today.</p>
            </div>
            <Link to="/register" className="btn-primary text-lg px-8 shrink-0">Create my Moodly</Link>
          </div>
        </section>
      </main>

      <footer className="px-5 py-8 text-center text-sm text-ink/50">
        <p>🐱 Moodly — A little space for your favorite people. 💜</p>
      </footer>
    </div>
  );
}
