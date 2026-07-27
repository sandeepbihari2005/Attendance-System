import React, { useState, useEffect } from 'react';
import { Sparkles, Calendar, TrendingUp, Play, RotateCcw, Settings } from 'lucide-react';

export const PredictorPage: React.FC = () => {
  // Force dark mode on mount
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  // Set all details to empty strings for a clean initial deployment load
  const [classesHeldStr, setClassesHeldStr] = useState<string>("");
  const [classesAttendedStr, setClassesAttendedStr] = useState<string>(""); 
  const [targetStr, setTargetStr] = useState<string>("80");

  // Day-by-day class distribution states (default to empty for clean slate)
  const [monClassesStr, setMonClassesStr] = useState<string>("");
  const [tueClassesStr, setTueClassesStr] = useState<string>("");
  const [wedClassesStr, setWedClassesStr] = useState<string>("");
  const [thuClassesStr, setThuClassesStr] = useState<string>("");
  const [friClassesStr, setFriClassesStr] = useState<string>("");
  const [satClassesStr, setSatClassesStr] = useState<string>("");

  // Helper to format today's date in YYYY-MM-DD
  const getTodayString = () => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  // Calculation Start Date State (defaults to today's date)
  const [startDate, setStartDate] = useState<string>(getTodayString());

  // Future Date Predictor State
  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());

  // TNP Morning classes states
  const [includeTnp, setIncludeTnp] = useState<boolean>(false);
  const [tnpWeightageStr, setTnpWeightageStr] = useState<string>("3"); 
  const [tnpDays, setTnpDays] = useState<boolean[]>([true, false, true, false, true, false, false]); // Mon, Wed, Fri by default

  // What-If Sandbox simulation offsets
  const [simAttendOffset, setSimAttendOffset] = useState<number>(0);
  const [simBunkOffset, setSimBunkOffset] = useState<number>(0);

  // Parse values safely for math calculations
  const baseTotal = parseInt(classesHeldStr) || 0;
  const basePresents = parseInt(classesAttendedStr) || 0;
  const target = parseInt(targetStr) || 75;

  // Parse weekday class values
  const monClasses = parseInt(monClassesStr) || 0;
  const tueClasses = parseInt(tueClassesStr) || 0;
  const wedClasses = parseInt(wedClassesStr) || 0;
  const thuClasses = parseInt(thuClassesStr) || 0;
  const friClasses = parseInt(friClassesStr) || 0;
  const satClasses = parseInt(satClassesStr) || 0;

  const regularClasses = [monClasses, tueClasses, wedClasses, thuClasses, friClasses, satClasses, 0];
  const weeklyClasses = regularClasses.reduce((sum, val) => sum + val, 0);

  // Apply sandbox offsets
  const total = baseTotal + simAttendOffset + simBunkOffset;
  const presents = basePresents + simAttendOffset;
  const absents = Math.max(0, total - presents);

  const currentPercentage = total > 0 ? (presents / total) * 100 : 0;

  // Safe Bunks Formula
  const calculateSafeBunks = () => {
    if (total === 0 || currentPercentage < target) return 0;
    const tVal = target / 100;
    return Math.floor((presents - tVal * total) / tVal);
  };

  // Recovery Classes Formula
  const calculateRecoveryClasses = () => {
    if (total === 0 || currentPercentage >= target) return 0;
    const tVal = target / 100;
    const rawVal = (tVal * total - presents) / (1 - tVal);
    return Math.ceil(parseFloat(rawVal.toFixed(5)));
  };

  const safeBunks = calculateSafeBunks();
  const recoveryNeeded = calculateRecoveryClasses();

  // Parse TNP values
  const tnpWeightage = parseInt(tnpWeightageStr) || 0;
  const activeTnpDaysCount = tnpDays.filter(Boolean).length;
  const tnpClassesPerWeek = activeTnpDaysCount * tnpWeightage;
  const effectiveWeeklyClasses = includeTnp ? weeklyClasses + tnpClassesPerWeek : weeklyClasses;

  // Dynamic Date calculation based on weekly schedule, TNP, and holidays starting from startDate
  const getTargetDate = () => {
    if (total === 0) return "Please enter your Classes Held and Attended.";
    if (recoveryNeeded === 0) return "Target already achieved!";
    if (effectiveWeeklyClasses === 0) return "Please configure your Daily Class Distribution schedule or TNP classes.";
    
    // TNP Morning Slots dynamically built from settings
    const tnpClasses = tnpDays.map(active => active ? tnpWeightage : 0);
    
    const [sYear, sMonth, sDay] = startDate.split('-').map(Number);
    let currentDate = new Date(sYear, sMonth - 1, sDay);
    let tempClasses = 0;
    let safetyCounter = 0;
    
    while (tempClasses < recoveryNeeded && safetyCounter < 365) {
      const dayOfWeek = currentDate.getDay(); 
      const mappedDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      
      let dayClasses = regularClasses[mappedDay];
      if (includeTnp) {
        dayClasses += tnpClasses[mappedDay];
      }
      
      tempClasses += dayClasses;
      if (tempClasses >= recoveryNeeded) {
        break;
      }
      currentDate.setDate(currentDate.getDate() + 1);
      safetyCounter++;
    }
    
    return currentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const targetDateStr = getTargetDate();

  // Calculate projected percentage on any selected date (no holidays)
  const getProjectedOnDate = (dateStr: string) => {
    if (!dateStr || total === 0) return null;
    const [tYear, tMonth, tDay] = dateStr.split('-').map(Number);
    const targetDateObj = new Date(tYear, tMonth - 1, tDay);

    const [sYear, sMonth, sDay] = startDate.split('-').map(Number);
    const startDateObj = new Date(sYear, sMonth - 1, sDay);
    
    if (targetDateObj < startDateObj) {
      return { percentage: currentPercentage, presents, total, classesHeld: 0 };
    }
    
    const tnpClasses = tnpDays.map(active => active ? tnpWeightage : 0);
    let additionalClasses = 0;
    
    let tempDate = new Date(startDateObj);
    let safety = 0;
    
    while (tempDate <= targetDateObj && safety < 365) {
      const dayOfWeek = tempDate.getDay();
      const mappedDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      
      let dayClasses = regularClasses[mappedDay];
      if (includeTnp) {
        dayClasses += tnpClasses[mappedDay];
      }
      additionalClasses += dayClasses;
      tempDate.setDate(tempDate.getDate() + 1);
      safety++;
    }
    
    const projPresents = presents + additionalClasses;
    const projTotal = total + additionalClasses;
    const projPercentage = projTotal > 0 ? (projPresents / projTotal) * 100 : 0;
    
    return {
      percentage: projPercentage,
      presents: projPresents,
      total: projTotal,
      classesHeld: additionalClasses
    };
  };

  const projectedResult = getProjectedOnDate(selectedDate);

  // Projections for Week 1 & 2
  const simulatedWeeklyClasses = includeTnp ? weeklyClasses + tnpClassesPerWeek : weeklyClasses;
  const w1Total = total + simulatedWeeklyClasses;
  const w1Presents = presents + simulatedWeeklyClasses;
  const w1Percentage = w1Total > 0 ? (w1Presents / w1Total) * 100 : 0;

  const w2Total = total + simulatedWeeklyClasses * 2;
  const w2Presents = presents + simulatedWeeklyClasses * 2;
  const w2Percentage = w2Total > 0 ? (w2Presents / w2Total) * 100 : 0;

  // Reset sandbox offsets
  const resetSandbox = () => {
    setSimAttendOffset(0);
    setSimBunkOffset(0);
  };

  // Toggle dynamic days for TNP
  const toggleTnpDay = (index: number) => {
    const updated = [...tnpDays];
    updated[index] = !updated[index];
    setTnpDays(updated);
  };

  const dayLabels = ["M", "T", "W", "T", "F", "S"];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative pb-12">
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-[30%] h-[30%] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[30%] h-[30%] bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none" />

      {/* HEADER NAVBAR */}
      <header className="border-b border-slate-800 bg-slate-900/30 backdrop-blur-xl sticky top-0 z-50 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white shadow-lg">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                GIET Attendance System
              </span>
              <span className="text-[10px] text-indigo-400 font-semibold ml-1.5 px-1.5 py-0.5 rounded-full bg-indigo-500/10">
                Simple Predictor
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-400 font-medium">
            GIET University Portal Sync
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT: INPUTS (LEFT) vs OUTPUTS (RIGHT) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 z-10">
        
        {/* LEFT COLUMN: ALL DATA INPUTS */}
        <div className="lg:col-span-6 space-y-6">
          
          {/* INPUT CARD 1: CORE ATTENDANCE DETAILS */}
          <div className="glass-card p-6 border border-slate-800 bg-slate-900/20 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <span>📊</span>
              1. Attendance Details
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-semibold text-slate-400">Classes Held</label>
                <input 
                  type="number" 
                  value={classesHeldStr}
                  onChange={(e) => {
                    setClassesHeldStr(e.target.value);
                    resetSandbox();
                  }}
                  placeholder="e.g. 35"
                  className="glass-input text-sm w-full bg-slate-950/50 placeholder-slate-700" 
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-semibold text-slate-400">Classes Attended</label>
                <input 
                  type="number" 
                  value={classesAttendedStr}
                  onChange={(e) => {
                    setClassesAttendedStr(e.target.value);
                    resetSandbox();
                  }}
                  placeholder="e.g. 22"
                  className="glass-input text-sm w-full bg-slate-950/50 placeholder-slate-700" 
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-semibold text-slate-400">Target (%)</label>
                  <div className="flex gap-1">
                    {["75", "80", "85", "90"].map((p) => (
                      <button
                        key={p}
                        onClick={() => setTargetStr(p)}
                        className={`text-[8px] font-extrabold px-1 rounded border transition-colors ${
                          targetStr === p 
                            ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-400' 
                            : 'border-slate-800 bg-slate-950/40 text-slate-500 hover:text-slate-400'
                        }`}
                      >
                        {p}%
                      </button>
                    ))}
                  </div>
                </div>
                <input 
                  type="number" 
                  value={targetStr}
                  onChange={(e) => setTargetStr(e.target.value)}
                  placeholder="80"
                  className="glass-input text-sm w-full bg-slate-950/50 placeholder-slate-700" 
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-semibold text-slate-400">Weekly Total Classes</label>
                <div className="glass-input text-sm w-full bg-slate-950/20 text-slate-450 select-none flex items-center justify-between">
                  <span>
                    {effectiveWeeklyClasses} Classes/Wk
                    {includeTnp && (
                      <span className="text-[10px] text-indigo-400 font-normal ml-1">
                        ({weeklyClasses}+{tnpClassesPerWeek})
                      </span>
                    )}
                  </span>
                  <span className="text-[9px] font-bold bg-indigo-500/10 px-2 py-0.5 rounded text-indigo-400 uppercase">
                    Calculated
                  </span>
                </div>
              </div>
            </div>

            {/* START DATE SELECTION */}
            <div className="flex flex-col gap-1.5 pt-1">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-semibold text-slate-400">Calculation Start Date (Today)</label>
                <button
                  onClick={() => setStartDate(getTodayString())}
                  className="text-[8px] font-extrabold px-1.5 py-0.5 rounded border border-slate-800 bg-slate-950/40 text-indigo-400 hover:text-indigo-300"
                >
                  Set to Today
                </button>
              </div>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="glass-input text-xs w-full bg-slate-950/50 text-slate-200" 
              />
            </div>
          </div>

          {/* INPUT CARD 2: DAILY SCHEDULE DISTRIBUTION */}
          <div className="glass-card p-6 border border-slate-800 bg-slate-900/20 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-400" />
              2. Daily Class Schedule
            </h3>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              Enter the number of regular classes scheduled for each day of the week (Monday through Saturday).
            </p>

            <div className="grid grid-cols-3 gap-3">
              {[
                { name: "Mon", val: monClassesStr, set: setMonClassesStr, placeholder: "5" },
                { name: "Tue", val: tueClassesStr, set: setTueClassesStr, placeholder: "4" },
                { name: "Wed", val: wedClassesStr, set: setWedClassesStr, placeholder: "0" },
                { name: "Thu", val: thuClassesStr, set: setThuClassesStr, placeholder: "4" },
                { name: "Fri", val: friClassesStr, set: setFriClassesStr, placeholder: "3" },
                { name: "Sat", val: satClassesStr, set: setSatClassesStr, placeholder: "4" }
              ].map((d) => (
                <div key={d.name} className="p-2 bg-slate-950/40 border border-slate-900 rounded-lg flex flex-col items-center gap-1">
                  <span className="text-[9px] font-bold text-slate-500 uppercase">{d.name}</span>
                  <input
                    type="number"
                    value={d.val}
                    onChange={(e) => d.set(e.target.value)}
                    placeholder={d.placeholder}
                    className="w-10 text-center bg-slate-900 border border-slate-850 rounded py-0.5 text-xs text-slate-200 font-bold focus:outline-none focus:border-indigo-500 placeholder-slate-600"
                  />
                </div>
              ))}
            </div>
            
            {/* Quick Presets Buttons (Inside Schedule Card) */}
            <div className="flex gap-2 justify-between pt-1">
              <button
                onClick={() => {
                  setMonClassesStr("5");
                  setTueClassesStr("4");
                  setWedClassesStr("0");
                  setThuClassesStr("4");
                  setFriClassesStr("3");
                  setSatClassesStr("4");
                }}
                className="text-[10px] font-bold py-1.5 px-3 rounded-lg border border-slate-800 bg-slate-950/40 hover:bg-slate-900/60 text-slate-350 transition-colors w-1/2"
              >
                📘 Load Preset (20)
              </button>
              <button
                onClick={() => {
                  setMonClassesStr("5");
                  setTueClassesStr("5");
                  setWedClassesStr("0");
                  setThuClassesStr("5");
                  setFriClassesStr("5");
                  setSatClassesStr("4");
                }}
                className="text-[10px] font-bold py-1.5 px-3 rounded-lg border border-slate-850 bg-slate-950/40 hover:bg-slate-900/60 text-slate-350 transition-colors w-1/2"
              >
                📙 Load Preset (24)
              </button>
            </div>
          </div>

          {/* INPUT CARD 3: TNP MORNING TRAINING CLASSES */}
          <div className="glass-card p-6 border border-slate-800 bg-indigo-950/5 relative overflow-hidden space-y-4">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
            
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200">3. TNP Placement Classes</h3>
                <p className="text-[10px] text-indigo-400 font-semibold mt-1">
                  8:45 AM - 11:45 AM Morning Sessions
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={includeTnp}
                  onChange={(e) => setIncludeTnp(e.target.checked)}
                  className="sr-only peer" 
                />
                <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
              </label>
            </div>

            <p className="text-[10px] text-slate-400 leading-relaxed">
              Enable to include morning placement hours in forecast projections.
            </p>

            {/* DYNAMIC TNP CUSTOMIZER CONTROLS */}
            {includeTnp && (
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-850 space-y-3 mt-2">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <span className="flex items-center gap-1"><Settings className="w-3 h-3 text-indigo-400" /> Customize TNP</span>
                  <span className="text-indigo-400">+{tnpClassesPerWeek} Classes/Week</span>
                </div>

                {/* Day selector buttons */}
                <div className="flex gap-2 justify-center">
                  {dayLabels.map((label, idx) => (
                    <button
                      key={idx}
                      onClick={() => toggleTnpDay(idx)}
                      className={`w-7 h-7 rounded-lg border text-xs font-bold transition-all ${
                        tnpDays[idx]
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-400'
                          : 'border-slate-850 bg-slate-900/40 text-slate-500 hover:border-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Session weightage weight */}
                <div className="flex flex-col gap-1">
                  <label className="text-[9px] font-semibold text-slate-500 uppercase">Attendances per Session</label>
                  <input
                    type="number"
                    value={tnpWeightageStr}
                    onChange={(e) => setTnpWeightageStr(e.target.value)}
                    className="w-full bg-slate-950/40 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    placeholder="3"
                  />
                </div>
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: ALL ANALYTICS & PREDICTIONS */}
        <div className="lg:col-span-6 space-y-6">
          
          {/* OUTPUT CARD 1: LIVE STATUS & SANDBOX */}
          <div className="glass-card p-6 border border-slate-800 bg-slate-900/20 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <span>📈</span>
              Live Status & Sandbox
            </h3>

            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-850 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase">Overall Attendance</span>
                  <div className="text-2xl font-extrabold text-white mt-1">
                    {currentPercentage.toFixed(2)}%
                  </div>
                  <span className="text-[10px] text-slate-400">
                    ({presents} Attended / {total} Held)
                    {(simAttendOffset > 0 || simBunkOffset > 0) && (
                      <span className="text-indigo-400 font-bold ml-1.5">(Simulated)</span>
                    )}
                  </span>
                </div>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                  total === 0 
                    ? 'bg-slate-800 text-slate-400'
                    : currentPercentage >= target 
                    ? 'bg-emerald-500/10 text-emerald-400' 
                    : 'bg-red-500/10 text-red-400'
                }`}>
                  {total === 0 ? 'No Data' : currentPercentage >= target ? 'Target Cleared' : 'Below Target'}
                </span>
              </div>

              {/* WHAT-IF DYNAMIC BUTTON SANDBOX */}
              <div className="pt-2.5 border-t border-slate-900/60 flex items-center justify-between">
                <span className="text-[9px] text-slate-500 font-bold uppercase flex items-center gap-1.5">
                  <Play className="w-2.5 h-2.5 text-indigo-400" /> What-If Sandbox
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSimAttendOffset(prev => prev + 1)}
                    className="text-[10px] font-bold px-2.5 py-1 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-700 active:scale-[0.97] transition-all"
                  >
                    +1 Attend
                  </button>
                  <button
                    onClick={() => setSimBunkOffset(prev => prev + 1)}
                    className="text-[10px] font-bold px-2.5 py-1 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-700 active:scale-[0.97] transition-all"
                  >
                    +1 Bunk
                  </button>
                  {(simAttendOffset > 0 || simBunkOffset > 0) && (
                    <button
                      onClick={resetSandbox}
                      className="p-1 rounded-lg border border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                      title="Reset Sandbox"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* DYNAMIC STATEMENT */}
            <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/15 flex items-center gap-3">
              <Calendar className="w-5 h-5 text-indigo-400 shrink-0" />
              <div>
                <span className="text-xs font-bold text-slate-200 mt-0.5 block">
                  {targetDateStr}
                </span>
                {total > 0 && recoveryNeeded > 0 && weeklyClasses > 0 && (
                  <span className="text-[9px] text-slate-500 block mt-1">
                    (Requires {recoveryNeeded} consecutive classes under normal schedule {includeTnp && `and including TNP mornings (+${tnpClassesPerWeek} classes/week)`}).
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* OUTPUT CARD 2: SAFE BUNKS & CLASSES NEEDED COUNTERS */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card p-4 border border-slate-800 bg-slate-900/20">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Safe Bunks</span>
              <span className="text-lg font-extrabold text-white mt-1 block">
                {safeBunks} <span className="text-xs font-normal text-slate-400">classes</span>
              </span>
            </div>
            <div className="glass-card p-4 border border-slate-800 bg-slate-900/20">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Classes Needed</span>
              <span className="text-lg font-extrabold text-indigo-400 mt-1 block">
                {recoveryNeeded} <span className="text-xs font-normal text-slate-400">classes</span>
              </span>
            </div>
          </div>

          {/* OUTPUT CARD 3: FUTURE DATE PREDICTOR */}
          <div className="glass-card p-6 border border-slate-800 bg-slate-900/20 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              Predict Percentage On Custom Date
            </h3>

            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-4">
                <label className="text-[10px] font-semibold text-slate-400 w-28 shrink-0">Select Date:</label>
                <input 
                  type="date" 
                  min={startDate}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="glass-input text-xs w-full bg-slate-950/50 py-2"
                />
              </div>

              {projectedResult ? (
                <div className="p-3 rounded-xl bg-emerald-950/10 border border-emerald-500/10 text-xs flex justify-between items-center">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Predicted Attendance on {new Date(selectedDate).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'})}:</span>
                    <span className="text-[10px] text-slate-500">
                      Assuming perfect attendance (+{projectedResult.classesHeld} classes).
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-extrabold text-emerald-400 block">
                      {projectedResult.percentage.toFixed(2)}%
                    </span>
                    <span className="text-[9px] text-slate-500">({projectedResult.presents} / {projectedResult.total})</span>
                  </div>
                </div>
              ) : (
                <div className="text-[10px] text-slate-500 italic text-center p-2">
                  Enter your details on the left to project custom date attendance.
                </div>
              )}
            </div>
          </div>

          {/* OUTPUT CARD 4: WEEKLY PROJECTIONS */}
          <div className="glass-card p-6 border border-slate-800 bg-slate-900/20 space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Weekly Attendance Projections</h3>
            
            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-850 flex justify-between items-center text-xs">
                <span className="text-slate-400">End of 1 Week (Perfect Attendance)</span>
                <span className="font-bold text-slate-200">
                  {total > 0 ? `${w1Percentage.toFixed(2)}%` : "0.00%"} <span className="text-[10px] font-normal text-slate-500">({w1Presents}/{w1Total})</span>
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-850 flex justify-between items-center text-xs">
                <span className="text-slate-400">End of 2 Weeks (Perfect Attendance)</span>
                <span className="font-bold text-emerald-400">
                  {total > 0 ? `${w2Percentage.toFixed(2)}%` : "0.00%"} <span className="text-[10px] font-normal text-slate-500">({w2Presents}/{w2Total})</span>
                </span>
              </div>
            </div>
          </div>

        </div>
        
      </main>

      {/* FOOTER */}
      <footer className="mt-16 border-t border-slate-900 pt-8 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-center">
          <span>GIET Attendance System Predictor Utility © 2026. Designed & Developed by <span className="text-indigo-400 font-bold hover:text-indigo-300 transition-colors cursor-default">Sandeep Kumar Bihari</span>.</span>
        </div>
      </footer>
    </div>
  );
};
