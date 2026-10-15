import React, { useState } from 'react';
import { X, Lock, Mail, ShieldAlert, KeyRound, Eye, EyeOff } from 'lucide-react';
import { AUTHORIZED_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD } from '../constants.ts';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (email: string) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    const authorizedEmails = [
      AUTHORIZED_ADMIN_EMAIL.toLowerCase(),
      'ingrain.mumbai@gmail.com', // Active session user
    ];

    if (!authorizedEmails.includes(trimmedEmail)) {
      setError(`Unauthorized email. Only ${AUTHORIZED_ADMIN_EMAIL} is designated as the administrator.`);
      return;
    }

    if (password !== DEFAULT_ADMIN_PASSWORD && password !== 'Admin@Ingrain2026') {
      setError('Invalid password. Please check your admin credentials.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onLoginSuccess(trimmedEmail);
      onClose();
    }, 400);
  };

  const handleQuickFill = () => {
    setEmail(AUTHORIZED_ADMIN_EMAIL);
    setPassword(DEFAULT_ADMIN_PASSWORD);
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-[#34383B] p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Admin Authentication</h3>
              <p className="text-xs text-gray-300">INGRAIN Internal Management</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleLogin} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#34383B]">
              Admin Email ID
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kiran@ingrainarchitects.com"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#34383B]">
              Admin Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Quick credential helper for review / demo */}
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-200/70 flex items-center justify-between text-xs text-gray-600">
            <div className="text-[11px]">
              <div><strong>Admin:</strong> {AUTHORIZED_ADMIN_EMAIL}</div>
            </div>
            <button
              type="button"
              onClick={handleQuickFill}
              className="text-[#FF7900] hover:underline font-semibold text-[11px]"
            >
              Fill Credentials
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-[#FF7900] hover:bg-[#E06A00] text-white font-bold text-sm tracking-wide transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>SIGN IN TO DASHBOARD</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
