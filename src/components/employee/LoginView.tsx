import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import { UpLoomLogo } from '../UpLoomLogo';

interface LoginViewProps {
  onLogin: (email: string, password: string) => Promise<string | null>;
  onBackToSite: () => void;
  modeNotice?: string;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, onBackToSite, modeNotice }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const err = await onLogin(email, password);
      if (err) setError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFFFF] via-[#FAFBFC] to-[#FFFFFF] relative flex flex-col justify-between overflow-hidden">
      {/* Subtle Background Grid & Glow */}
      <div className="absolute inset-0 bg-grid-tech opacity-30 pointer-events-none" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[300px] bg-uploom-500/10 blur-3xl rounded-full pointer-events-none" />

      {/* Minimal Portal Top Bar */}
      <header className="relative z-10 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-950 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Website</span>
        </button>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-uploom-50 border border-uploom-200/80 font-mono text-[10px] font-semibold uppercase tracking-wider text-uploom-800">
          <span className="w-1.5 h-1.5 rounded-full bg-uploom-500" />
          <span>Internal Portal</span>
        </div>
      </header>

      {/* Main Centered Auth Card */}
      <main className="relative z-10 flex-grow flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex justify-center mb-5">
              <UpLoomLogo size="lg" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-950">
              Team Management Portal
            </h1>
            <p className="text-sm text-gray-600 mt-2 max-w-sm mx-auto">
              Sign in with your UpLoom admin, manager, developer, or sales employee credentials to manage teams, projects, meeting slots, and leads.
            </p>
          </div>

          <div className="bg-white border border-gray-200/90 rounded-2xl shadow-card p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="ems-login-email"
                  className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="ems-login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="you@uploom.co.in"
                    className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ems-login-password"
                  className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="ems-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1 rounded-md"
                    aria-label={showPassword ? 'Mask password text' : 'Reveal password text'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs sm:text-sm text-rose-800 font-medium"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 active:scale-[0.99] transition-all rounded-full shadow-[0_4px_16px_-2px_rgba(0,209,178,0.4)] hover:shadow-[0_6px_22px_-2px_rgba(0,209,178,0.5)]"
              >
                <span>{isSubmitting ? 'Signing in...' : 'Sign In to Portal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-gray-100 flex items-start gap-2.5 text-xs text-gray-500 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-uploom-600 shrink-0 mt-0.5" />
              <p>
                Team accounts are provisioned by the UpLoom administrator. On your first login,
                you will be asked to confirm your name, email, phone number, and optionally set a new password.
              </p>
            </div>
          </div>

          {modeNotice && (
            <p className="text-center text-[11px] font-mono text-gray-400 mt-5">
              {modeNotice}
            </p>
          )}
        </div>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-gray-400">
        © 2026 UpLoom · Internal Employee System
      </footer>
    </div>
  );
};
