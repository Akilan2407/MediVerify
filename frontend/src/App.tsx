import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { ShieldCheck, LogOut, Users, User, Shield, Award, Activity } from 'lucide-react';
import { authService } from './services/api';
import { Login } from './pages/Login';
import { PatientDashboard } from './pages/PatientDashboard';
import { HospitalDashboard } from './pages/HospitalDashboard';
import { InsurerDashboard } from './pages/InsurerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { User as UserType } from './types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const AppContent: React.FC = () => {
  const [user, setUser] = useState<UserType | null>(null);
  // Allow overriding role in sandbox mode for quick testing
  const [activeRole, setActiveRole] = useState<string>('');

  useEffect(() => {
    const curr = authService.getCurrentUser();
    if (curr) {
      setUser(curr);
      setActiveRole(curr.user_type);
    }
  }, []);

  const handleLoginSuccess = () => {
    const curr = authService.getCurrentUser();
    if (curr) {
      setUser(curr);
      setActiveRole(curr.user_type);
    }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setActiveRole('');
  };

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-[#080c14] text-gray-100 flex flex-col font-sans selection:bg-blue-500/30">
      {/* Background gradients */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-blue-500/[0.02] rounded-full filter blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-emerald-500/[0.02] rounded-full filter blur-[120px] pointer-events-none" />

      {/* Main Header */}
      <header className="border-b border-white/5 bg-gray-950/20 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white leading-tight">HealthClaim Verifier</h1>
              <span className="text-[10px] text-gray-500 font-mono">Blockchain Cryptographic Audit</span>
            </div>
          </div>

          {/* Sandbox Role Switcher */}
          <div className="hidden md:flex items-center gap-1 bg-black/40 border border-white/5 p-1 rounded-xl text-[10px] font-semibold">
            <span className="px-2 text-gray-500 uppercase text-[9px] tracking-wider">Sandbox View:</span>
            {[
              { id: 'patient', label: 'Patient', icon: <User className="w-3 h-3" /> },
              { id: 'hospital', label: 'Hospital', icon: <Award className="w-3 h-3" /> },
              { id: 'insurer', label: 'Insurer', icon: <Shield className="w-3 h-3" /> },
              { id: 'admin', label: 'Admin', icon: <Users className="w-3 h-3" /> },
            ].map((role) => (
              <button
                key={role.id}
                onClick={() => setActiveRole(role.id)}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1 transition ${
                  activeRole === role.id
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/10'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
                }`}
              >
                {role.icon}
                {role.label}
              </button>
            ))}
          </div>

          {/* User profile details & Logout */}
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end text-xs">
              <span className="font-semibold text-gray-200">{user.full_name}</span>
              <span className="text-[10px] text-gray-500 font-mono uppercase tracking-wider">{user.user_type} profile</span>
            </div>
            
            <button
              onClick={handleLogout}
              className="p-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-lg border border-white/5 transition"
              title="Logout Node"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full relative z-10">
        {/* Render role select drop down for mobile */}
        <div className="md:hidden mb-6 flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Select Portal View</label>
          <select
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value)}
            className="bg-black border border-white/10 rounded-lg px-3 py-2 text-xs text-gray-300 focus:outline-none focus:border-blue-500"
          >
            <option value="patient">Patient Portal</option>
            <option value="hospital">Hospital Portal</option>
            <option value="insurer">Insurer Portal</option>
            <option value="admin">Admin Portal</option>
          </select>
        </div>

        {/* Dashboard mapping */}
        {activeRole === 'patient' && <PatientDashboard currentUser={user} />}
        {activeRole === 'hospital' && <HospitalDashboard currentUser={user} />}
        {activeRole === 'insurer' && <InsurerDashboard />}
        {activeRole === 'admin' && <AdminDashboard />}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-4 text-center text-[10px] text-gray-500 bg-gray-950/10">
        <span>© 2026 HealthClaim Verifier. Linked to PostgreSQL Cryptographic Chain Validator.</span>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
      <ToastContainer 
        position="bottom-right"
        autoClose={3000}
        theme="dark"
        toastClassName="bg-gray-950 border border-white/10 text-gray-100 rounded-xl"
      />
    </QueryClientProvider>
  );
}
