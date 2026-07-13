import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import {
  CalendarDays,
  CheckCircle,
  XCircle,
  AlertOctagon,
  Calendar,
  Sparkles,
  HelpCircle
} from 'lucide-react';

export const AttendancePage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [timetableSlots, setTimetableSlots] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchAttendanceData = async (dateStr: string) => {
    setLoading(true);
    try {
      const d = new Date(dateStr);
      const weekday = d.getDay(); // 0: Sun, 1: Mon, 6: Sat
      // Adjust weekday to Mon=0, Sat=5, Sun=6
      const adjWeekday = weekday === 0 ? 6 : weekday - 1;

      const [timetable, allSubjects, loggedRecords] = await Promise.all([
        api.getTimetable(),
        api.getSubjects(),
        api.getAttendanceRecords(dateStr, dateStr),
      ]);

      setSubjects(allSubjects);
      setAttendanceRecords(loggedRecords);

      // Filter timetable slots for the selected date's weekday
      if (adjWeekday <= 5) {
        const slotsForDay = timetable
          .filter((slot: any) => slot.day_of_week === adjWeekday)
          .sort((a: any, b: any) => a.period_number - b.period_number);
        setTimetableSlots(slotsForDay);
      } else {
        setTimetableSlots([]); // Sunday
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceData(selectedDate);
  }, [selectedDate]);

  const handleLogStatus = async (subjectId: number, period: number, status: string, isLab: boolean) => {
    setSubmitting(true);
    try {
      await api.logAttendance({
        subject_id: subjectId,
        date: selectedDate,
        status,
        period_number: period,
        is_lab: isLab,
      });
      // Refresh logged records
      const logs = await api.getAttendanceRecords(selectedDate, selectedDate);
      setAttendanceRecords(logs);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const getSlotStatus = (subjectId: number, period: number) => {
    const rec = attendanceRecords.find(
      (r) => r.subject_id === subjectId && r.period_number === period
    );
    return rec ? rec.status : 'Unmarked';
  };

  const displayDateText = () => {
    const d = new Date(selectedDate);
    return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  return (
    <div className="space-y-8 select-none">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Daily Attendance Tracker</h3>
          <p className="text-xs text-slate-400">Log class statuses day-by-day. Select a date to track scheduled periods.</p>
        </div>
        
        {/* DATE PICKER CONTAINER */}
        <div className="flex items-center gap-2.5 glass-card px-4 py-2 border border-slate-200/50 dark:border-slate-800 bg-slate-950/20 rounded-xl">
          <Calendar className="w-4 h-4 text-indigo-400" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-transparent text-xs font-semibold outline-none border-none text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>

      {/* DATE LOG WORKSPACE */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
        <div className="border-b border-slate-200/50 dark:border-slate-800 pb-3 mb-6 flex justify-between items-center">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {displayDateText()}
          </h4>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            {timetableSlots.length} Class(es) Scheduled
          </span>
        </div>

        {loading ? (
          <div className="space-y-4 py-6">
            {[1, 2].map((i) => (
              <div key={i} className="h-20 w-full rounded-xl shimmer-bg" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {timetableSlots.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <CalendarDays className="w-10 h-10 stroke-1 text-slate-500 mb-2" />
                <p className="text-xs font-semibold">No scheduled lectures for this day.</p>
                <p className="text-[10px] text-slate-500 mt-1">If this is a holiday or Sunday, enjoy your break! 🛌</p>
              </div>
            ) : (
              timetableSlots.map((slot) => {
                const currentStatus = getSlotStatus(slot.subject_id, slot.period_number);
                
                return (
                  <div
                    key={slot.id}
                    className="flex flex-col md:flex-row md:items-center justify-between p-4.5 rounded-xl border border-slate-200/50 dark:border-slate-800/80 bg-slate-950/10 hover:border-slate-800/40 transition-all gap-4"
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
                      <p className="text-xs text-slate-400">
                        Period {slot.period_number} • {slot.start_time} - {slot.end_time} {slot.room_number ? `• Room ${slot.room_number}` : ''}
                      </p>
                    </div>

                    {/* STATUS SWITCH ACTION BOX */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleLogStatus(slot.subject_id, slot.period_number, 'Present', slot.is_lab)}
                        disabled={submitting}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
                          currentStatus === 'Present'
                            ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/10'
                            : 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Present
                      </button>

                      <button
                        onClick={() => handleLogStatus(slot.subject_id, slot.period_number, 'Absent', slot.is_lab)}
                        disabled={submitting}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
                          currentStatus === 'Absent'
                            ? 'bg-red-500 text-white shadow-md shadow-red-500/10'
                            : 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" /> Absent
                      </button>

                      <button
                        onClick={() => handleLogStatus(slot.subject_id, slot.period_number, 'Cancelled', slot.is_lab)}
                        disabled={submitting}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
                          currentStatus === 'Cancelled'
                            ? 'bg-slate-500 text-white shadow-md shadow-slate-500/10'
                            : 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <AlertOctagon className="w-3.5 h-3.5" /> Cancelled
                      </button>

                      <button
                        onClick={() => handleLogStatus(slot.subject_id, slot.period_number, 'Holiday', slot.is_lab)}
                        disabled={submitting}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 ${
                          currentStatus === 'Holiday'
                            ? 'bg-orange-500 text-white shadow-md shadow-orange-500/10'
                            : 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <CalendarDays className="w-3.5 h-3.5" /> Holiday
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* QUICK INSTRUCTIONS */}
      <div className="glass-card p-5 border border-slate-200/50 dark:border-slate-850 flex items-start gap-3 bg-indigo-500/5">
        <Sparkles className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h5 className="text-xs font-bold">Calculation Insights</h5>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            Marking a class as <strong>Cancelled</strong> or <strong>Holiday</strong> automatically excludes that period from both present and total class counts in calculations. 
            Only <strong>Present</strong> and <strong>Absent</strong> affect your attendance percentage directly.
          </p>
        </div>
      </div>
    </div>
  );
};
