import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Calendar, Calculator, ShieldCheck, HelpCircle, ArrowRight, Star } from 'lucide-react';

export const LandingPage: React.FC = () => {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const faqs = [
    {
      q: "How does the Smart Bunk Calculator work?",
      a: "It parses your attendance history and subject timetable to calculate exactly how many classes you can afford to miss before falling below your target attendance limit (e.g. 75%). It performs local simulations, so you know the exact impact of bunking tomorrow or next week."
    },
    {
      q: "Can I import my timetable from Excel?",
      a: "Yes! GIET Attendance System supports uploading Excel (.xlsx) and CSV files. We parse the columns (day of week, subject, period, room, start/end times) to automatically configure your scheduler."
    },
    {
      q: "Are national holidays taken into account?",
      a: "Absolutely. The Holiday Manager lets you log national, college, and personal leaves. Future projections and bunk calculations automatically ignore these dates, ensuring maximum prediction accuracy."
    },
    {
      q: "Does my data stay safe?",
      a: "Yes, GIET Attendance System relies on local SQLite/PostgreSQL databases with JWT security. You can also back up your complete profile (attendance record, timetable, subjects) as a single JSON file and restore it at any time in the settings page."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none overflow-x-hidden relative">
      {/* SaaS background ambient grids */}
      <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* HEADER NAVBAR */}
      <header className="border-b border-slate-800/60 backdrop-blur-md sticky top-0 z-50 bg-slate-950/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-slate-100 to-slate-400 bg-clip-text text-transparent">
              GIET <span className="text-indigo-400">Attendance</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-semibold hover:text-indigo-400 transition-colors">
              Sign In
            </Link>
            <Link to="/signup" className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all duration-200 shadow-md shadow-indigo-500/20">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-16 flex flex-col items-center text-center relative z-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-xs font-semibold mb-6 animate-pulse">
          <Sparkles className="w-3.5 h-3.5" /> Introducing GIET Attendance System Smart Calculator
        </div>
        
        <h1 className="text-4xl sm:text-6xl font-black font-sans leading-tight tracking-tight max-w-4xl text-slate-100 mb-6">
          Track Attendance Smarter.<br />
          <span className="bg-gradient-to-r from-indigo-400 via-emerald-400 to-indigo-500 bg-clip-text text-transparent">
            Know When You Can Safely Bunk.
          </span>
        </h1>
        
        <p className="text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed mb-10">
          The ultimate SaaS-style dashboard for college students. Automate calculations, schedule timetables, configure college holidays, and simulate attendance forecasts with AI.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 mb-16">
          <Link to="/signup" className="bg-gradient-to-r from-indigo-600 to-indigo-500 hover:scale-102 text-white font-bold px-8 py-3 rounded-xl transition-all duration-300 shadow-lg shadow-indigo-500/35 flex items-center gap-2 group text-sm">
            Start Tracking Free
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link to="/login" className="border border-slate-700 hover:border-slate-500 px-8 py-3 rounded-xl text-sm font-semibold transition-all duration-200">
            Sign In Demo
          </Link>
        </div>

        {/* CSS Mockup Preview */}
        <div className="w-full max-w-5xl rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-2xl relative">
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 to-emerald-500/5 pointer-events-none rounded-2xl" />
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-500/30" />
              <span className="w-3 h-3 rounded-full bg-yellow-500/30" />
              <span className="w-3 h-3 rounded-full bg-green-500/30" />
            </div>
            <div className="text-xs text-slate-500 font-mono">dashboard_overview.tsx</div>
            <div className="w-4" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950/80 rounded-xl p-6 border border-slate-800 flex flex-col items-center justify-center">
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider mb-2">Overall Attendance</span>
              <div className="relative w-24 h-24 rounded-full border-4 border-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <span className="text-xl font-bold">82.4%</span>
              </div>
            </div>
            <div className="bg-slate-950/80 rounded-xl p-6 border border-slate-800 text-left">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Smart calculator</span>
              <h4 className="text-xl font-bold mt-1 text-emerald-400">4 Safe Bunks</h4>
              <p className="text-xs text-slate-400 mt-2">You can bunk your next 4 classes without falling below your 75% target. Keep up the streak!</p>
            </div>
            <div className="bg-slate-950/80 rounded-xl p-6 border border-slate-800 text-left">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">AI Suggestions</span>
              <h4 className="text-sm font-semibold mt-1">"Bunk Physics tomorrow?"</h4>
              <p className="text-xs text-slate-400 mt-2">Physics is currently at 86%. Bunking tomorrow drops it to 82.1%, which is safe (Target: 75%).</p>
            </div>
          </div>
        </div>
      </section>

      {/* CORE FEATURES */}
      <section className="bg-slate-900/40 border-y border-slate-800/80 py-20 relative z-10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold font-sans">Packed with Powerful Features</h2>
            <p className="text-slate-400 text-sm mt-3">Everything you need to plan attendance, optimize leaves, and stay out of college warning lists.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* FEATURE 1 */}
            <div className="bg-slate-950/50 border border-slate-800 p-8 rounded-2xl hover:border-indigo-500/30 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center mb-6">
                <Calculator className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold">Smart Bunk Calculator</h3>
              <p className="text-sm text-slate-400 mt-3 leading-relaxed">Runs simulations to tell you how many classes you can safely skip. Supports what-if checks like bunking tomorrow or next week.</p>
            </div>
            {/* FEATURE 2 */}
            <div className="bg-slate-950/50 border border-slate-800 p-8 rounded-2xl hover:border-indigo-500/30 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mb-6">
                <Calendar className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold">Timetable & Holidays</h3>
              <p className="text-sm text-slate-400 mt-3 leading-relaxed">Import schedules directly from Excel/CSV files. Automatically syncs with national, college, and personal leaves to ignore them in future calculations.</p>
            </div>
            {/* FEATURE 3 */}
            <div className="bg-slate-950/50 border border-slate-800 p-8 rounded-2xl hover:border-indigo-500/30 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center mb-6">
                <Sparkles className="w-5 h-5 animate-spin-slow" />
              </div>
              <h3 className="text-lg font-bold">AI Attendance Advisor</h3>
              <p className="text-sm text-slate-400 mt-3 leading-relaxed">Talk to our conversational AI assistant. Ask questions like "will I hit 80% by exams?" and get calculated, deterministic answers.</p>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="py-20 max-w-6xl mx-auto px-6 relative z-10">
        <h2 className="text-3xl font-bold font-sans text-center mb-16">Loved by Students</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-slate-900/50 border border-slate-850 p-6 rounded-2xl flex flex-col justify-between">
            <p className="text-sm text-slate-300 italic">"GIET Attendance System completely saved my semester. The what-if simulations are incredibly accurate, and I always knew exactly where I stood in Math and Chemistry labs."</p>
            <div className="flex items-center gap-3 mt-6">
              <div className="w-9 h-9 rounded-full bg-slate-850 flex items-center justify-center font-bold text-slate-200">A</div>
              <div>
                <h5 className="text-xs font-bold">Aryan Sharma</h5>
                <span className="text-[10px] text-slate-500">Computer Science Sophomore</span>
              </div>
            </div>
          </div>
          <div className="bg-slate-900/50 border border-slate-850 p-6 rounded-2xl flex flex-col justify-between">
            <p className="text-sm text-slate-300 italic">"The holiday planner is amazing. I can add my leaves, import our college holiday CSV, and all my target dates adjust automatically. Beautiful UI!"</p>
            <div className="flex items-center gap-3 mt-6">
              <div className="w-9 h-9 rounded-full bg-slate-850 flex items-center justify-center font-bold text-slate-200">R</div>
              <div>
                <h5 className="text-xs font-bold">Rhea Kapoor</h5>
                <span className="text-[10px] text-slate-500">Civil Engineering Junior</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQS ACCORDION */}
      <section className="py-20 bg-slate-900/30 border-t border-slate-800/80 relative z-10">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-3xl font-bold font-sans text-center mb-12">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="bg-slate-900/60 border border-slate-800/80 rounded-xl overflow-hidden transition-all duration-300"
              >
                <button
                  onClick={() => setActiveFaq(activeFaq === index ? null : index)}
                  className="w-full px-6 py-4 flex items-center justify-between text-left font-bold text-sm text-slate-100 hover:text-indigo-400 transition-colors"
                >
                  <span>{faq.q}</span>
                  <HelpCircle className="w-4 h-4 text-slate-500" />
                </button>
                {activeFaq === index && (
                  <div className="px-6 pb-4 text-xs text-slate-400 leading-relaxed border-t border-slate-800 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-900 py-8 bg-slate-950 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-indigo-500 flex items-center justify-center text-white text-[10px] font-bold">
              G
            </div>
            <span>© 2026 GIET Attendance System. All rights reserved.</span>
          </div>
          <div className="flex gap-4">
            <span className="hover:text-slate-300 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-300 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-300 cursor-pointer">Contact Support</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
