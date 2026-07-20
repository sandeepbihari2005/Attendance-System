import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  CheckSquare,
  BookOpen,
  Palmtree,
  MessageSquareCode,
  LineChart,
  Settings,
  User,
  LogOut,
  Sun,
  Moon,
  Bell,
  Menu,
  X,
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { api } from '../utils/api';

export const Layout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    // Check if token exists
    const token = localStorage.getItem('giet_attendance_token');
    if (!token) {
      navigate('/login');
      return;
    }

    // Fetch user and generate notifications
    const bootstrap = async () => {
      try {
        const u = await api.getMe();
        setUser(u);
        
        // Apply dark mode settings
        const initialDark = localStorage.getItem('dark_mode') !== 'false';
        setDarkMode(initialDark);
        if (initialDark) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }

        // Apply theme color
        document.documentElement.style.setProperty('--primary', u.accent_color === 'emerald' ? '16, 185, 129' : '99, 102, 241');
        
        // Fetch dashboard stats to populate system notifications
        const summary = await api.getDashboardSummary();
        const alerts = [];
        
        if (summary.overall_percentage < u.target_attendance) {
          alerts.push({
            id: 1,
            type: 'danger',
            text: `Overall attendance (${summary.overall_percentage}%) is below your target (${u.target_attendance}%)!`,
          });
        }
        
        const lowSubjects = summary.subjects_stats.filter(
          (s: any) => s.percentage < u.target_attendance
        );
        if (lowSubjects.length > 0) {
          alerts.push({
            id: 2,
            type: 'warning',
            text: `${lowSubjects.length} subject(s) are in the danger zone. Prioritize attending these classes.`,
          });
        }
        
        if (summary.streak >= 3) {
          alerts.push({
            id: 3,
            type: 'success',
            text: `Amazing streak! You've attended ${summary.streak} classes in a row 🔥`,
          });
        }

        if (summary.safe_bunks > 0) {
          alerts.push({
            id: 4,
            type: 'info',
            text: `You have ${summary.safe_bunks} safe bunk(s) available overall. Plan wisely!`,
          });
        }
        
        setNotifications(alerts);
      } catch (err) {
        console.error('Bootstrap error', err);
        localStorage.removeItem('giet_attendance_token');
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, [navigate]);

  const toggleTheme = async () => {
    try {
      const nextDark = !darkMode;
      setDarkMode(nextDark);
      localStorage.setItem('dark_mode', String(nextDark));
      if (nextDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      // Sync setting with backend
      await api.updateProfile({ dark_mode: nextDark });
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('giet_attendance_token');
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Timetable', path: '/timetable', icon: CalendarDays },
    { label: 'Daily Logs', path: '/attendance', icon: CheckSquare },
    { label: 'Subjects', path: '/subjects', icon: BookOpen },
    { label: 'Holidays', path: '/holidays', icon: Palmtree },
    { label: 'Future Predictions', path: '/prediction', icon: Sparkles },
    { label: 'AI Advisor', path: '/advisor', icon: MessageSquareCode },
    { label: 'Analytics', path: '/analytics', icon: LineChart },
    { label: 'Profile', path: '/profile', icon: User },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-t-2 border-r-2 border-indigo-500 animate-spin" />
          <span className="text-slate-400 font-medium text-sm tracking-widest animate-pulse">
            LOADING GIET ATTENDANCE SYSTEM...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-grid-pattern">
      {/* SIDEBAR FOR DESKTOP */}
      <aside className="hidden md:flex flex-col w-64 border-r border-slate-200/50 dark:border-slate-800/50 bg-opacity-70 dark:bg-opacity-50 backdrop-blur-md sticky top-0 h-screen z-20"
        style={{ backgroundColor: 'var(--sidebar-bg)' }}>
        
        {/* LOGO */}
        <div className="p-6 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <span className="font-sans font-extrabold text-lg tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent">
            GIET <span className="text-indigo-500">Attendance</span>
          </span>
        </div>

        {/* NAVIGATION LINKS */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400 border-l-4 border-indigo-500'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* PROFILE CARD & LOGOUT */}
        <div className="p-4 border-t border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-slate-300 to-slate-100 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center font-bold text-slate-700 dark:text-slate-300 shrink-0">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate text-slate-800 dark:text-slate-200">
                {user?.full_name || 'My Profile'}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                {user?.email}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all duration-200 shrink-0"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER/NAVBAR */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-slate-200/50 dark:border-slate-800/50 backdrop-blur-md sticky top-0 z-30"
        style={{ backgroundColor: 'var(--navbar-bg)' }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="font-sans font-extrabold text-sm tracking-tight text-slate-900 dark:text-slate-100">
            GIET Attendance
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/40 rounded-lg"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* MOBILE MENU DRAWER */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm">
          <nav className="fixed top-0 bottom-0 left-0 w-64 bg-slate-900 p-6 flex flex-col justify-between border-r border-slate-800">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-white font-extrabold text-lg">GIET Attendance</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:bg-slate-800 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1">
                {navItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-indigo-500/10 text-indigo-400 border-l-4 border-indigo-500'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-5" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-xl text-sm font-medium transition-all duration-200"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </nav>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* DESKTOP TOP BAR */}
        <header className="hidden md:flex items-center justify-between px-8 py-4 border-b border-slate-200/50 dark:border-slate-800/50 sticky top-0 z-10 backdrop-blur-md"
          style={{ backgroundColor: 'var(--navbar-bg)' }}>
          <h2 className="text-xl font-bold font-sans tracking-tight text-slate-850 dark:text-slate-100">
            {navItems.find((n) => n.path === location.pathname)?.label || 'Overview'}
          </h2>
          
          <div className="flex items-center gap-4">
            {/* Dark Mode Trigger */}
            <button
              onClick={toggleTheme}
              className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/40 rounded-xl transition-all duration-200 border border-slate-200/40 dark:border-slate-800/30"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications System */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/40 rounded-xl transition-all duration-200 border border-slate-200/40 dark:border-slate-800/30 relative"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 glass-card p-4 z-30 space-y-3 max-h-96 overflow-y-auto">
                  <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">System Alerts</span>
                    {notifications.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-red-500/10 text-red-500 text-[10px] font-bold">
                        {notifications.length} Active
                      </span>
                    )}
                  </div>
                  
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No active system alerts.</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs leading-relaxed ${
                          n.type === 'danger'
                            ? 'bg-red-500/5 border-red-500/20 text-red-600 dark:text-red-400'
                            : n.type === 'warning'
                            ? 'bg-orange-500/5 border-orange-500/20 text-orange-600 dark:text-orange-400'
                            : n.type === 'success'
                            ? 'bg-green-500/5 border-green-500/20 text-green-600 dark:text-green-400'
                            : 'bg-indigo-500/5 border-indigo-500/20 text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{n.text}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT CONTAINER */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
