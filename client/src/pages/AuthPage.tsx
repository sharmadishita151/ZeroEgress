import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ShieldCheck, Lock, Mail, ArrowRight } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage('Supabase credentials are not configured in .env. You can continue using ZeroEgress in local guest mode!');
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage('Check your email for the confirmation link!');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/');
      }
    } catch (err: any) {
      setMessage(err.message || 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto shadow-lg">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold text-white">
          ZeroEgress <span className="text-cyan-400">Control Plane</span>
        </h1>
        <p className="text-xs text-slate-400">
          Sign in to sync your sanitization policy presets and audit logs across browser sessions.
        </p>
      </div>

      {/* Zero PII Privacy Banner */}
      <div className="bg-emerald-950/40 border border-emerald-800/40 rounded-xl p-3 text-xs text-emerald-300 space-y-1">
        <p className="font-semibold flex items-center space-x-1.5">
          <Lock className="w-3.5 h-3.5 text-emerald-400" />
          <span>Zero-PII Storage Guarantee</span>
        </p>
        <p className="text-[11px] text-slate-400">
          Supabase PostgreSQL stores only user credentials, rule toggles, and anonymized aggregate count receipts. Raw text is never sent.
        </p>
      </div>

      <div className="bg-vault-900 border border-vault-800 rounded-2xl p-6 shadow-xl space-y-4">
        <form onSubmit={handleAuth} className="space-y-3 text-xs">
          <div>
            <label htmlFor="auth-email-input" className="text-slate-300 font-semibold block mb-1">
              Email Address
            </label>
            <div className="relative">
              <input
                id="auth-email-input"
                type="email"
                required
                placeholder="developer@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-vault-950 border border-vault-700 rounded-xl px-3 py-2 text-slate-200 focus:ring-cyan-500 focus:border-cyan-500 pl-9 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" aria-hidden="true" />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password-input" className="text-slate-300 font-semibold block mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password-input"
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-vault-950 border border-vault-700 rounded-xl px-3 py-2 text-slate-200 focus:ring-cyan-500 focus:border-cyan-500 pl-9 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" aria-hidden="true" />
            </div>
          </div>

          {message && (
            <div className="p-3 rounded-lg text-xs bg-vault-950 border border-vault-700 text-cyan-300">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-vault-950 transition-all shadow-[0_0_20px_rgba(6,182,212,0.25)] flex items-center justify-center space-x-1.5"
          >
            <span>{isSubmitting ? 'Authenticating...' : isSignUp ? 'Sign Up' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-2 text-center text-xs text-slate-400 flex items-center justify-between border-t border-vault-800">
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-cyan-400 hover:underline"
          >
            {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
          </button>

          <button
            onClick={() => navigate('/')}
            className="text-slate-400 hover:text-white"
          >
            Skip to Workbench
          </button>
        </div>
      </div>
    </div>
  );
};
