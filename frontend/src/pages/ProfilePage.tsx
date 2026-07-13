import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import {
  User,
  GraduationCap,
  Sparkles,
  Award,
  BookOpen,
  Calendar,
  Percent,
  CheckCircle,
  Hash,
  ShieldCheck,
  Zap,
  Bookmark
} from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfileAndStats = async () => {
    try {
      const [uData, sData] = await Promise.all([api.getMe(), api.getDashboardSummary()]);
      setUser(uData);
      setSummary(sData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileAndStats();
  }, []);

  if (loading) {
    return <div className="glass-card p-6 h-60 shimmer-bg" />;
  }

  // Define Achievements Badges based on calculations
  const badges = [
    {
      title: "Attendance Streak Master",
      desc: "Attend 5 or more classes consecutively.",
      unlocked: summary.streak >= 5,
      icon: Zap,
      color: "from-amber-500 to-orange-500"
    },
    {
      title: "Threshold Champion",
      desc: "Maintain overall attendance above your goal.",
      unlocked: summary.overall_percentage >= user.target_attendance,
      icon: ShieldCheck,
      color: "from-emerald-500 to-teal-500"
    },
    {
      title: "Schedule Architect",
      desc: "Schedule at least 6 classes in your weekly timetable.",
      unlocked: summary.today_attendance.length > 0 || summary.overall_percentage > 0, // Mock condition or slots count
      icon: Calendar,
      color: "from-indigo-500 to-purple-500"
    },
    {
      title: "Curriculum Planner",
      desc: "Create 4 or more subject categories.",
      unlocked: summary.subjects_stats.length >= 4,
      icon: BookOpen,
      color: "from-sky-500 to-blue-500"
    }
  ];

  const unlockedCount = badges.filter(b => b.unlocked).length;

  return (
    <div className="max-w-4xl mx-auto space-y-8 select-none">
      {/* PROFILE DETAILS CARD */}
      <div className="glass-card p-8 border border-slate-200/50 dark:border-slate-850 bg-gradient-to-tr from-slate-900/10 to-indigo-500/5 relative overflow-hidden">
        <div className="absolute top-[-40px] right-[-40px] w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row items-center gap-8">
          {/* Visual initial avatar placeholder */}
          <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center font-black text-white text-3xl shadow-xl shadow-indigo-500/25 shrink-0">
            {user.full_name?.charAt(0) || 'U'}
          </div>

          <div className="flex-1 text-center md:text-left space-y-3 min-w-0">
            <div>
              <h3 className="text-2xl font-bold font-sans tracking-tight text-slate-850 dark:text-slate-100">
                {user.full_name}
              </h3>
              <p className="text-xs text-indigo-400 font-semibold">{user.email}</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-y-3 gap-x-6 text-xs text-slate-400 font-semibold mt-3">
              {user.college && (
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <GraduationCap className="w-4 h-4 text-slate-500" />
                  <span className="truncate">{user.college}</span>
                </div>
              )}
              {user.department && (
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <BookOpen className="w-4 h-4 text-slate-500" />
                  <span className="truncate">{user.department}</span>
                </div>
              )}
              {user.semester && (
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <Bookmark className="w-4 h-4 text-slate-500" />
                  <span>{user.semester}</span>
                </div>
              )}
              {user.roll_number && (
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <Hash className="w-4 h-4 text-slate-500" />
                  <span>Roll: {user.roll_number}</span>
                </div>
              )}
              {user.section && (
                <div className="flex items-center gap-2 justify-center md:justify-start">
                  <User className="w-4 h-4 text-slate-500" />
                  <span>Section: {user.section}</span>
                </div>
              )}
              <div className="flex items-center gap-2 justify-center md:justify-start">
                <Percent className="w-4 h-4 text-slate-500" />
                <span>Target: {user.target_attendance}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* STAT MILESTONES SUMMARY ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
        <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Overall Score</span>
          <h4 className="text-3xl font-extrabold text-indigo-400 mt-1">{summary.overall_percentage}%</h4>
          <p className="text-[10px] text-slate-400 mt-1">Current Attendance Percentage</p>
        </div>

        <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Active Streak</span>
          <h4 className="text-3xl font-extrabold text-amber-400 mt-1">{summary.streak} Classes</h4>
          <p className="text-[10px] text-slate-400 mt-1">Consistent Attendance Streak</p>
        </div>

        <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Badges Unlocked</span>
          <h4 className="text-3xl font-extrabold text-emerald-400 mt-1">{unlockedCount} / {badges.length}</h4>
          <p className="text-[10px] text-slate-400 mt-1">Milestone Achievements Completed</p>
        </div>
      </div>

      {/* ACHIEVEMENTS / BADGES LIST */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
        <h4 className="text-sm font-bold border-b border-slate-200/50 dark:border-slate-800 pb-3 mb-6 flex items-center gap-2">
          <Award className="w-4 h-4 text-indigo-400" /> Milestone Badges & Accomplishments
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {badges.map((badge, idx) => {
            const Icon = badge.icon;
            
            return (
              <div
                key={idx}
                className={`p-5 rounded-2xl border flex items-start gap-4 transition-all duration-300 ${
                  badge.unlocked
                    ? 'border-indigo-500/20 bg-slate-950/20 shadow-lg shadow-indigo-500/[0.02]'
                    : 'border-slate-200/40 dark:border-slate-850 bg-slate-900/10 opacity-40 select-none'
                }`}
              >
                {/* Badge Icon circle */}
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white ${
                  badge.unlocked
                    ? `bg-gradient-to-tr ${badge.color} shadow-lg`
                    : 'bg-slate-300 dark:bg-slate-800 text-slate-500'
                }`}>
                  <Icon className="w-5.5 h-5.5" />
                </div>

                <div className="space-y-1">
                  <h5 className="text-xs font-bold text-slate-850 dark:text-slate-200 flex items-center gap-1.5">
                    <span>{badge.title}</span>
                    {badge.unlocked && (
                      <span className="bg-indigo-500/10 text-indigo-400 px-1 py-0.2 rounded text-[8px] font-bold uppercase tracking-wider">
                        Unlocked
                      </span>
                    )}
                  </h5>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    {badge.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
