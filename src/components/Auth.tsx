import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Mail, User, Shield, ArrowRight, Loader2 } from 'lucide-react';

interface AuthProps {
  onSuccess: (user: any, token: string) => void;
}

export function Auth({ onSuccess }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Customer'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const body = isLogin ? { email: formData.email, password: formData.password } : formData;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');

      onSuccess(data.user, data.token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600 rounded-full blur-[120px]"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white border border-slate-800 shadow-2xl rounded-sm overflow-hidden z-10"
      >
        <div className="bg-slate-950 p-8 border-b border-slate-800">
          <div className="w-12 h-12 bg-indigo-600 rounded-sm flex items-center justify-center mb-6">
            <Shield className="text-white" size={24} />
          </div>
          <h2 className="text-2xl font-bold text-white uppercase tracking-tight">
            {isLogin ? 'Access Portal' : 'Establish Identity'}
          </h2>
          <p className="text-slate-400 text-xs mt-2 uppercase tracking-widest font-mono">
            {isLogin ? 'Credentials Required for System Access' : 'Create New Service Profile'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded text-rose-500 text-[10px] font-bold uppercase tracking-widest">
              Error: {error}
            </div>
          )}

          {!isLogin && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full h-11 pl-10 pr-4 border border-slate-200 rounded-sm text-xs font-medium focus:outline-none focus:border-indigo-600 transition-all"
                  placeholder="John Doe"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
              <input 
                type="email" 
                required
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full h-11 pl-10 pr-4 border border-slate-200 rounded-sm text-xs font-medium focus:outline-none focus:border-indigo-600 transition-all"
                placeholder="operator@nexus.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Encryption Key</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
              <input 
                type="password" 
                required
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                className="w-full h-11 pl-10 pr-4 border border-slate-200 rounded-sm text-xs font-medium focus:outline-none focus:border-indigo-600 transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>

          {!isLogin && (
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Access Tier</label>
              <select 
                value={formData.role}
                onChange={e => setFormData({ ...formData, role: e.target.value })}
                className="w-full h-11 px-4 border border-slate-200 rounded-sm text-xs font-medium focus:outline-none focus:border-indigo-600 transition-all"
              >
                <option value="Customer">Standard User</option>
                <option value="Admin">System Administrator</option>
              </select>
            </div>
          )}

          <button 
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-indigo-600 text-white rounded-sm text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-slate-900 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={16} />
            ) : (
              <>
                {isLogin ? 'Infiltrate System' : 'Provision Access'}
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        <div className="bg-slate-50 p-6 border-t border-slate-100 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-[9px] font-bold text-center uppercase tracking-widest text-slate-300">Quick Portal Access</p>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => {
                  setFormData({ ...formData, email: 'admin@nexus.com', password: 'password123' });
                  setIsLogin(true);
                }}
                className="py-2 bg-white border border-slate-200 rounded-sm text-[9px] font-bold uppercase tracking-widest text-slate-500 hover:border-indigo-600 hover:text-indigo-600 transition-all shadow-sm"
              >
                Admin Deck
              </button>
              <button 
                onClick={() => {
                  setFormData({ ...formData, email: 'user@nexus.com', password: 'password123' });
                  setIsLogin(true);
                }}
                className="py-2 bg-white border border-slate-200 rounded-sm text-[9px] font-bold uppercase tracking-widest text-slate-500 hover:border-indigo-600 hover:text-indigo-600 transition-all shadow-sm"
              >
                User Terminal
              </button>
            </div>
          </div>
          
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-600 transition-colors text-center"
          >
            {isLogin ? 'Registration Required?' : 'Existing Identity found?'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
