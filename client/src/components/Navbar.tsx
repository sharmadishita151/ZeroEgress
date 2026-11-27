import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Cpu,
  History,
  Sliders,
  Sparkles,
  Lock,
  User,
  LogOut,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { User as SupabaseUser } from '@supabase/supabase-js';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState<SupabaseUser | null>(null);

  useEffect(() => {
    if (isSupabaseConfigured) {
      supabase.auth.getUser().then(({ data }) => {
        setCurrentUser(data.user);
      });

      const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
        setCurrentUser(session?.user || null);
      });

      return () => {
        authListener.subscription.unsubscribe();
      };
    }
  }, []);

  const handleSignOut = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
      setCurrentUser(null);
    }
  };

  const navItems = [
    { to: '/', label: 'Workbench', icon: Cpu },
    { to: '/synthetic-lab', label: 'AI Synthetic Lab', icon: Sparkles },
    { to: '/audit-history', label: 'Audit History', icon: History },
    { to: '/presets', label: 'Policy Presets', icon: Sliders },
  ];

  return (
    <header role="banner" className="sticky top-0 z-50 bg-vault-950/90 backdrop-blur-md border-b border-vault-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Title */}
          <div className="flex items-center space-x-3">
            <Link
              to="/"
              aria-label="ZeroEgress Home — Client-Side PII Sanitization & Deterministic Redaction Workbench"
              className="flex items-center space-x-2.5 group focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded-lg p-1"
            >
              <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:border-cyan-400 group-hover:bg-cyan-500/20 transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)]">
                <ShieldCheck className="w-5 h-5 text-cyan-400" aria-hidden="true" />
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-white group-hover:text-cyan-300 transition-colors">
                  ZeroEgress
                </span>
                <p className="text-[10px] text-slate-400 font-medium leading-none hidden xl:block">
                  Client-Side PII Sanitization &amp; Deterministic Redaction Workbench.
                </p>
              </div>
            </Link>

            {/* Zero-Server Local Mode Live Indicator */}
            <div
              role="status"
              aria-live="polite"
              className="hidden lg:flex items-center space-x-2 ml-4 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/40 text-emerald-400 text-xs font-mono"
            >
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="font-semibold">Zero-Server Local Mode: Active (0 Bytes Uploaded)</span>
            </div>
          </div>

          {/* Navigation Landmarks */}
          <nav role="navigation" aria-label="Main Navigation" className="flex items-center space-x-1 sm:space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                    isActive
                      ? 'bg-vault-800 text-cyan-300 border border-cyan-500/30 shadow-inner'
                      : 'text-slate-300 hover:text-white hover:bg-vault-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} aria-hidden="true" />
                  <span className="hidden md:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Auth Portal Action */}
          <div className="flex items-center space-x-3">
            {currentUser ? (
              <div className="flex items-center space-x-2.5">
                <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-vault-900 border border-vault-700 text-xs text-slate-300 font-mono">
                  <User className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                  <span className="max-w-[120px] truncate" title={currentUser.email}>{currentUser.email}</span>
                </div>
                <button
                  onClick={handleSignOut}
                  aria-label="Sign out of account"
                  className="p-1.5 rounded-md hover:bg-vault-800 text-slate-400 hover:text-rose-400 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                aria-label="Sign in to sync policy presets and audit logs"
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-vault-850 hover:bg-vault-800 border border-vault-700 text-slate-200 hover:text-cyan-300 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
              >
                <Lock className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                <span>{isSupabaseConfigured ? 'Sign In / Sync' : 'Auth (Local Guest)'}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
