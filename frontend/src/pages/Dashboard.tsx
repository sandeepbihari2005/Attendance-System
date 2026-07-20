import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { StatsCard } from '../components/StatsCard';
import { AnimatedProgressCircle } from '../components/AnimatedProgressCircle';
import {
  Award,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Play,
  Calendar,
  Sparkles,
  RefreshCw,
  Info
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  ReferenceLine
} from 'recharts';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [whatIfLoading, setWhatIfLoading] = useState(false);
  const [whatIfMode, setWhatIfMode] = useState<'none' | 'bunk_tomorrow' | 'bunk_next_week' | 'attend_next_week'>('none');
  const [simulatedSummary, setSimulatedSummary] = useState<any>(null);

  const fetchDashboardData = async () => {
    try {
      const data = await api.getDashboardSummary();
      setSummary(data);
      setSimulatedSummary(null);
      setWhatIfMode('none');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleLogQuickAttendance = async (subjectId: number, period: number, status: string, isLab: boolean) => {
    try {
      setLoading(true);
      await api.logAttendance({
        subject_id: subjectId,
        date: new Date().toISOString().split('T')[0],
        status,
        period_number: period,
        is_lab: isLab,
      });
      await fetchDashboardData();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleWhatIfSimulate = async (mode: 'none' | 'bunk_tomorrow' | 'bunk_next_week' | 'attend_next_week') => {
    setWhatIfMode(mode);
    if (mode === 'none') {
      setSimulatedSummary(null);
      return;
    }
    setWhatIfLoading(true);
    try {
      const res = await api.simulateWhatIf({
        bunk_tomorrow: mode === 'bunk_tomorrow',
        bunk_next_week: mode === 'bunk_next_week',
        attend_every_class_next_week: mode === 'attend_next_week',
      });
      setSimulatedSummary(res);
    } catch (err) {
      console.error(err);
    } finally {
      setWhatIfLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-card p-6 h-36 shimmer-bg" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-6 h-80 shimmer-bg md:col-span-2" />
          <div className="glass-card p-6 h-80 shimmer-bg" />
        </div>
      </div>
    );
  }

  // Calculate stats display color
  const percentageColor = summary.overall_percentage >= summary.target_attendance ? 'emerald' : 'red';
  
  // Custom tooltips for graphs
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-card p-3 border border-slate-800 bg-slate-900 text-xs">
          <p className="font-bold text-slate-300 mb-1">{label}</p>
          <p className="text-indigo-400 font-semibold">Attendance: {payload[0].value}%</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      {/* MOTIVATIONAL BANNER */}
      <div className="glass-card p-6 flex flex-col md:flex-row items-center justify-between gap-6 border-l-4 border-indigo-500 bg-gradient-to-r from-indigo-500/5 to-transparent">
        <div className="space-y-1.5 text-center md:text-left">
          <h3 className="text-lg font-bold flex items-center justify-center md:justify-start gap-2">
            Welcome back to GIET Attendance System! <Sparkles className="w-4 h-4 text-yellow-400 animate-spin-slow" />
          </h3>
          <p className="text-xs text-slate-400">
            {summary.overall_percentage >= summary.target_attendance
              ? `You are currently above your target by ${(summary.overall_percentage - summary.target_attendance).toFixed(1)}%. You can safely bunk ${summary.safe_bunks} classes.`
              : `You need to attend ${summary.classes_needed} consecutive classes to recover your attendance to ${summary.target_attendance}%.`}
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/attendance" className="btn-primary text-xs flex items-center gap-1.5">
            Log Attendance <CheckCircle className="w-4 h-4" />
          </Link>
          <Link to="/advisor" className="btn-secondary text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-800">
            Ask AI Advisor <Sparkles className="w-4 h-4 text-indigo-400" />
          </Link>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatsCard
          title="Overall Attendance"
          value={`${summary.overall_percentage}%`}
          subtext={`Target Goal: ${summary.target_attendance}%`}
          icon={Award}
          color={percentageColor}
          progress={summary.overall_percentage}
        />
        <StatsCard
          title="Safe Bunks Remaining"
          value={summary.safe_bunks}
          subtext={summary.safe_bunks > 0 ? "Safe to skip next classes!" : "Bunking is discouraged"}
          icon={CheckCircle}
          color={summary.safe_bunks > 2 ? 'emerald' : summary.safe_bunks > 0 ? 'orange' : 'red'}
        />
        <StatsCard
          title="Attendance Streak"
          value={`${summary.streak} classes`}
          subtext="Consecutive presents logged"
          icon={Sparkles}
          color="indigo"
        />
        <StatsCard
          title="Classes Needed"
          value={summary.classes_needed}
          subtext={summary.classes_needed > 0 ? "Consecutive lectures to attend" : "Goal target achieved"}
          icon={AlertTriangle}
          color={summary.classes_needed > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* CHARTS & WHAT-IF GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Weekly Trend Chart */}
        <div className="glass-card p-6 md:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-3 mb-4">
            <div>
              <h4 className="text-sm font-bold">Attendance Trend</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">Daily record trajectory for the past 7 days</p>
            </div>
            <button
              onClick={fetchDashboardData}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
          
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.recent_trend}>
                <defs>
                  <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.05)" />
                <XAxis dataKey="display_date" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="percentage" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorTrend)" connectNulls />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Circular gauge & quick facts */}
        <div className="glass-card p-6 flex flex-col items-center justify-between">
          <h4 className="text-sm font-bold w-full text-left border-b border-slate-200/50 dark:border-slate-800/50 pb-3 mb-4">
            Goal Summary
          </h4>
          <div className="my-2">
            <AnimatedProgressCircle percentage={summary.overall_percentage} size={150} color={percentageColor} label="overall" />
          </div>
          <div className="w-full space-y-2 mt-4 text-xs font-semibold text-slate-400">
            <div className="flex justify-between">
              <span>Total Classes:</span>
              <span className="text-slate-800 dark:text-slate-200">{summary.total_classes}</span>
            </div>
            <div className="flex justify-between">
              <span>Present:</span>
              <span className="text-emerald-500">{summary.present}</span>
            </div>
            <div className="flex justify-between">
              <span>Absent:</span>
              <span className="text-red-500">{summary.absent}</span>
            </div>
            {summary.cancelled > 0 && (
              <div className="flex justify-between">
                <span>Cancelled:</span>
                <span className="text-slate-400">{summary.cancelled}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TODAY'S CLASSES & WHAT-IF SIMULATOR */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Schedule with Inline Actions */}
        <div className="glass-card p-6 md:col-span-2">
          <h4 className="text-sm font-bold border-b border-slate-200/50 dark:border-slate-800/50 pb-3 mb-4 flex items-center justify-between">
            <span>Today's Classes & Log Quick-Attendance</span>
            <span className="text-[10px] text-slate-400">Date: {new Date().toLocaleDateString()}</span>
          </h4>
          
          {summary.today_attendance.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <Calendar className="w-8 h-8 stroke-1 text-slate-500 mb-2" />
              <p className="text-xs">No classes scheduled for today.</p>
              <p className="text-[10px] text-slate-500 mt-1">Configure your timetable in the Timetable Tab.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {summary.today_attendance.map((slot: any) => (
                <div
                  key={slot.slot_id}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border border-slate-200/50 dark:border-slate-800/60 bg-slate-950/20 hover:border-slate-850 transition-all gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-850 dark:text-slate-100">
                        {slot.subject_name}
                      </span>
                      {slot.subject_code && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-850 text-slate-500 text-[10px] font-mono">
                          {slot.subject_code}
                        </span>
                      )}
                      {slot.is_lab && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold">
                          Lab
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 flex items-center gap-1">
                      <span>Period {slot.period_number}</span>
                      {slot.start_time && <span>• {slot.start_time} - {slot.end_time}</span>}
                      {slot.room_number && <span>• Room {slot.room_number}</span>}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md mr-2 ${
                      slot.status === 'Present'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : slot.status === 'Absent'
                        ? 'bg-red-500/10 text-red-400'
                        : slot.status === 'Cancelled'
                        ? 'bg-slate-500/10 text-slate-400'
                        : slot.status === 'Holiday'
                        ? 'bg-orange-500/10 text-orange-400'
                        : 'bg-slate-200 dark:bg-slate-800/40 text-slate-400'
                    }`}>
                      {slot.status}
                    </span>

                    <button
                      onClick={() => handleLogQuickAttendance(slot.subject_id, slot.period_number, 'Present', slot.is_lab)}
                      className="p-2 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white rounded-lg transition-all duration-200 border border-emerald-500/20"
                      title="Mark Present"
                    >
                      <CheckCircle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleLogQuickAttendance(slot.subject_id, slot.period_number, 'Absent', slot.is_lab)}
                      className="p-2 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-lg transition-all duration-200 border border-red-500/20"
                      title="Mark Absent"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* What-If Simulation Tool Panel */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-bold border-b border-slate-200/50 dark:border-slate-800/50 pb-3 mb-4 flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin-slow" />
              <span>What-If Sandbox Calculator</span>
            </h4>
            
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Simulate actions to forecast how they will affect your overall attendance before you make a decision.
            </p>

            <div className="space-y-2">
              <button
                onClick={() => handleWhatIfSimulate(whatIfMode === 'bunk_tomorrow' ? 'none' : 'bunk_tomorrow')}
                className={`w-full text-left p-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all duration-200 ${
                  whatIfMode === 'bunk_tomorrow'
                    ? 'border-indigo-500 bg-indigo-500/10 text-slate-200'
                    : 'border-slate-200/60 dark:border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>What if I bunk tomorrow's classes?</span>
                <Play className="w-3 h-3" />
              </button>

              <button
                onClick={() => handleWhatIfSimulate(whatIfMode === 'bunk_next_week' ? 'none' : 'bunk_next_week')}
                className={`w-full text-left p-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all duration-200 ${
                  whatIfMode === 'bunk_next_week'
                    ? 'border-orange-500 bg-orange-500/10 text-slate-200'
                    : 'border-slate-200/60 dark:border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>What if I bunk every class next week?</span>
                <Play className="w-3 h-3" />
              </button>

              <button
                onClick={() => handleWhatIfSimulate(whatIfMode === 'attend_next_week' ? 'none' : 'attend_next_week')}
                className={`w-full text-left p-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all duration-200 ${
                  whatIfMode === 'attend_next_week'
                    ? 'border-emerald-500 bg-emerald-500/10 text-slate-200'
                    : 'border-slate-200/60 dark:border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>What if I attend all classes next week?</span>
                <Play className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Simulated Outputs */}
          {whatIfMode !== 'none' && (
            <div className="border-t border-slate-200/50 dark:border-slate-800/50 pt-4 mt-6 space-y-3">
              {whatIfLoading ? (
                <div className="flex items-center justify-center py-4">
                  <div className="w-5 h-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                </div>
              ) : (
                simulatedSummary && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center bg-slate-950/50 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Simulated Overall</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400 line-through">{simulatedSummary.current_overall_percentage}%</span>
                        <span className={`text-sm font-extrabold ${
                          simulatedSummary.simulated_overall_percentage >= summary.target_attendance ? 'text-emerald-400' : 'text-red-400'
                        }`}>
                          {simulatedSummary.simulated_overall_percentage}%
                        </span>
                      </div>
                    </div>

                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                      {simulatedSummary.subjects.map((sub: any) => (
                        <div key={sub.subject_id} className="flex justify-between items-center text-[10px] text-slate-400">
                          <span className="truncate max-w-[120px]">{sub.name}</span>
                          <span className={`${
                            sub.simulated_percentage >= summary.target_attendance ? 'text-emerald-500' : 'text-red-500'
                          } font-bold`}>
                            {sub.simulated_percentage}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
