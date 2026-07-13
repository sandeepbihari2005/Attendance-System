import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { AnimatedProgressCircle } from '../components/AnimatedProgressCircle';
import {
  BookOpen,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle,
  X,
  Sparkles,
  ChevronRight,
  TrendingUp,
  Percent
} from 'lucide-react';

export const SubjectsPage: React.FC = () => {
  const [subjectsStats, setSubjectsStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [targetAttendance, setTargetAttendance] = useState(75.0);

  // Form states for new subject
  const [newSubject, setNewSubject] = useState({
    name: '',
    code: '',
    credit_hours: '3',
    is_lab: false,
  });

  const fetchSubjectsData = async () => {
    try {
      const summary = await api.getDashboardSummary();
      setSubjectsStats(summary.subjects_stats);
      setTargetAttendance(summary.target_attendance);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjectsData();
  }, []);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.name) return;
    try {
      setLoading(true);
      await api.createSubject({
        name: newSubject.name,
        code: newSubject.code || null,
        credit_hours: parseInt(newSubject.credit_hours) || 3,
        is_lab: newSubject.is_lab,
      });
      setShowAddModal(false);
      // Reset form
      setNewSubject({
        name: '',
        code: '',
        credit_hours: '3',
        is_lab: false,
      });
      await fetchSubjectsData();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleDeleteSubject = async (subjectId: number) => {
    if (!window.confirm('Delete this subject? This will delete all its schedule slots and attendance logs!')) return;
    try {
      setLoading(true);
      await api.deleteSubject(subjectId);
      await fetchSubjectsData();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="glass-card p-6 h-16 shimmer-bg" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="glass-card p-6 h-60 shimmer-bg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 select-none">
      {/* HEADER CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Subject-Wise Attendance</h3>
          <p className="text-xs text-slate-400">View individual subject analytics, target statuses, safe bunk meters, and log registers.</p>
        </div>
        
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary text-xs flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Subject
        </button>
      </div>

      {/* SUBJECTS ITERATION GRID */}
      {subjectsStats.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center py-20 text-slate-400 border border-slate-200/50 dark:border-slate-850">
          <BookOpen className="w-12 h-12 stroke-1 text-slate-500 mb-2" />
          <p className="text-sm font-semibold">No subjects created yet.</p>
          <p className="text-xs text-slate-500 mt-1">Get started by creating your first subject to schedule timetable classes.</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary text-xs flex items-center gap-2 mt-6"
          >
            <Plus className="w-4 h-4" /> Add Subject
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {subjectsStats.map((stat) => {
            const isSafe = stat.percentage >= targetAttendance;
            const progressColor = isSafe ? 'emerald' : 'red';
            
            return (
              <div
                key={stat.subject_id}
                className="glass-card p-6 border border-slate-200/50 dark:border-slate-850 relative group flex flex-col justify-between"
              >
                {/* Delete Button */}
                <button
                  onClick={() => handleDeleteSubject(stat.subject_id)}
                  className="absolute top-4 right-4 p-2 opacity-0 group-hover:opacity-100 bg-red-500/5 hover:bg-red-500/10 rounded-xl text-slate-500 hover:text-red-500 transition-all duration-200"
                  title="Delete Subject"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <div className="flex flex-col sm:flex-row items-center gap-6">
                  {/* Gauge */}
                  <div className="shrink-0">
                    <AnimatedProgressCircle percentage={stat.percentage} size={110} color={progressColor} label="current" />
                  </div>

                  {/* Core Info */}
                  <div className="flex-1 space-y-3 text-center sm:text-left min-w-0">
                    <div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <h4 className="text-base font-bold truncate text-slate-850 dark:text-slate-100">
                          {stat.name}
                        </h4>
                        {stat.is_lab && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[9px] font-bold">
                            Lab
                          </span>
                        )}
                      </div>
                      {stat.code && (
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                          Code: {stat.code} • Credit Hours: {stat.credit_hours}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap justify-center sm:justify-start gap-4 text-xs font-semibold text-slate-400">
                      <div>Held: <span className="text-slate-700 dark:text-slate-200">{stat.total_classes}</span></div>
                      <div>Present: <span className="text-emerald-500">{stat.present}</span></div>
                      <div>Absent: <span className="text-red-500">{stat.absent}</span></div>
                    </div>

                    <div className="flex items-center justify-center sm:justify-start gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                      {isSafe ? (
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Safe Target Met
                        </span>
                      ) : (
                        <span className="text-red-400 bg-red-500/10 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 animate-pulse" /> Below Threshold
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sub calculations bar */}
                <div className="border-t border-slate-200/50 dark:border-slate-800/60 pt-4 mt-6 grid grid-cols-2 gap-4 text-center">
                  <div className="bg-slate-950/20 p-2.5 rounded-xl border border-slate-200/40 dark:border-slate-800/40">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Safe Bunks</span>
                    <span className={`text-base font-extrabold block mt-0.5 ${stat.safe_bunks > 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {stat.safe_bunks}
                    </span>
                  </div>
                  
                  <div className="bg-slate-950/20 p-2.5 rounded-xl border border-slate-200/40 dark:border-slate-800/40">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Required Classes</span>
                    <span className={`text-base font-extrabold block mt-0.5 ${stat.classes_needed > 0 ? 'text-red-400 animate-pulse' : 'text-slate-400'}`}>
                      {stat.classes_needed}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD SUBJECT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md glass-card p-6 border border-slate-800 bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-5">
              <h4 className="text-sm font-bold flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-indigo-400" />
                <span>Create New Subject</span>
              </h4>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-350"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubject} className="space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject Name *</label>
                <input
                  type="text"
                  required
                  value={newSubject.name}
                  onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                  placeholder="e.g. Mathematics-IV"
                  className="glass-input text-xs w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Course Code</label>
                  <input
                    type="text"
                    value={newSubject.code}
                    onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })}
                    placeholder="e.g. MATH-401"
                    className="glass-input text-xs w-full"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Credit Hours</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={newSubject.credit_hours}
                    onChange={(e) => setNewSubject({ ...newSubject, credit_hours: e.target.value })}
                    className="glass-input text-xs w-full"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="subject-is-lab"
                  checked={newSubject.is_lab}
                  onChange={(e) => setNewSubject({ ...newSubject, is_lab: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-indigo-500/20"
                />
                <label htmlFor="subject-is-lab" className="text-xs font-semibold text-slate-350 cursor-pointer">
                  Is this a Practical / Lab class?
                </label>
              </div>

              <button
                type="submit"
                disabled={!newSubject.name}
                className="w-full btn-primary text-xs py-3 flex items-center justify-center gap-1.5"
              >
                Create Subject Registry
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
