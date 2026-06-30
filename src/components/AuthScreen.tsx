import React, { useState } from 'react';
import { authenticateUser, registerUser } from '../utils/userAuth';
import { Layers, ShieldCheck, Mail, Lock, User, Briefcase, ChevronRight, CheckCircle, Info, HelpCircle } from 'lucide-react';

interface AuthScreenProps {
  onLoginSuccess: () => void;
}

export default function AuthScreen({ onLoginSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'citizen' | 'authority'>('citizen');
  const [department, setDepartment] = useState('Department of Transportation');
  
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    // Minor delay to simulate secure authentication handshake
    setTimeout(() => {
      try {
        if (isLogin) {
          const res = authenticateUser(email, password);
          if (res.success) {
            onLoginSuccess();
          } else {
            setError(res.error || "Authentication failed.");
          }
        } else {
          // Signup flow
          if (!name.trim()) {
            setError("Full name is required.");
            setIsSubmitting(false);
            return;
          }
          if (!email.trim() || !email.includes('@')) {
            setError("A valid email address is required.");
            setIsSubmitting(false);
            return;
          }
          if (password.length < 4) {
            setError("Password must be at least 4 characters.");
            setIsSubmitting(false);
            return;
          }

          const res = registerUser(name, email, password, role, role === 'authority' ? department : undefined);
          if (res.success) {
            if (res.status === 'pending') {
              setSuccessMessage(`Officer request submitted! Your account is pending review by the Chief Admin. No duplicate requests will be permitted.`);
              // Clear fields
              setName('');
              setEmail('');
              setPassword('');
            } else {
              setSuccessMessage(`Account created successfully! Welcome to the civic force, ${name}. Logging you in...`);
              setTimeout(() => {
                onLoginSuccess();
              }, 1500);
            }
          } else {
            setError(res.error || "Registration failed.");
          }
        }
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred.");
      } finally {
        setIsSubmitting(false);
      }
    }, 600);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200 grid grid-cols-1 md:grid-cols-12">
        
        {/* Left Side: Editorial Banner */}
        <div className="md:col-span-5 bg-gradient-to-br from-indigo-700 to-indigo-900 p-8 text-white flex flex-col justify-between text-left relative overflow-hidden">
          {/* Subtle Vector Backdrops */}
          <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-indigo-600 opacity-20 blur-xl" />
          <div className="absolute -left-10 -top-10 w-44 h-44 rounded-full bg-indigo-500 opacity-15 blur-xl" />
          
          <div className="space-y-6 z-10">
            <div className="inline-flex p-3 bg-white/10 rounded-2xl backdrop-blur-md">
              <Layers className="w-6 h-6 text-indigo-200" />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-2xl font-black tracking-tight font-display">CivicPulse AI</h2>
              <p className="text-xs text-indigo-200 font-semibold uppercase tracking-wider font-mono">
                Municipal Works Dispatch & Public Trust Portal
              </p>
            </div>
            
            <p className="text-xs text-indigo-100/90 leading-relaxed font-medium">
              Join our active community-led framework to instantly record infrastructure disruptions, track works department dispatch updates, and build municipal SLAs collaboratively.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-indigo-600/50 space-y-4 z-10">
            <div className="flex items-start gap-3 text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white leading-none">RBAC Secured Workspace</p>
                <p className="text-[10px] text-indigo-200 mt-1 leading-normal">
                  Dedicated permissions for Citizens, Field Officers, and Municipal Chiefs.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Interactive Authentication Form */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center text-left">
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-slate-800 tracking-tight font-display">
                {isLogin ? 'Sign in to CivicPulse' : 'Create an Account'}
              </h3>
              <p className="text-xs text-slate-400 mt-1 font-medium">
                {isLogin ? 'Please enter your credentials to access the console' : 'Register to participate in municipal oversight'}
              </p>
            </div>

            {/* Error or Success banners */}
            {error && (
              <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-xs text-red-700 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="leading-normal font-medium">{error}</p>
              </div>
            )}

            {successMessage && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-800 flex items-start gap-2.5">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <p className="leading-normal font-medium">{successMessage}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider font-mono mb-1.5">
                    Your Name
                  </label>
                  <div className="relative rounded-xl shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                      placeholder="Sarah Jenkins"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider font-mono mb-1.5">
                  Email Address
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                    placeholder="sarah@civicpulse.org"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider font-mono mb-1.5">
                  Password
                </label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              {!isLogin && (
                <div className="space-y-4 pt-1.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider font-mono mb-1.5">
                      Account Role
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setRole('citizen')}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold text-center cursor-pointer transition ${
                          role === 'citizen'
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        👤 Citizen Guard
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('authority')}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold text-center cursor-pointer transition relative ${
                          role === 'authority'
                            ? 'bg-amber-50 border-amber-200 text-amber-700 shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        👮 Municipal Officer
                        <span className="absolute -top-1.5 -right-1 bg-red-100 text-red-700 border border-red-200 text-[8px] px-1 py-0.2 rounded-full font-bold">
                          Admin Approval
                        </span>
                      </button>
                    </div>
                  </div>

                  {role === 'authority' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider font-mono mb-1.5">
                        Assigned Municipal Department
                      </label>
                      <div className="relative rounded-xl shadow-sm">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Briefcase className="h-4 w-4 text-slate-400" />
                        </div>
                        <select
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition bg-white cursor-pointer"
                        >
                          <option value="Department of Transportation">Department of Transportation</option>
                          <option value="Water and Power Utility">Water and Power Utility</option>
                          <option value="Department of Street Lighting">Department of Street Lighting</option>
                          <option value="Environmental Protection Board">Environmental Protection Board</option>
                          <option value="Community Infrastructure Services">Community Infrastructure Services</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? 'Authenticating...' : isLogin ? 'Sign In Console' : 'Register Account'}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="text-center pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError(null);
                  setSuccessMessage(null);
                }}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-bold transition cursor-pointer"
              >
                {isLogin
                  ? "Don't have an account? Sign up here"
                  : 'Already registered? Return to login'}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
