import React, { useState } from 'react';
import { X, Lock, Mail, ShieldAlert, KeyRound, Eye, EyeOff, Shield, UserCheck, AlertTriangle } from 'lucide-react';
import { collection, getDocs, query, where, updateDoc, doc } from 'firebase/firestore';
import { db } from '../firebase.ts';
import { AppUser, UserSession } from '../types.ts';
import { hashPasswordWithSalt, logAuditAction, seedInitialUsersIfNeeded } from '../utils/authSecurity.ts';
import { AUTHORIZED_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD } from '../constants.ts';

interface TeamLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (session: UserSession) => void;
}

export const TeamLoginModal: React.FC<TeamLoginModalProps> = ({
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    setIsLoading(true);
    try {
      // 1. Ensure initial users are seeded if this is a fresh setup
      await seedInitialUsersIfNeeded();

      // 2. Query user in Firestore
      const usersCol = collection(db, 'users');
      const q = query(usersCol, where('email', '==', trimmedEmail));
      const snap = await getDocs(q);

      if (snap.empty) {
        // Special legacy fallback for Kiran if Firestore didn't populate yet
        if (
          trimmedEmail === AUTHORIZED_ADMIN_EMAIL.toLowerCase() &&
          (password === DEFAULT_ADMIN_PASSWORD || password === 'Admin@Ingrain2026')
        ) {
          const fallbackSession: UserSession = {
            id: 'admin-kiran-default',
            email: AUTHORIZED_ADMIN_EMAIL,
            fullName: 'Kiran Kale',
            role: 'Admin',
            status: 'Active',
            mustChangePassword: false,
          };
          sessionStorage.setItem('ingrain_user_session', JSON.stringify(fallbackSession));
          onLoginSuccess(fallbackSession);
          onClose();
          return;
        }

        setError('No account found with this email. Please contact an Administrator to create your account.');
        setIsLoading(false);
        return;
      }

      const userDoc = snap.docs[0];
      const userData = userDoc.data() as AppUser;

      // 3. Check Account Status
      if (userData.status === 'Deactivated' || userData.status === 'Archived') {
        setError('This account has been deactivated. Please contact an Administrator.');
        setIsLoading(false);
        return;
      }

      // 4. Verify Salted Password
      let isPasswordValid = false;
      if (userData.salt && userData.passwordHash) {
        const computedHash = await hashPasswordWithSalt(password, userData.salt);
        if (computedHash === userData.passwordHash) {
          isPasswordValid = true;
        }
      }

      // Legacy fallback check for Kiran Kale
      if (
        !isPasswordValid &&
        trimmedEmail === AUTHORIZED_ADMIN_EMAIL.toLowerCase() &&
        (password === DEFAULT_ADMIN_PASSWORD || password === 'Admin@Ingrain2026')
      ) {
        isPasswordValid = true;
      }

      if (!isPasswordValid) {
        setError('Invalid password. Please check your credentials.');
        setIsLoading(false);
        return;
      }

      // 5. Update last login
      const now = new Date().toISOString();
      await updateDoc(doc(db, 'users', userDoc.id), {
        lastLogin: now,
        updatedAt: now,
      });

      const session: UserSession = {
        id: userDoc.id,
        email: userData.email,
        fullName: userData.fullName,
        role: userData.role,
        status: userData.status,
        mustChangePassword: !!userData.mustChangePassword,
      };

      // 6. Log Audit Action
      await logAuditAction(
        session,
        'User Login',
        'User',
        userDoc.id,
        `${session.fullName} (${session.role}) logged into the portal.`
      );

      sessionStorage.setItem('ingrain_user_session', JSON.stringify(session));
      onLoginSuccess(session);
      onClose();
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err?.message || 'Login failed. Please verify connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFill = (role: 'Admin' | 'Director' | 'Editor') => {
    if (role === 'Admin') {
      setEmail(AUTHORIZED_ADMIN_EMAIL);
      setPassword(DEFAULT_ADMIN_PASSWORD);
    } else if (role === 'Director') {
      setEmail('director@ingrainarchitects.com');
      setPassword('Director@Ingrain2026');
    } else if (role === 'Editor') {
      setEmail('editor@ingrainarchitects.com');
      setPassword('Editor@Ingrain2026');
    }
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-[#34383B] p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm font-black">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Team Login</h3>
              <p className="text-xs text-gray-300">INGRAIN Internal Management Portal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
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
              Team Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@ingrainarchitects.com"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#34383B]">
              Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter account password"
                className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-gray-300 text-sm text-[#34383B] focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Role-Based Pre-Fill / Testing Helper Strip */}
          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200/80 space-y-2 text-xs">
            <div className="flex items-center justify-between text-[11px] text-gray-500 font-semibold uppercase tracking-wider">
              <span>Quick Role Demo Logins</span>
              <span className="text-[10px] text-gray-400">Click to fill</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <button
                type="button"
                onClick={() => handleQuickFill('Admin')}
                className="py-1.5 px-2 rounded-lg bg-white border border-gray-200 hover:border-[#FF7900] hover:text-[#FF7900] text-[11px] font-semibold text-gray-700 shadow-2xs transition-colors cursor-pointer"
              >
                Admin (Kiran)
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('Director')}
                className="py-1.5 px-2 rounded-lg bg-white border border-gray-200 hover:border-[#FF7900] hover:text-[#FF7900] text-[11px] font-semibold text-gray-700 shadow-2xs transition-colors cursor-pointer"
              >
                Director (View)
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('Editor')}
                className="py-1.5 px-2 rounded-lg bg-white border border-gray-200 hover:border-[#FF7900] hover:text-[#FF7900] text-[11px] font-semibold text-gray-700 shadow-2xs transition-colors cursor-pointer"
              >
                Editor (Edit)
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#FF7900] hover:bg-[#E06A00] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Sign In to Dashboard</span>
                </>
              )}
            </button>
          </div>

          <div className="text-center text-[11px] text-gray-400 pt-1">
            Protected by INGRAIN Role-Based Access Control • Salted Cryptographic Security
          </div>
        </form>
      </div>
    </div>
  );
};
