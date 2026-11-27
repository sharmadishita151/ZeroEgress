import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatedNavFramer } from './components/ui/navigation-menu';
import { WorkbenchPage } from './pages/WorkbenchPage';
import { SyntheticLabPage } from './pages/SyntheticLabPage';
import { AuditHistoryPage } from './pages/AuditHistoryPage';
import { PresetsPage } from './pages/PresetsPage';
import { AuthPage } from './pages/AuthPage';
import DemoOne from './components/ui/demo';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-vault-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
        {/* WCAG 2.1 AA Keyboard Accessible Skip Link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[999] focus:px-4 focus:py-2 focus:bg-cyan-500 focus:text-vault-950 focus:rounded-xl focus:font-bold focus:shadow-2xl focus:outline-none focus:ring-2 focus:ring-cyan-300 transition-transform"
        >
          Skip to main content
        </a>

        {/* Global Floating Animated Navigation Menu */}
        <AnimatedNavFramer />

        <main id="main-content" role="main" tabIndex={-1} className="flex-1 pt-16 pb-12 focus:outline-none">
          <Routes>
            <Route path="/" element={<WorkbenchPage />} />
            <Route path="/synthetic-lab" element={<SyntheticLabPage />} />
            <Route path="/audit-history" element={<AuditHistoryPage />} />
            <Route path="/presets" element={<PresetsPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/demo" element={<DemoOne />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
};

export default App;
