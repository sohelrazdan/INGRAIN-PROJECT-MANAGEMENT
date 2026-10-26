import React, { useState } from 'react';
import { X, KeyRound, ShieldCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { AppUser, UserSession } from '../types.ts';
import { hashPasswordWithSalt, generateRandomSalt, logAuditAction } from '../utils/authSecurity.ts';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase.ts';

interface ChangePasswordModalProps {
  isOpen: boolean;
  currentUser: UserSession;
  isMandatoryChange?: boolean;
  onClose: () => void;
  onSuccess: (updatedSession: UserSession) => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  currentUser,
  isMandatoryChange = false,
  onClose,
  onSuccess,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match. Please re-enter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const newSalt = generateRandomSalt(16);
      const newHash = await hashPasswordWithSalt(newPassword, newSalt);

      const userDocRef = doc(db, 'users', currentUser.id);
      await updateDoc(userDocRef, {
        passwordHash: newHash,
        salt: newSalt,
        mustChangePassword: false,
        updatedAt: new Date().toISOString(),
      });

      // Audit log
      await logAuditAction(
        currentUser,
        'Password Reset',
        'User',
        currentUser.id,
        `${currentUser.fullName} successfully changed their account password.`
      );

      const updatedSession: UserSession = {
        ...currentUser,
        mustChangePassword: false,
      };
      sessionStorage.setItem('ingrain_user_session', JSON.stringify(updatedSession));

      onSuccess(updatedSession);
      onClose();
    } catch (err: any) {
      console.error('Password change error:', err);
      setError(err?.message || 'Failed to update password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="bg-[#34383B] p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm font-bold">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                {isMandatoryChange ? 'Set New Password' : 'Change My Password'}
              </h3>
              <p className="text-xs text-gray-300">
                {currentUser.fullName} ({currentUser.email})
              </p>
            </div>
          </div>
          {!isMandatoryChange && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {isMandatoryChange && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>First Login / Password Reset:</strong> You are currently using a temporary password. You must set a new permanent password to continue.
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!isMandatoryChange && (
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-3 pr-9 py-2 border border-gray-300 rounded-lg text-xs focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="font-semibold text-gray-700">New Password</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full pl-3 pr-9 py-2 border border-gray-300 rounded-lg text-xs focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-gray-700">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-gray-100">
            {!isMandatoryChange && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-[#FF7900] hover:bg-[#E06A00] text-white rounded-lg font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Updating...' : 'Save New Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
