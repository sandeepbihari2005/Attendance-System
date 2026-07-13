import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import {
  Calendar,
  Plus,
  Trash2,
  Download,
  Upload,
  FileSpreadsheet,
  PlusCircle,
  X,
  Info
} from 'lucide-react';
import * as XLSX from 'xlsx';

export const TimetablePage: React.FC = () => {
  const [timetable, setTimetable] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');

  // Form states for new slot
  const [newSlot, setNewSlot] = useState({
    subject_id: '',
    day_of_week: '0', // 0 = Mon, 5 = Sat
    period_number: '1',
    start_time: '09:00',
    end_time: '10:00',
    room_number: '',
  });

  const fetchData = async () => {
    try {
      const [tData, sData] = await Promise.all([api.getTimetable(), api.getSubjects()]);
      setTimetable(tData);
      setSubjects(sData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlot.subject_id) return;
    try {
      setLoading(true);
      await api.createTimetableSlot({
        subject_id: parseInt(newSlot.subject_id),
        day_of_week: parseInt(newSlot.day_of_week),
        period_number: parseInt(newSlot.period_number),
        start_time: newSlot.start_time || null,
        end_time: newSlot.end_time || null,
        room_number: newSlot.room_number || null,
      });
      setShowAddModal(false);
      // Reset form
      setNewSlot({
        subject_id: '',
        day_of_week: '0',
        period_number: '1',
        start_time: '09:00',
        end_time: '10:00',
        room_number: '',
      });
      await fetchData();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleDeleteSlot = async (slotId: number) => {
    if (!window.confirm('Delete this class from your timetable?')) return;
    try {
      setLoading(true);
      await api.deleteTimetableSlot(slotId);
      await fetchData();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  // Excel Import Handler
  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImportFile(e.target.files[0]);
      setImportError('');
      setImportSuccess('');
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;
    setImportLoading(true);
    setImportError('');
    setImportSuccess('');
    try {
      const res = await api.importTimetable(importFile);
      setImportSuccess(res.detail || 'Successfully imported timetable.');
      setImportFile(null);
      await fetchData();
    } catch (err: any) {
      setImportError(err.message || 'Timetable import failed. Check columns format.');
    } finally {
      setImportLoading(false);
    }
  };

  // Client-Side Excel Export using SheetJS
  const handleExportTimetable = () => {
    const exportData = timetable.map((slot) => ({
      'Day': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][slot.day_of_week],
      'Period': slot.period_number,
      'Subject Name': slot.subject_name,
      'Subject Code': slot.subject_code,
      'Start Time': slot.start_time || '',
      'End Time': slot.end_time || '',
      'Room Number': slot.room_number || '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Timetable');
    XLSX.writeFile(workbook, 'AttendAI_Timetable.xlsx');
  };

  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const periods = [1, 2, 3, 4, 5, 6];

  // Helper to find a timetable slot in the grid matrix
  const getSlot = (dayIdx: number, periodNum: number) => {
    return timetable.filter((s) => s.day_of_week === dayIdx && s.period_number === periodNum);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="glass-card p-6 h-16 shimmer-bg" />
        <div className="glass-card p-6 h-96 shimmer-bg" />
      </div>
    );
  }

  return (
    <div className="space-y-8 select-none">
      {/* HEADER CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Timetable Management</h3>
          <p className="text-xs text-slate-400">Manage your weekly schedule, import spreadsheets, and view classroom lists.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportTimetable}
            className="btn-secondary text-xs flex items-center gap-2 border border-slate-200 dark:border-slate-800"
          >
            <Download className="w-4 h-4" /> Export Excel
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary text-xs flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Class
          </button>
        </div>
      </div>

      {/* TIMETABLE IMPORT ACCORDION/SECTION */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
        <h4 className="text-sm font-bold flex items-center gap-2 border-b border-slate-200/50 dark:border-slate-800 pb-3 mb-4">
          <Upload className="w-4 h-4 text-indigo-400" /> Import Schedule Spreadsheet
        </h4>
        <form onSubmit={handleImportSubmit} className="flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-grow w-full">
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleImportFileChange}
              className="hidden"
              id="timetable-file-upload"
            />
            <label
              htmlFor="timetable-file-upload"
              className="flex items-center justify-center gap-2 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl p-3 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:border-slate-700 cursor-pointer bg-slate-950/20"
            >
              <FileSpreadsheet className="w-4 h-4 text-indigo-400" />
              {importFile ? importFile.name : 'Select timetable file (.xlsx, .csv)'}
            </label>
          </div>
          <button
            type="submit"
            disabled={!importFile || importLoading}
            className="btn-primary text-xs shrink-0 w-full sm:w-auto"
          >
            {importLoading ? 'Importing...' : 'Upload & Process'}
          </button>
        </form>

        {importError && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3 rounded-xl mt-4 font-semibold text-center">
            {importError}
          </div>
        )}
        {importSuccess && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs p-3 rounded-xl mt-4 font-semibold text-center">
            {importSuccess}
          </div>
        )}
        
        {/* Template tips alert */}
        <p className="text-[10px] text-slate-500 leading-relaxed mt-3 flex items-start gap-1">
          <Info className="w-3.5 h-3.5 text-indigo-400/80 mt-0.5" />
          <span>Note: Excel template should contain the following columns: <strong>day_of_week</strong> (e.g. Monday), <strong>subject_name</strong>, <strong>period_number</strong> (e.g. 1), <em>subject_code</em>, <em>start_time</em> (e.g. 09:00), <em>end_time</em>, <em>room_number</em>, and <em>is_lab</em> (TRUE/FALSE).</span>
        </p>
      </div>

      {/* WEEKLY VISUAL MATRIX GRID */}
      <div className="glass-card overflow-x-auto p-6 border border-slate-200/50 dark:border-slate-850">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="p-3 border-b border-slate-200/50 dark:border-slate-800 text-left text-xs font-bold text-slate-400 uppercase tracking-widest min-w-[120px]">
                Day / Period
              </th>
              {periods.map((p) => (
                <th key={p} className="p-3 border-b border-slate-200/50 dark:border-slate-800 text-center text-xs font-bold text-slate-400 uppercase tracking-widest min-w-[160px]">
                  Period {p}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weekdays.map((day, dayIdx) => (
              <tr key={day} className="hover:bg-slate-950/10 transition-colors">
                <td className="p-4 border-b border-slate-200/50 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-350">
                  {day}
                </td>
                
                {periods.map((periodNum) => {
                  const slots = getSlot(dayIdx, periodNum);
                  return (
                    <td
                      key={periodNum}
                      className="p-3 border-b border-slate-200/50 dark:border-slate-800 text-center align-middle"
                    >
                      {slots.length === 0 ? (
                        <span className="text-[10px] text-slate-500 font-mono tracking-widest select-none">-</span>
                      ) : (
                        <div className="space-y-2">
                          {slots.map((slot) => (
                            <div
                              key={slot.id}
                              className="group relative p-2.5 rounded-xl border border-slate-200/40 dark:border-slate-800 bg-slate-950/20 text-left overflow-hidden"
                            >
                              <button
                                onClick={() => handleDeleteSlot(slot.id)}
                                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/10 rounded text-slate-500 hover:text-red-500 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              
                              <p className="text-xs font-bold truncate text-slate-850 dark:text-slate-100 pr-4">
                                {slot.subject_name}
                              </p>
                              {slot.subject_code && (
                                <p className="text-[10px] font-semibold font-mono text-indigo-400 mt-0.5">
                                  {slot.subject_code}
                                </p>
                              )}
                              
                              <div className="flex items-center justify-between text-[9px] text-slate-500 font-medium mt-2">
                                {slot.start_time && (
                                  <span>{slot.start_time} - {slot.end_time}</span>
                                )}
                                {slot.room_number && (
                                  <span className="bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded border dark:border-slate-800">
                                    Room {slot.room_number}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ADD CLASS TIMETABLE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md glass-card p-6 border border-slate-800 bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-5">
              <h4 className="text-sm font-bold flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <span>Schedule New Timetable Slot</span>
              </h4>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-350"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSlot} className="space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject *</label>
                <select
                  required
                  value={newSlot.subject_id}
                  onChange={(e) => setNewSlot({ ...newSlot, subject_id: e.target.value })}
                  className="glass-input text-xs w-full bg-slate-950"
                >
                  <option value="">Select a Subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.code ? `(${s.code})` : ''} {s.is_lab ? '[Lab]' : ''}
                    </option>
                  ))}
                </select>
                {subjects.length === 0 && (
                  <p className="text-[10px] text-red-400 mt-1">
                    No subjects found! Go to the <strong>Subjects Tab</strong> to create subjects first.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Day of Week *</label>
                  <select
                    value={newSlot.day_of_week}
                    onChange={(e) => setNewSlot({ ...newSlot, day_of_week: e.target.value })}
                    className="glass-input text-xs w-full bg-slate-950"
                  >
                    {weekdays.map((day, idx) => (
                      <option key={day} value={idx}>{day}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Period Number *</label>
                  <select
                    value={newSlot.period_number}
                    onChange={(e) => setNewSlot({ ...newSlot, period_number: e.target.value })}
                    className="glass-input text-xs w-full bg-slate-950"
                  >
                    {periods.map((p) => (
                      <option key={p} value={p}>Period {p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Time</label>
                  <input
                    type="time"
                    value={newSlot.start_time}
                    onChange={(e) => setNewSlot({ ...newSlot, start_time: e.target.value })}
                    className="glass-input text-xs w-full"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">End Time</label>
                  <input
                    type="time"
                    value={newSlot.end_time}
                    onChange={(e) => setNewSlot({ ...newSlot, end_time: e.target.value })}
                    className="glass-input text-xs w-full"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Room Number</label>
                <input
                  type="text"
                  value={newSlot.room_number}
                  onChange={(e) => setNewSlot({ ...newSlot, room_number: e.target.value })}
                  placeholder="e.g. Lab 3, Hall A"
                  className="glass-input text-xs w-full"
                />
              </div>

              <button
                type="submit"
                disabled={!newSlot.subject_id}
                className="w-full btn-primary text-xs py-3 flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" /> Save Schedule Slot
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
