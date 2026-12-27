import React, { useState } from 'react';
import { User, Mail, Phone, Lock, Eye, EyeOff, ArrowRight, LogOut, Sparkles } from 'lucide-react';
import { EmployeeRecord } from '../../types/employee';
import { getEmailValidationError, getPhoneValidationError } from '../../utils/crypto';
import { UpLoomLogo } from '../UpLoomLogo';

interface OnboardingViewProps {
  employee: EmployeeRecord;
  onComplete: (payload: {
    fullName: string;
    email: string;
    phone: string;
    newPassword?: string;
  }) => Promise<string | null>;
  onLogout: () => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  employee,
  onComplete,
  onLogout,
}) => {
  const [fullName, setFullName] = useState(employee.fullName || '');
  const [email, setEmail] = useState(employee.email || '');
  const [phone, setPhone] = useState(employee.phone || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const emailHint = email.trim() ? getEmailValidationError(email) : null;
  const phoneHint = phone.trim() ? getPhoneValidationError(phone) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    const emailErr = getEmailValidationError(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    const phoneErr = getPhoneValidationError(phone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }

    if (newPassword || confirmPassword) {
      if (newPassword.length < 8) {
        setError('New password must be at least 8 characters long.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New password and confirmation do not match.');
        return;
      }
    }

    setSaving(true);
    try {
      const err = await onComplete({
        fullName,
        email,
        phone,
        newPassword: newPassword || undefined,
      });
      if (err) setError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFC] relative flex flex-col justify-between overflow-hidden">
      <div className="absolute inset-0 bg-grid-tech opacity-25 pointer-events-none" />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[280px] bg-uploom-500/10 blur-3xl rounded-full pointer-events-none" />

      <header className="relative z-10 max-w-4xl mx-auto w-full px-4 sm:px-6 pt-6 flex items-center justify-between">
        <UpLoomLogo size="md" />
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-950 px-3 py-1.5 rounded-lg hover:bg-white border border-transparent hover:border-gray-200 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </header>

      <main className="relative z-10 flex-grow flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg">
          <div className="mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-uploom-50 border border-uploom-200/80 font-mono text-[10px] font-semibold uppercase tracking-wider text-uploom-800 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-uploom-600" />
              <span>
                First-Time Setup · {employee.role === 'manager' ? 'Manager' : employee.department}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-950">
              Complete your profile
            </h1>
            <p className="text-sm text-gray-600 mt-1.5">
              Welcome to UpLoom! Please add your personal email and personal phone number along with your full name before accessing your{' '}
              {employee.role === 'manager' ? 'Manager dashboard' : 'Sales dashboard'}.
              You can also reset your password right now.
            </p>
          </div>

          <div className="bg-white border border-gray-200/90 rounded-2xl shadow-card p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="ob-name"
                  className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                >
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="ob-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g. Rohan Sharma"
                    className="w-full pl-10 pr-4 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ob-email"
                    className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                  >
                    Personal Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="ob-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="name@gmail.com"
                      aria-invalid={Boolean(emailHint)}
                      className={`w-full pl-10 pr-3 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
                        emailHint
                          ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                          : 'border-gray-200 focus:ring-uploom-500/30 focus:border-uploom-500'
                      }`}
                    />
                  </div>
                  <p className={`text-[11px] mt-1 ${emailHint ? 'text-rose-600' : 'text-gray-500'}`}>
                    {emailHint || 'Add your personal email address.'}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="ob-phone"
                    className="block text-xs font-mono uppercase tracking-wider font-semibold text-gray-600 mb-1.5"
                  >
                    Personal Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="ob-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="+91 98765 43210"
                      aria-invalid={Boolean(phoneHint)}
                      className={`w-full pl-10 pr-3 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border rounded-xl focus:bg-white focus:outline-none focus:ring-2 ${
                        phoneHint
                          ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                          : 'border-gray-200 focus:ring-uploom-500/30 focus:border-uploom-500'
                      }`}
                    />
                  </div>
                  <p className={`text-[11px] mt-1 ${phoneHint ? 'text-rose-600' : 'text-gray-500'}`}>
                    {phoneHint || 'Add your personal phone number.'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-950">Reset Password</h2>
                    <p className="text-xs text-gray-500">
                      Optional. Leave blank to keep the password given by your admin.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800"
                  >
                    {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPasswords ? 'Hide' : 'Show'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="New password (min 8)"
                      className="w-full pl-10 pr-3 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                    />
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Confirm new password"
                      className="w-full pl-10 pr-3 py-2.5 text-sm text-gray-950 bg-[#FAFBFC] border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-uploom-500/30 focus:border-uploom-500"
                    />
                  </div>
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
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 disabled:opacity-60 active:scale-[0.99] transition-all rounded-full shadow-[0_4px_16px_-2px_rgba(0,209,178,0.4)]"
              >
                <span>{saving ? 'Saving Profile...' : 'Save Profile & Enter Dashboard'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-gray-400">
        You can update your details or reset your password anytime from your dashboard.
      </footer>
    </div>
  );
};
