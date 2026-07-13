import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import {
  Palmtree,
  Plus,
  Trash2,
  Upload,
  FileSpreadsheet,
  PlusCircle,
  X,
  Calendar,
  AlertTriangle
} from 'lucide-react';

export const HolidaysPage: React.FC = () => {
  const [holidays, setHolidays] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');

  // Form states for new holiday
  const [newHoliday, setNewHoliday] = useState({
    name: '',
    date: new Date().toISOString().split('T')[0],
    holiday_type: 'National', // National, College, Personal, Exam, Semester
  });

  const fetchHolidaysData = async () => {
    try {
      const data = await api.getHolidays();
      setHolidays(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidaysData();
  }, []);

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHoliday.name || !newHoliday.date) return;
    try {
      setLoading(true);
      await api.createHoliday(newHoliday);
      setShowAddModal(false);
      // Reset form
      setNewHoliday({
        name: '',
        date: new Date().toISOString().split('T')[0],
        holiday_type: 'National',
      });
      await fetchHolidaysData();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleDeleteHoliday = async (holidayId: number) => {
    if (!window.confirm('Delete this holiday? This will recalculate future predictions.')) return;
    try {
      setLoading(true);
      await api.deleteHoliday(holidayId);
      await fetchHolidaysData();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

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
      const res = await api.importHolidays(importFile);
      setImportSuccess(res.detail || 'Successfully imported holidays.');
      setImportFile(null);
      await fetchHolidaysData();
    } catch (err: any) {
      setImportError(err.message || 'Holiday list import failed. Check column headers.');
    } finally {
      setImportLoading(false);
    }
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
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Holiday Manager</h3>
          <p className="text-xs text-slate-400">Configure college, national, exam, or semester breaks. Future projection calculations automatically ignore holidays.</p>
        </div>
        
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary text-xs flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Holiday
        </button>
      </div>

      {/* HOLIDAYS IMPORT FROM CSV */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
        <h4 className="text-sm font-bold flex items-center gap-2 border-b border-slate-200/50 dark:border-slate-800 pb-3 mb-4">
          <Upload className="w-4 h-4 text-indigo-400" /> Import Holiday List Spreadsheet
        </h4>
        <form onSubmit={handleImportSubmit} className="flex flex-col sm:flex-row items-center gap-4">
          <div className="relative flex-grow w-full">
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleImportFileChange}
              className="hidden"
              id="holidays-file-upload"
            />
            <label
              htmlFor="holidays-file-upload"
              className="flex items-center justify-center gap-2 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl p-3 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:border-slate-700 cursor-pointer bg-slate-950/20"
            >
              <FileSpreadsheet className="w-4 h-4 text-indigo-400" />
              {importFile ? importFile.name : 'Select holiday sheet (.xlsx, .csv)'}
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
        
        <p className="text-[10px] text-slate-500 leading-relaxed mt-3 flex items-start gap-1">
          <AlertTriangle className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" />
          <span>Requirement: Excel/CSV must have columns: <strong>name</strong>, <strong>date</strong> (YYYY-MM-DD), and <strong>holiday_type</strong> (National, College, Personal, Exam, Semester).</span>
        </p>
      </div>

      {/* HOLIDAYS LOG LIST */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
        <h4 className="text-sm font-bold border-b border-slate-200/50 dark:border-slate-800 pb-3 mb-4">
          Registered Holidays & Breaks
        </h4>

        {holidays.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <Palmtree className="w-10 h-10 stroke-1 text-slate-500 mb-2" />
            <p className="text-xs font-semibold">No holidays logged yet.</p>
            <p className="text-[10px] text-slate-500 mt-1">Add holidays to prevent inaccurate predictions on vacation days.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="p-3 border-b border-slate-200/50 dark:border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider">Name</th>
                  <th className="p-3 border-b border-slate-200/50 dark:border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider">Date</th>
                  <th className="p-3 border-b border-slate-200/50 dark:border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider">Type</th>
                  <th className="p-3 border-b border-slate-200/50 dark:border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {holidays.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-950/10 transition-colors text-xs">
                    <td className="p-3 border-b border-slate-200/50 dark:border-slate-850 font-bold text-slate-800 dark:text-slate-200">
                      {h.name}
                    </td>
                    <td className="p-3 border-b border-slate-200/50 dark:border-slate-855 font-semibold text-slate-500">
                      {new Date(h.date).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="p-3 border-b border-slate-200/50 dark:border-slate-850">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        h.holiday_type === 'National'
                          ? 'bg-blue-500/10 text-blue-400'
                          : h.holiday_type === 'College'
                          ? 'bg-indigo-500/10 text-indigo-400'
                          : h.holiday_type === 'Exam'
                          ? 'bg-red-500/10 text-red-400'
                          : h.holiday_type === 'Semester'
                          ? 'bg-orange-500/10 text-orange-400'
                          : 'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {h.holiday_type}
                      </span>
                    </td>
                    <td className="p-3 border-b border-slate-200/50 dark:border-slate-850 text-right">
                      <button
                        onClick={() => handleDeleteHoliday(h.id)}
                        className="p-1.5 hover:bg-red-500/10 rounded-lg text-slate-500 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD HOLIDAY MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md glass-card p-6 border border-slate-800 bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-5">
              <h4 className="text-sm font-bold flex items-center gap-1.5">
                <Palmtree className="w-4 h-4 text-indigo-400" />
                <span>Log New Holiday / Break</span>
              </h4>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-350"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddHoliday} className="space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Holiday Title *</label>
                <input
                  type="text"
                  required
                  value={newHoliday.name}
                  onChange={(e) => setNewHoliday({ ...newHoliday, name: e.target.value })}
                  placeholder="e.g. Independence Day"
                  className="glass-input text-xs w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date *</label>
                  <input
                    type="date"
                    required
                    value={newHoliday.date}
                    onChange={(e) => setNewHoliday({ ...newHoliday, date: e.target.value })}
                    className="glass-input text-xs w-full"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Holiday Type</label>
                  <select
                    value={newHoliday.holiday_type}
                    onChange={(e) => setNewHoliday({ ...newHoliday, holiday_type: e.target.value })}
                    className="glass-input text-xs w-full bg-slate-950"
                  >
                    <option value="National">National Holiday</option>
                    <option value="College">College Holiday</option>
                    <option value="Personal">Personal Leave</option>
                    <option value="Exam">Exam Break</option>
                    <option value="Semester">Semester Break</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={!newHoliday.name || !newHoliday.date}
                className="w-full btn-primary text-xs py-3 flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" /> Save Holiday Break
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
