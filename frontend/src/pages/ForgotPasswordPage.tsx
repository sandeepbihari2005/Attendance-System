import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Mail, ArrowLeft, Send } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans p-6 relative">
      <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
      
      <div className="w-full max-w-md glass-card p-8 border border-slate-800 bg-slate-900/40 relative z-10">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 mb-3">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="text-2xl font-bold font-sans tracking-tight">Forgot Password</h2>
          <p className="text-xs text-slate-400 mt-1.5">Enter your email to recover your credentials</p>
        </div>

        {submitted ? (
          <div className="space-y-6 text-center">
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs px-4 py-4 rounded-xl font-medium leading-relaxed">
              📩 Verification link sent! We have dispatched a security recovery token to <strong>{email}</strong>. Please check your inbox and follow instructions.
            </div>
            <Link
              to="/login"
              className="btn-secondary w-full text-xs py-3 border border-slate-800 flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Log In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className="w-full pl-10 glass-input text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full btn-primary flex items-center justify-center gap-2 mt-2 text-sm py-3"
            >
              Send Recovery Link
              <Send className="w-4 h-4" />
            </button>

            <Link
              to="/login"
              className="w-full btn-secondary flex items-center justify-center gap-2 text-xs py-3 border border-slate-800"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Log In
            </Link>
          </form>
        )}
      </div>
    </div>
  );
};
