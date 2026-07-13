import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import {
  Sparkles,
  Calendar,
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  Clock,
  BookOpen
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

export const PredictionPage: React.FC = () => {
  const [targetDate, setTargetDate] = useState<string>(
    new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().split('T')[0] // 30 days in future
  );
  const [prediction, setPrediction] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchPrediction = async (dateStr: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.predictFuture({ target_date: dateStr });
      setPrediction(res);
    } catch (err: any) {
      setError(err.message || 'Failed to simulate future date. Ensure date is in the future.');
      setPrediction(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrediction(targetDate);
  }, [targetDate]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-card p-3 border border-slate-800 bg-slate-900 text-xs">
          <p className="font-bold text-slate-350 mb-0.5">{label}</p>
          <p className="text-indigo-400 font-extrabold">Forecast: {payload[0].value}%</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 select-none">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Future Attendance Prediction</h3>
          <p className="text-xs text-slate-400">Select any future date to simulate attendance stats based on your scheduled timetable, holiday logs, and attendance patterns.</p>
        </div>
        
        {/* TARGET DATE SELECTOR */}
        <div className="flex items-center gap-2.5 glass-card px-4 py-2 border border-slate-200/50 dark:border-slate-800 bg-slate-950/20 rounded-xl">
          <Calendar className="w-4 h-4 text-indigo-400" />
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="bg-transparent text-xs font-semibold outline-none border-none text-slate-850 dark:text-slate-200"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3.5 rounded-xl font-semibold text-center">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-xl shimmer-bg" />
            ))}
          </div>
          <div className="h-80 w-full rounded-xl shimmer-bg" />
        </div>
      ) : (
        prediction && (
          <div className="space-y-8">
            {/* SCENARIOS DISPLAY GRID */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* BEST CASE */}
              <div className="glass-card p-6 border border-slate-200/40 dark:border-slate-850 hover:border-emerald-500/30 flex flex-col justify-between h-full bg-emerald-500/5">
                <div>
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md uppercase tracking-wider">Best Case Scenario</span>
                  <h4 className="text-3xl font-extrabold mt-4 font-sans tracking-tight">{prediction.scenario_best.percentage}%</h4>
                  <p className="text-xs text-slate-400 mt-2">Assumes you attend 100% of all future scheduled classes up to {new Date(targetDate).toLocaleDateString()}.</p>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold text-slate-500 mt-6 border-t border-slate-200/50 dark:border-slate-800/60 pt-4">
                  <span>Projected Log:</span>
                  <span className="text-slate-700 dark:text-slate-200">{prediction.scenario_best.present} / {prediction.scenario_best.total} classes</span>
                </div>
              </div>

              {/* AVERAGE CASE */}
              <div className="glass-card p-6 border border-slate-200/40 dark:border-slate-850 hover:border-indigo-500/30 flex flex-col justify-between h-full bg-indigo-500/5">
                <div>
                  <span className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md uppercase tracking-wider">Average Case Scenario</span>
                  <h4 className="text-3xl font-extrabold mt-4 font-sans tracking-tight">{prediction.scenario_average.percentage}%</h4>
                  <p className="text-xs text-slate-400 mt-2">Assumes you maintain your current average class attendance rate for all future scheduled lectures.</p>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold text-slate-500 mt-6 border-t border-slate-200/50 dark:border-slate-800/60 pt-4">
                  <span>Projected Log:</span>
                  <span className="text-slate-700 dark:text-slate-200">{prediction.scenario_average.present} / {prediction.scenario_average.total} classes</span>
                </div>
              </div>

              {/* WORST CASE */}
              <div className="glass-card p-6 border border-slate-200/40 dark:border-slate-850 hover:border-red-500/30 flex flex-col justify-between h-full bg-red-500/5">
                <div>
                  <span className="text-[10px] font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded-md uppercase tracking-wider">Worst Case Scenario</span>
                  <h4 className="text-3xl font-extrabold mt-4 font-sans tracking-tight">{prediction.scenario_worst.percentage}%</h4>
                  <p className="text-xs text-slate-400 mt-2">Assumes you bunk absolutely 100% of all future scheduled classes up to the target date.</p>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold text-slate-500 mt-6 border-t border-slate-200/50 dark:border-slate-800/60 pt-4">
                  <span>Projected Log:</span>
                  <span className="text-slate-700 dark:text-slate-200">{prediction.scenario_worst.present} / {prediction.scenario_worst.total} classes</span>
                </div>
              </div>
            </div>

            {/* PREDICTED TREND PLOT */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Trend Chart */}
              <div className="glass-card p-6 md:col-span-2 flex flex-col justify-between">
                <div className="border-b border-slate-200/50 dark:border-slate-800/80 pb-3 mb-4">
                  <h4 className="text-sm font-bold">Predicted Attendance Trajectory</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Forecast trend line from today up to target date (Average Case)</p>
                </div>
                
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={prediction.predicted_trend}>
                      <defs>
                        <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.05)" />
                      <XAxis dataKey="display_date" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="percentage" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorForecast)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Quick Simulator Insights */}
              <div className="glass-card p-6 flex flex-col justify-between">
                <h4 className="text-sm font-bold border-b border-slate-200/50 dark:border-slate-800/80 pb-3 mb-4 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span>Forecast Insights</span>
                </h4>
                
                <div className="space-y-4 my-auto">
                  <div className="p-3 bg-slate-950/20 border border-slate-250/40 dark:border-slate-850 rounded-xl flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Target Date</p>
                      <p className="text-xs text-slate-350 font-bold">{new Date(prediction.target_date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-950/20 border border-slate-250/40 dark:border-slate-850 rounded-xl flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Projected Safe Bunks</p>
                      <p className="text-xs text-slate-350 font-bold">You can bunk {prediction.safe_bunks} class(es) on average without dropping below threshold.</p>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-slate-500 leading-relaxed mt-4">
                  Note: Projections automatically parse weekends and exclude custom holiday schedules. Updates in the timetable slot schedules directly adjust forecasted outcomes.
                </p>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
};
