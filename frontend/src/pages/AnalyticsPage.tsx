import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import {
  Award,
  Sparkles,
  TrendingDown,
  TrendingUp,
  LineChart,
  Calendar,
  AlertTriangle,
  Info
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';

export const AnalyticsPage: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      // Get dashboard details for charts
      const s = await api.getDashboardSummary();
      setSummary(s);

      // Get full history of past 120 days to plot the heatmap density grid
      const today = new Date();
      const startDate = new Date();
      startDate.setDate(today.getDate() - 112); // 16 weeks exactly (16 * 7 = 112 days)
      const logs = await api.getAttendanceRecords(
        startDate.toISOString().split('T')[0],
        today.toISOString().split('T')[0]
      );
      setAttendanceLogs(logs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  // Compute Heatmap Data: past 16 weeks (16 columns, 7 rows per col: Sun-Sat)
  const generateHeatmapGrid = () => {
    const today = new Date();
    const gridData = [];
    
    // We want 16 weeks. Start date is 16 weeks ago, aligned to Sunday
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 112);
    // Align to Sunday
    const startDay = startDate.getDay();
    startDate.setDate(startDate.getDate() - startDay);

    // Populate dates
    for (let w = 0; w < 17; w++) {
      const weekDates = [];
      for (let d = 0; d < 7; d++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + w * 7 + d);
        
        const dateStr = currentDate.toISOString().split('T')[0];
        
        // Find logs for this date
        const dayLogs = attendanceLogs.filter((l) => l.date === dateStr);
        
        let status = 'empty'; // empty, present, mixed, absent, break
        if (dayLogs.length > 0) {
          const presents = dayLogs.filter((l) => l.status === 'Present').length;
          const absents = dayLogs.filter((l) => l.status === 'Absent').length;
          const holidays = dayLogs.filter((l) => l.status === 'Holiday').length;
          
          if (presents > 0 && absents === 0) {
            status = 'present';
          } else if (absents > 0 && presents === 0) {
            status = 'absent';
          } else if (presents > 0 && absents > 0) {
            status = 'mixed';
          } else if (holidays > 0) {
            status = 'break';
          } else {
            status = 'cancelled';
          }
        }

        weekDates.push({
          date: dateStr,
          dayLabel: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d],
          status,
          count: dayLogs.length
        });
      }
      gridData.push(weekDates);
    }
    return gridData;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="glass-card p-6 h-16 shimmer-bg" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-6 h-80 shimmer-bg md:col-span-2" />
          <div className="glass-card p-6 h-80 shimmer-bg" />
        </div>
      </div>
    );
  }

  // Identify Best & Worst Subjects
  const sortedSubjects = [...summary.subjects_stats].sort((a, b) => b.percentage - a.percentage);
  const bestSubject = sortedSubjects[0];
  const worstSubject = sortedSubjects[sortedSubjects.length - 1];

  const heatmapGrid = generateHeatmapGrid();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-8 select-none">
      {/* KPI ANALYTICS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* BEST SUBJECT */}
        {bestSubject && (
          <div className="glass-card p-6 border-l-4 border-emerald-500 bg-gradient-to-r from-emerald-500/5 to-transparent flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Best Performing Course
              </span>
              <h4 className="text-lg font-bold text-slate-850 dark:text-slate-100 mt-1 truncate max-w-[160px]">{bestSubject.name}</h4>
              <p className="text-xs text-slate-400">Attendance: <strong className="text-emerald-400">{bestSubject.percentage}%</strong></p>
            </div>
            <div className="p-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
              <Award className="w-5 h-5" />
            </div>
          </div>
        )}

        {/* WORST SUBJECT */}
        {worstSubject && (
          <div className="glass-card p-6 border-l-4 border-red-500 bg-gradient-to-r from-red-500/5 to-transparent flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-red-400" /> Lowest Performing Course
              </span>
              <h4 className="text-lg font-bold text-slate-850 dark:text-slate-100 mt-1 truncate max-w-[160px]">{worstSubject.name}</h4>
              <p className="text-xs text-slate-400">Attendance: <strong className="text-red-400">{worstSubject.percentage}%</strong></p>
            </div>
            <div className="p-2.5 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
        )}

        {/* STREAK WIDGET */}
        <div className="glass-card p-6 border-l-4 border-indigo-500 bg-gradient-to-r from-indigo-500/5 to-transparent flex items-start justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-pulse" /> Consistency Milestone
            </span>
            <h4 className="text-lg font-bold text-slate-850 dark:text-slate-100 mt-1">{summary.streak} Classes Streak</h4>
            <p className="text-xs text-slate-400">Keep attending consecutive periods!</p>
          </div>
          <div className="p-2.5 rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
            <LineChart className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* COMPARATIVE SUBJECTS CHART */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
        <h4 className="text-sm font-bold border-b border-slate-200/50 dark:border-slate-800 pb-3 mb-6">
          Course Comparison Report
        </h4>
        
        {summary.subjects_stats.length === 0 ? (
          <p className="text-xs text-slate-400 py-10 text-center">Define subjects to display visual comparison metrics.</p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.subjects_stats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.05)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <ReferenceLine y={summary.target_attendance} stroke="#ef4444" strokeDasharray="4 4" label={{ value: `Goal Target (${summary.target_attendance}%)`, fill: '#ef4444', fontSize: 9, position: 'top' }} />
                <Bar dataKey="percentage" name="Attendance Percentage (%)" fill="#6366f1" radius={[8, 8, 0, 0]} maxBarSize={45} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* GIT-STYLE ATTENDANCE HEATMAP */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
        <div className="border-b border-slate-200/50 dark:border-slate-800 pb-3 mb-6 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
          <div>
            <h4 className="text-sm font-bold">Attendance Heatmap Dashboard</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">密度图: visual log grid for the past 16 weeks</p>
          </div>
          
          {/* Legend */}
          <div className="flex items-center gap-3 text-[9px] font-bold text-slate-400 uppercase">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-slate-200 dark:bg-slate-850 rounded" /> Empty</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-emerald-500 rounded" /> Present</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-red-500 rounded" /> Absent</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-orange-500 rounded" /> Holiday</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-sky-500 rounded" /> Cancelled</span>
          </div>
        </div>

        <div className="flex gap-2.5 items-start overflow-x-auto pb-2">
          {/* Y Axis day labels */}
          <div className="flex flex-col gap-2.5 pt-6 text-[9px] font-bold text-slate-500 select-none">
            {dayNames.map((d, i) => (
              <span key={i} className="h-2.5 leading-none">{d}</span>
            ))}
          </div>

          {/* Grid columns */}
          <div className="flex gap-2 shrink-0">
            {heatmapGrid.map((week, weekIdx) => (
              <div key={weekIdx} className="flex flex-col gap-2">
                {/* Optional month label for first column of week */}
                <span className="h-4 text-[9px] font-bold text-slate-500 select-none truncate w-5 leading-none">
                  {new Date(week[0].date).getDate() <= 7 ? new Date(week[0].date).toLocaleString(undefined, { month: 'short' }) : ''}
                </span>
                
                {week.map((day, dayIdx) => {
                  let colorClass = 'bg-slate-200 dark:bg-slate-850/60';
                  if (day.status === 'present') colorClass = 'bg-emerald-500 shadow-md shadow-emerald-500/25';
                  if (day.status === 'absent') colorClass = 'bg-red-500 shadow-md shadow-red-500/25';
                  if (day.status === 'mixed') colorClass = 'bg-yellow-500 shadow-md shadow-yellow-500/25';
                  if (day.status === 'break') colorClass = 'bg-orange-500 shadow-md shadow-orange-500/25';
                  if (day.status === 'cancelled') colorClass = 'bg-sky-500 shadow-md shadow-sky-500/25';
                  
                  return (
                    <div
                      key={dayIdx}
                      className={`w-3.5 h-3.5 rounded-sm hover:scale-125 transition-transform duration-200 cursor-help ${colorClass}`}
                      title={`${new Date(day.date).toLocaleDateString()}: ${day.count} classes logged (${day.status})`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Heatmap summary insight */}
        <p className="text-[10px] text-slate-500 leading-relaxed mt-5 flex items-start gap-1">
          <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
          <span>This heatmap collects records dynamically from daily logs. A darker green card represents days with perfect presence. Empty nodes represent weekends, vacations, or dates without timetabled classes.</span>
        </p>
      </div>
    </div>
  );
};
