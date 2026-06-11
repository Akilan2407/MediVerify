import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, Shield, UserPlus, LogIn } from 'lucide-react';
import { authService } from '../services/api';
import { toast } from 'react-toastify';

interface LoginProps {
  onLoginSuccess: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [userType, setUserType] = useState('patient');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.warning('Please enter your email and password.');
      return;
    }

    setIsLoading(true);
    try {
      if (isRegister) {
        if (!fullName) {
          toast.warning('Please enter your full name.');
          setIsLoading(false);
          return;
        }
        await authService.register(email, password, userType, fullName);
        toast.success('Registration successful!');
      } else {
        await authService.login(email, password);
        toast.success('Login successful!');
      }
      onLoginSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (roleEmail: string) => {
    setIsLoading(true);
    try {
      await authService.login(roleEmail, 'password');
      toast.success(`Logged in as ${roleEmail.split('@')[0].toUpperCase()}`);
      onLoginSuccess();
    } catch {
      toast.error('Quick access failed. Confirm database seed credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-blue-500/5 rounded-full filter blur-[80px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emerald-500/5 rounded-full filter blur-[80px] pointer-events-none" />

      <div className="max-w-md w-full space-y-6 relative z-10">
        {/* Title Brand */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="p-3.5 bg-blue-500/10 rounded-2xl border border-blue-500/20 text-blue-400">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-1">HealthClaim Verifier</h2>
          <p className="text-xs text-gray-400">Cryptographic Blockchain Verification & Fraud Diagnostics</p>
        </div>

        {/* Form panel */}
        <div className="bg-gray-900/50 backdrop-blur-md border border-white/5 rounded-2xl p-6 shadow-2xl">
          <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wider mb-5">
            {isRegister ? 'Create Node Account' : 'Authenticate Security Node'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-semibold text-gray-500 uppercase">Full Name</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="bg-black border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-semibold text-gray-500 uppercase">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="e.g. admin@healthclaim.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500"
                />
                <Mail className="w-4 h-4 text-gray-600 absolute left-3 top-3" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-semibold text-gray-500 uppercase">Node Password</label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500"
                />
                <Lock className="w-4 h-4 text-gray-600 absolute left-3 top-3" />
              </div>
            </div>

            {isRegister && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-semibold text-gray-500 uppercase">Node Type (Role)</label>
                <select
                  value={userType}
                  onChange={(e) => setUserType(e.target.value)}
                  className="bg-black border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="patient">Patient User</option>
                  <option value="hospital">Hospital Provider</option>
                  <option value="insurer">Insurer Adjuster</option>
                  <option value="admin">System Admin</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 rounded-lg text-sm transition shadow-lg shadow-blue-500/10 mt-2 flex items-center justify-center gap-1.5"
            >
              {isRegister ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              {isLoading ? 'Processing...' : (isRegister ? 'Register' : 'Verify Credentials')}
            </button>
          </form>

          {/* Toggle form link */}
          <div className="mt-4 text-center">
            <button
              onClick={() => setIsRegister(!isRegister)}
              className="text-xs text-blue-400 hover:underline"
            >
              {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register Node"}
            </button>
          </div>
        </div>

        {/* Quick access links for demo */}
        <div className="bg-gray-900/30 border border-white/5 rounded-2xl p-4 space-y-3">
          <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest block text-center">
            🔒 Sandbox Demo Quick Access Tunnels
          </span>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => handleQuickLogin('patient@healthclaim.com')}
              className="p-2.5 bg-black/30 border border-white/5 rounded-xl hover:bg-blue-500/10 hover:border-blue-500/30 text-gray-300 hover:text-blue-300 transition text-left"
            >
              👤 Patient Portal
            </button>
            <button
              onClick={() => handleQuickLogin('hospital@healthclaim.com')}
              className="p-2.5 bg-black/30 border border-white/5 rounded-xl hover:bg-blue-500/10 hover:border-blue-500/30 text-gray-300 hover:text-blue-300 transition text-left"
            >
              🏥 Hospital Provider
            </button>
            <button
              onClick={() => handleQuickLogin('insurer@healthclaim.com')}
              className="p-2.5 bg-black/30 border border-white/5 rounded-xl hover:bg-blue-500/10 hover:border-blue-500/30 text-gray-300 hover:text-blue-300 transition text-left"
            >
              🛡️ Insurer Adjuster
            </button>
            <button
              onClick={() => handleQuickLogin('admin@healthclaim.com')}
              className="p-2.5 bg-black/30 border border-white/5 rounded-xl hover:bg-blue-500/10 hover:border-blue-500/30 text-gray-300 hover:text-blue-300 transition text-left"
            >
              💻 System Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Login;
