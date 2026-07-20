import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import {
  Settings,
  Sun,
  Moon,
  Download,
  Upload,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Info,
  Palette
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [targetAttendance, setTargetAttendance] = useState(75.0);
  const [accentColor, setAccentColor] = useState('indigo');
  const [darkMode, setDarkMode] = useState(true);
  
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const fetchSettings = async () => {
    try {
      const u = await api.getMe();
      setUser(u);
      setTargetAttendance(u.target_attendance);
      setAccentColor(u.accent_color);
      setDarkMode(u.dark_mode);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveProfileSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setMsg({ text: '', type: '' });
    try {
      const updated = await api.updateProfile({
        target_attendance: targetAttendance,
        accent_color: accentColor,
        dark_mode: darkMode
      });
      
      // Update local styles dynamically
      document.documentElement.style.setProperty('--primary', accentColor === 'emerald' ? '16, 185, 129' : '99, 102, 241');
      if (darkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }

      setMsg({ text: 'Settings updated successfully!', type: 'success' });
      setUser(updated);
    } catch (err: any) {
      setMsg({ text: err.message || 'Update failed', type: 'danger' });
    } finally {
      setActionLoading(false);
    }
  };

  // JSON Data Backup Export
  const handleExportBackup = async () => {
    setActionLoading(true);
    setMsg({ text: '', type: '' });
    try {
      const backupData = await api.getBackup();
      
      // Download client-side as file
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", "giet_attendance_backup.json");
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      
      setMsg({ text: 'Backup downloaded successfully.', type: 'success' });
    } catch (err) {
      setMsg({ text: 'Failed to generate backup.', type: 'danger' });
    } finally {
      setActionLoading(false);
    }
  };

  // JSON Data Restore Import
  const handleRestoreBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backupFile) return;
    setActionLoading(true);
    setMsg({ text: '', type: '' });
    try {
      const fileReader = new FileReader();
      fileReader.onload = async (event) => {
        try {
          const jsonContent = JSON.parse(event.target?.result as string);
          await api.restoreBackup(jsonContent);
          setMsg({ text: 'Database restored successfully! Reloading...', type: 'success' });
          setBackupFile(null);
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        } catch (parseErr) {
          setMsg({ text: 'Invalid JSON file. Ensure this is a valid GIET Attendance System backup.', type: 'danger' });
          setActionLoading(false);
        }
      };
      fileReader.readAsText(backupFile);
    } catch (err: any) {
      setMsg({ text: err.message || 'Restore failed', type: 'danger' });
      setActionLoading(false);
    }
  };

  // Delete Account
  const handleDeleteAccount = async () => {
    if (!window.confirm('⚠️ WARNING: This will permanently delete your GIET Attendance System account and all your subjects, timetables, logs, and holiday lists. This action is irreversible! Proceed?')) {
      return;
    }
    setActionLoading(true);
    try {
      await api.deleteAccount();
      localStorage.removeItem('giet_attendance_token');
      navigate('/signup');
    } catch (err) {
      setMsg({ text: 'Failed to delete account.', type: 'danger' });
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="glass-card p-6 h-60 shimmer-bg" />;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 select-none">
      {/* SUCCESS / ERROR NOTIFICATIONS */}
      {msg.text && (
        <div className={`p-4 rounded-xl border text-xs font-semibold text-center leading-relaxed ${
          msg.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
          {msg.text}
        </div>
      )}

      {/* CORE THEME & ACCENT SETTINGS */}
      <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850">
        <h4 className="text-sm font-bold border-b border-slate-200/50 dark:border-slate-800 pb-3 mb-6 flex items-center gap-2">
          <Palette className="w-4 h-4 text-indigo-400" /> Theme Configuration
        </h4>

        <form onSubmit={handleSaveProfileSettings} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Theme Toggle Option */}
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Appearance</label>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setDarkMode(false)}
                  className={`flex-1 p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                    !darkMode
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                      : 'border-slate-200/50 dark:border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Sun className="w-4 h-4" /> Light Mode
                </button>
                <button
                  type="button"
                  onClick={() => setDarkMode(true)}
                  className={`flex-1 p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                    darkMode
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                      : 'border-slate-200/50 dark:border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Moon className="w-4 h-4" /> Dark Mode
                </button>
              </div>
            </div>

            {/* Accent Selection */}
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Accent Color</label>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setAccentColor('indigo')}
                  className={`flex-1 p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                    accentColor === 'indigo'
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                      : 'border-slate-200/50 dark:border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span className="w-3 h-3 bg-indigo-500 rounded-full" /> Indigo Blue
                </button>
                <button
                  type="button"
                  onClick={() => setAccentColor('emerald')}
                  className={`flex-1 p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                    accentColor === 'emerald'
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                      : 'border-slate-200/50 dark:border-slate-800 bg-slate-950/20 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span className="w-3 h-3 bg-emerald-500 rounded-full" /> Emerald Green
                </button>
              </div>
            </div>

            {/* Target Percentage slider */}
            <div className="flex flex-col gap-2 md:col-span-2">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Target Attendance Threshold</span>
                <span className="text-indigo-400 font-extrabold text-xs">{targetAttendance}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="95"
                step="5"
                value={targetAttendance}
                onChange={(e) => setTargetAttendance(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <div className="flex justify-between text-[9px] font-semibold text-slate-500">
                <span>50% (Standard Pass)</span>
                <span>75% (Target)</span>
                <span>95% (High Honor)</span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={actionLoading}
            className="btn-primary text-xs py-3 w-full"
          >
            {actionLoading ? 'Saving...' : 'Apply Appearance Changes'}
          </button>
        </form>
      </div>

      {/* JSON DATA OPERATIONS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Backup Card */}
        <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850 flex flex-col justify-between">
          <div className="space-y-1.5">
            <h4 className="text-sm font-bold flex items-center gap-2">
              <Download className="w-4 h-4 text-indigo-400" /> Export Backup
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Export subjects, timetable grid slots, attendance history, and custom leaves as a single local `.json` file.
            </p>
          </div>
          <button
            onClick={handleExportBackup}
            disabled={actionLoading}
            className="btn-secondary text-xs py-3 w-full border border-slate-200 dark:border-slate-800 mt-6"
          >
            Download Database JSON
          </button>
        </div>

        {/* Restore Card */}
        <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-850 flex flex-col justify-between">
          <form onSubmit={handleRestoreBackup} className="space-y-4">
            <h4 className="text-sm font-bold flex items-center gap-2">
              <Upload className="w-4 h-4 text-indigo-400" /> Restore Database
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Select and import a valid GIET Attendance System backup file to restore records. ⚠️ Note: Wipes current local databases!
            </p>
            
            <div className="relative">
              <input
                type="file"
                accept=".json"
                onChange={(e) => e.target.files && setBackupFile(e.target.files[0])}
                className="hidden"
                id="db-backup-upload"
              />
              <label
                htmlFor="db-backup-upload"
                className="flex items-center justify-center gap-2 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl p-3 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:border-slate-700 cursor-pointer bg-slate-950/20"
              >
                {backupFile ? backupFile.name : 'Select backup JSON file'}
              </label>
            </div>
            
            <button
              type="submit"
              disabled={!backupFile || actionLoading}
              className="btn-primary text-xs py-3 w-full"
            >
              Restore Database Records
            </button>
          </form>
        </div>
      </div>

      {/* ACCOUNT REMOVAL ZONE */}
      <div className="glass-card p-6 border border-red-500/20 bg-red-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-red-400 flex items-center gap-1.5">
            <Trash2 className="w-4 h-4 shrink-0" /> Danger Zone
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Permanently delete your GIET Attendance System account, settings presets, timetable slot entries, and logged history.
          </p>
        </div>
        <button
          onClick={handleDeleteAccount}
          disabled={actionLoading}
          className="btn-secondary text-xs py-3 border border-red-500/20 hover:bg-red-500 hover:text-white shrink-0"
        >
          Wipe Account
        </button>
      </div>
    </div>
  );
};
