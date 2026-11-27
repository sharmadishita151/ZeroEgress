import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, UserCheck } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setMessage('Please enter a valid email address.');
      return;
    }

    const userObj = {
      email: email.trim(),
      id: crypto.randomUUID(),
    };

    localStorage.setItem('zeroegress_user', JSON.stringify(userObj));
    localStorage.setItem('zeroegress_auth_token', `user-${userObj.id}`);
    navigate('/');
  };

  const handleContinueAsGuest = () => {
    localStorage.removeItem('zeroegress_user');
    localStorage.setItem('zeroegress_auth_token', 'guest-token');
    navigate('/');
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
          Sign in to your local workbench profile. No external database or network dependencies required.
        </p>
      </div>

      {/* Zero PII Privacy Banner */}
      <div className="bg-emerald-950/40 border border-emerald-800/40 rounded-xl p-3 text-xs text-emerald-300 space-y-1">
        <p className="font-semibold flex items-center space-x-1.5">
          <Lock className="w-3.5 h-3.5 text-emerald-400" />
          <span>Autonomous Local-First Architecture</span>
        </p>
        <p className="text-[11px] text-slate-400">
          All rule toggles, policy presets, and audit metrics run strictly inside your browser runtime and local in-memory store.
        </p>
      </div>

      <div className="bg-vault-900 border border-vault-800 rounded-2xl p-6 shadow-xl space-y-4">
        <form onSubmit={handleAuth} className="space-y-3 text-xs">
          <div>
            <label htmlFor="auth-email-input" className="text-slate-300 font-semibold block mb-1">
              Developer / Analyst Email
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
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            </div>
          </div>

          {message && (
            <div className="p-2.5 rounded-lg bg-cyan-950/50 border border-cyan-800/50 text-cyan-300 text-[11px]">
              {message}
            </div>
          )}

          <button
            type="submit"
            className="w-full flex items-center justify-center space-x-2 py-2 px-4 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-400 text-vault-950 transition-all shadow-[0_0_15px_rgba(6,182,212,0.25)] focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <span>Set Active Profile</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative border-t border-vault-800 pt-3">
          <button
            type="button"
            onClick={handleContinueAsGuest}
            className="w-full flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-vault-950 hover:bg-vault-850 border border-vault-700 text-slate-300 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Continue in Anonymous Guest Mode</span>
          </button>
        </div>
      </div>
    </div>
  );
};
