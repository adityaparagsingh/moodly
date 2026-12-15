import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Home, Users, DoorOpen, Bell, SmilePlus, BookHeart, LogOut, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/Avatar';

const nav = [
  { to: '/app', label: 'Dashboard', icon: Home, end: true },
  { to: '/app/rooms', label: 'Rooms', icon: DoorOpen },
  { to: '/app/friends', label: 'Friends', icon: Users },
  { to: '/app/chat', label: 'Chat', icon: Heart },
  { to: '/app/memories', label: 'Friendship Jar', icon: BookHeart },
  { to: '/app/stickers', label: 'My Stickers', icon: SmilePlus },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/profile', label: 'Profile', icon: Sparkles },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-lavender-bg text-ink">
      <div className="md:flex">
        <aside className="hidden md:flex md:w-72 md:flex-col md:fixed md:inset-y-0 bg-white/90 border-r border-lavender-light p-5">
          <div className="flex items-center gap-3 px-2 mb-8">
            <div className="w-11 h-11 rounded-2xl bg-lavender-light flex items-center justify-center text-2xl">🐱</div>
            <div>
              <div className="font-extrabold text-xl text-lavender-dark">Moodly</div>
              <div className="text-xs text-ink/50">your favorite people space</div>
            </div>
          </div>
          <nav className="space-y-1 flex-1">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold transition ${isActive ? 'bg-lavender-light text-lavender-dark' : 'text-ink/70 hover:bg-lavender-bg'}`
                  }
                >
                  <Icon size={20} />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
          <div className="mt-6 p-4 rounded-2xl bg-lavender-bg border border-lavender-light">
            <div className="flex items-center gap-3">
              <Avatar name={user?.displayName || user?.username || 'U'} src={user?.avatarUrl} size={42} />
              <div className="min-w-0">
                <div className="font-bold truncate">{user?.displayName || user?.fullName}</div>
                <div className="text-xs text-ink/50 truncate">@{user?.username}</div>
              </div>
            </div>
            <button onClick={handleLogout} className="mt-3 w-full flex items-center justify-center gap-2 text-sm font-semibold text-ink/60 hover:text-lavender-dark py-2">
              <LogOut size={16} /> Log out
            </button>
          </div>
        </aside>

        <main className="md:ml-72 flex-1 min-h-screen pb-24 md:pb-8">
          <div className="md:hidden sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-lavender-light px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🐱</span>
              <span className="font-extrabold text-lavender-dark text-lg">Moodly</span>
            </div>
            <button onClick={handleLogout} className="text-ink/60 p-2"><LogOut size={18} /></button>
          </div>
          <div className="p-4 md:p-8 max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div key={location.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-lavender-light px-2 py-2 grid grid-cols-5 gap-1 z-30">
        {nav.filter((n) => ['Dashboard','Rooms','Friends','Chat','Profile'].includes(n.label)).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `flex flex-col items-center gap-1 py-2 rounded-xl text-[11px] font-semibold ${isActive ? 'text-lavender-dark bg-lavender-light/70' : 'text-ink/55'}`}>
              <Icon size={20} />
              <span className="truncate w-full text-center">{item.label === 'Friendship Jar' ? 'Jar' : item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
