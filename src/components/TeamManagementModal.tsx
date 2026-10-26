import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Users,
  UserPlus,
  Shield,
  KeyRound,
  UserX,
  UserCheck,
  Trash2,
  Edit3,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Activity,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  addDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from '../firebase.ts';
import { AppUser, UserRole, UserStatus, UserSession, AuditLogRecord } from '../types.ts';
import {
  hashPasswordWithSalt,
  generateRandomSalt,
  generateRandomPassword,
  logAuditAction,
} from '../utils/authSecurity.ts';
import { formatDateTime } from '../utils/formatters.ts';

interface TeamManagementModalProps {
  isOpen: boolean;
  currentUser: UserSession;
  onClose: () => void;
}

type TeamViewTab = 'users' | 'audit_logs';

export const TeamManagementModal: React.FC<TeamManagementModalProps> = ({
  isOpen,
  currentUser,
  onClose,
}) => {
  // Active Tab
  const [activeTab, setActiveTab] = useState<TeamViewTab>('users');

  // Firestore Live State
  const [users, setUsers] = useState<AppUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingLogs, setIsLoadingLogs] = useState(true);

  // Filters & Search for Users
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Filters & Search for Audit Logs
  const [auditSearch, setAuditSearch] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState<string>('All');

  // Sub-modal states
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [resettingUser, setResettingUser] = useState<AppUser | null>(null);
  const [actionConfirmUser, setActionConfirmUser] = useState<{
    user: AppUser;
    action: 'deactivate' | 'activate' | 'remove';
  } | null>(null);

  // Form states for Add User
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('Editor');
  const [newTempPassword, setNewTempPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [addUserError, setAddUserError] = useState('');
  const [createdTempPasswordNotice, setCreatedTempPasswordNotice] = useState<{
    email: string;
    tempPass: string;
  } | null>(null);

  // Form states for Edit User
  const [editFullName, setEditFullName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('Editor');

  // Form states for Password Reset
  const [customResetPassword, setCustomResetPassword] = useState('');
  const [showCustomResetPassword, setShowCustomResetPassword] = useState(false);
  const [resetSuccessNotice, setResetSuccessNotice] = useState<{
    userName: string;
    tempPass: string;
  } | null>(null);

  // Copy-to-clipboard feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // -------------------------------------------------------------
  // Real-time Firestore Subscriptions
  // -------------------------------------------------------------
  useEffect(() => {
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const uList: AppUser[] = [];
        snap.forEach((d) => {
          const data = d.data();
          uList.push({
            id: d.id,
            fullName: data.fullName || '',
            email: data.email || '',
            role: data.role || 'Editor',
            status: data.status || 'Active',
            passwordHash: data.passwordHash || '',
            salt: data.salt || '',
            mustChangePassword: data.mustChangePassword || false,
            lastLogin: data.lastLogin,
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt,
            createdBy: data.createdBy,
          });
        });
        // Sort admins first, then by name
        uList.sort((a, b) => {
          if (a.role === 'Admin' && b.role !== 'Admin') return -1;
          if (b.role === 'Admin' && a.role !== 'Admin') return 1;
          return a.fullName.localeCompare(b.fullName);
        });
        setUsers(uList);
        setIsLoadingUsers(false);
      },
      (err) => {
        console.error('Error fetching users:', err);
        setIsLoadingUsers(false);
      }
    );

    // Fetch latest 100 audit logs
    const auditQuery = query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'), limit(150));
    const unsubAudit = onSnapshot(
      auditQuery,
      (snap) => {
        const logs: AuditLogRecord[] = [];
        snap.forEach((d) => {
          const data = d.data();
          logs.push({
            id: d.id,
            userId: data.userId || '',
            userName: data.userName || 'System',
            userEmail: data.userEmail || '',
            userRole: data.userRole || 'Admin',
            action: data.action || 'User Login',
            entity: data.entity || 'User',
            entityId: data.entityId || '',
            details: data.details || '',
            previousValue: data.previousValue,
            updatedValue: data.updatedValue,
            timestamp: data.timestamp || new Date().toISOString(),
          });
        });
        setAuditLogs(logs);
        setIsLoadingLogs(false);
      },
      (err) => {
        console.error('Error fetching audit logs:', err);
        setIsLoadingLogs(false);
      }
    );

    return () => {
      unsubUsers();
      unsubAudit();
    };
  }, []);

  // -------------------------------------------------------------
  // Filtered Users
  // -------------------------------------------------------------
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // Exclude archived by default unless status filter matches
      if (statusFilter === 'All' && u.status === 'Archived') return false;
      if (statusFilter !== 'All' && u.status !== statusFilter) return false;
      if (roleFilter !== 'All' && u.role !== roleFilter) return false;

      if (userSearch.trim()) {
        const q = userSearch.toLowerCase();
        const matchName = u.fullName.toLowerCase().includes(q);
        const matchEmail = u.email.toLowerCase().includes(q);
        return matchName || matchEmail;
      }
      return true;
    });
  }, [users, userSearch, roleFilter, statusFilter]);

  // Active Admin count check for safeguard
  const activeAdminCount = useMemo(() => {
    return users.filter((u) => u.role === 'Admin' && u.status === 'Active').length;
  }, [users]);

  // -------------------------------------------------------------
  // Filtered Audit Logs
  // -------------------------------------------------------------
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((l) => {
      if (auditActionFilter !== 'All' && l.action !== auditActionFilter) return false;
      if (auditSearch.trim()) {
        const q = auditSearch.toLowerCase();
        return (
          l.userName.toLowerCase().includes(q) ||
          l.userEmail.toLowerCase().includes(q) ||
          l.details?.toLowerCase().includes(q) ||
          l.entityId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, auditSearch, auditActionFilter]);

  // -------------------------------------------------------------
  // Handlers: Add User
  // -------------------------------------------------------------
  const handleOpenAddUser = () => {
    setNewFullName('');
    setNewEmail('');
    setNewRole('Editor');
    setNewTempPassword(generateRandomPassword(10));
    setAddUserError('');
    setShowAddUserModal(true);
  };

  const handleAddUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddUserError('');

    const trimmedEmail = newEmail.trim().toLowerCase();
    const trimmedName = newFullName.trim();

    if (!trimmedEmail || !trimmedName) {
      setAddUserError('Name and email are required.');
      return;
    }

    // Check unique email
    const exists = users.some((u) => u.email.toLowerCase() === trimmedEmail && u.status !== 'Archived');
    if (exists) {
      setAddUserError(`An account with email ${trimmedEmail} already exists.`);
      return;
    }

    try {
      const salt = generateRandomSalt(16);
      const passwordHash = await hashPasswordWithSalt(newTempPassword, salt);
      const now = new Date().toISOString();

      const userRecord = {
        fullName: trimmedName,
        email: trimmedEmail,
        role: newRole,
        status: 'Active' as UserStatus,
        passwordHash,
        salt,
        mustChangePassword: true, // Mandatory change on first login
        createdAt: now,
        updatedAt: now,
        createdBy: `${currentUser.fullName} (${currentUser.email})`,
      };

      const docRef = await addDoc(collection(db, 'users'), userRecord);

      // Audit log
      await logAuditAction(
        currentUser,
        'User Creation',
        'User',
        docRef.id,
        `Created new user ${trimmedName} (${trimmedEmail}) with role ${newRole}.`,
        undefined,
        { email: trimmedEmail, role: newRole, status: 'Active' }
      );

      setCreatedTempPasswordNotice({
        email: trimmedEmail,
        tempPass: newTempPassword,
      });
      setShowAddUserModal(false);
    } catch (err: any) {
      console.error('Failed to create user:', err);
      setAddUserError(err?.message || 'Failed to create user. Please try again.');
    }
  };

  // -------------------------------------------------------------
  // Handlers: Edit User (Name, Role)
  // -------------------------------------------------------------
  const handleOpenEditUser = (u: AppUser) => {
    setEditingUser(u);
    setEditFullName(u.fullName);
    setEditRole(u.role);
  };

  const handleEditUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    // Check if demoting the final active admin
    if (editingUser.role === 'Admin' && editRole !== 'Admin' && activeAdminCount <= 1) {
      alert('Cannot change role: System requires at least one active Administrator.');
      return;
    }

    try {
      const userRef = doc(db, 'users', editingUser.id);
      const isRoleChange = editingUser.role !== editRole;
      const prev = { fullName: editingUser.fullName, role: editingUser.role };
      const next = { fullName: editFullName.trim(), role: editRole };

      await updateDoc(userRef, {
        fullName: editFullName.trim(),
        role: editRole,
        updatedAt: new Date().toISOString(),
      });

      if (isRoleChange) {
        await logAuditAction(
          currentUser,
          'User Role Changes',
          'User',
          editingUser.id,
          `Changed role for ${editingUser.fullName} from ${editingUser.role} to ${editRole}.`,
          prev,
          next
        );
      } else {
        await logAuditAction(
          currentUser,
          'User Role Changes',
          'User',
          editingUser.id,
          `Updated details for ${editingUser.fullName}.`,
          prev,
          next
        );
      }

      setEditingUser(null);
    } catch (err: any) {
      console.error('Failed to update user:', err);
      alert('Failed to update user details.');
    }
  };

  // -------------------------------------------------------------
  // Handlers: Reset Password
  // -------------------------------------------------------------
  const handleOpenResetPassword = (u: AppUser) => {
    setResettingUser(u);
    setCustomResetPassword(generateRandomPassword(10));
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingUser) return;

    try {
      const newSalt = generateRandomSalt(16);
      const newHash = await hashPasswordWithSalt(customResetPassword, newSalt);

      const userRef = doc(db, 'users', resettingUser.id);
      await updateDoc(userRef, {
        passwordHash: newHash,
        salt: newSalt,
        mustChangePassword: true, // Force reset on their next login
        updatedAt: new Date().toISOString(),
      });

      await logAuditAction(
        currentUser,
        'Password Reset',
        'User',
        resettingUser.id,
        `Admin ${currentUser.fullName} reset password for ${resettingUser.fullName} (${resettingUser.email}).`
      );

      setResetSuccessNotice({
        userName: resettingUser.fullName,
        tempPass: customResetPassword,
      });
      setResettingUser(null);
    } catch (err: any) {
      console.error('Failed to reset password:', err);
      alert('Failed to reset password.');
    }
  };

  // -------------------------------------------------------------
  // Handlers: Activate, Deactivate, Remove (Archival)
  // -------------------------------------------------------------
  const handleExecuteActionConfirm = async () => {
    if (!actionConfirmUser) return;
    const { user, action } = actionConfirmUser;

    // Safeguards for the last active Admin
    if (user.role === 'Admin' && activeAdminCount <= 1 && (action === 'deactivate' || action === 'remove')) {
      alert('Action blocked: Cannot deactivate or remove the only remaining active Administrator.');
      setActionConfirmUser(null);
      return;
    }

    try {
      const userRef = doc(db, 'users', user.id);
      const now = new Date().toISOString();

      if (action === 'deactivate') {
        await updateDoc(userRef, {
          status: 'Deactivated' as UserStatus,
          updatedAt: now,
        });
        await logAuditAction(
          currentUser,
          'User Deactivation',
          'User',
          user.id,
          `Deactivated account for ${user.fullName} (${user.email}).`,
          { status: 'Active' },
          { status: 'Deactivated' }
        );
      } else if (action === 'activate') {
        await updateDoc(userRef, {
          status: 'Active' as UserStatus,
          updatedAt: now,
        });
        await logAuditAction(
          currentUser,
          'User Activation',
          'User',
          user.id,
          `Activated account for ${user.fullName} (${user.email}).`,
          { status: 'Deactivated' },
          { status: 'Active' }
        );
      } else if (action === 'remove') {
        // Soft delete / archival to preserve audit trails & references
        await updateDoc(userRef, {
          status: 'Archived' as UserStatus,
          updatedAt: now,
        });
        await logAuditAction(
          currentUser,
          'User Removal',
          'User',
          user.id,
          `Archived user account for ${user.fullName} (${user.email}). Historical edit records preserved.`,
          { status: user.status },
          { status: 'Archived' }
        );
      }
      setActionConfirmUser(null);
    } catch (err: any) {
      console.error(`Failed to ${action} user:`, err);
      alert(`Failed to ${action} user. Please try again.`);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-gray-200 my-auto text-[#34383B]">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[#34383B] text-white rounded-t-2xl flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm font-black">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-wider text-[#FF7900] font-semibold">
                  Internal Governance
                </span>
                <span className="text-gray-400">•</span>
                <span className="text-xs text-gray-300">Admin Only</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                <span>Team & Role-Based Access Control</span>
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Notification Notices */}
        {createdTempPasswordNotice && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-3 flex items-center justify-between gap-3 text-xs text-emerald-900 shrink-0 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Account created for <strong>{createdTempPasswordNotice.email}</strong>. Temporary password:{' '}
                <code className="bg-emerald-100 px-2 py-0.5 rounded font-mono font-bold text-emerald-950">
                  {createdTempPasswordNotice.tempPass}
                </code>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyToClipboard(createdTempPasswordNotice.tempPass, 'temp_created')}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-medium flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'temp_created' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'temp_created' ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedTempPasswordNotice(null)}
                className="text-emerald-700 hover:text-emerald-900 font-bold ml-2 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {resetSuccessNotice && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 flex items-center justify-between gap-3 text-xs text-amber-900 shrink-0 animate-in fade-in">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Password reset for <strong>{resetSuccessNotice.userName}</strong>. Temporary password:{' '}
                <code className="bg-amber-100 px-2 py-0.5 rounded font-mono font-bold text-amber-950">
                  {resetSuccessNotice.tempPass}
                </code>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyToClipboard(resetSuccessNotice.tempPass, 'reset_success')}
                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-medium flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'reset_success' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'reset_success' ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => setResetSuccessNotice(null)}
                className="text-amber-700 hover:text-amber-900 font-bold ml-2 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center justify-between px-6 bg-gray-100 border-b border-gray-200 text-xs shrink-0 select-none">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`py-3 px-4 font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'users'
                  ? 'border-[#FF7900] text-[#FF7900] bg-white'
                  : 'border-transparent text-gray-600 hover:text-[#34383B]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>All Users ({users.filter((u) => u.status !== 'Archived').length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audit_logs')}
              className={`py-3 px-4 font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'audit_logs'
                  ? 'border-[#FF7900] text-[#FF7900] bg-white'
                  : 'border-transparent text-gray-600 hover:text-[#34383B]'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>User Activity & Audit History</span>
              <span className="px-1.5 py-0.2 bg-gray-200 text-gray-700 rounded-full text-[10px]">
                {auditLogs.length}
              </span>
            </button>
          </div>

          {activeTab === 'users' && (
            <button
              type="button"
              onClick={handleOpenAddUser}
              className="my-1.5 px-3.5 py-1.5 bg-[#FF7900] hover:bg-[#E06A00] text-white rounded-lg font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Add User</span>
            </button>
          )}
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: USERS LIST */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              {/* Search & Filters */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200 text-xs">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search by full name or email address..."
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg bg-white text-xs focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className="text-gray-500 font-medium">Role:</span>
                    <select
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value)}
                      className="px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white text-xs font-semibold focus:border-[#FF7900] focus:outline-none"
                    >
                      <option value="All">All Roles</option>
                      <option value="Admin">Admin</option>
                      <option value="Director">Director</option>
                      <option value="Editor">Editor</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1">
                    <span className="text-gray-500 font-medium">Status:</span>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white text-xs font-semibold focus:border-[#FF7900] focus:outline-none"
                    >
                      <option value="All">Active & Inactive</option>
                      <option value="Active">Active Only</option>
                      <option value="Deactivated">Deactivated</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Users Table */}
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-[#34383B] text-white">
                    <tr>
                      <th className="p-3 font-semibold">1. Full Name</th>
                      <th className="p-3 font-semibold">2. Email Address</th>
                      <th className="p-3 font-semibold">3. Role</th>
                      <th className="p-3 font-semibold">4. Account Status</th>
                      <th className="p-3 font-semibold">5. Created Date</th>
                      <th className="p-3 font-semibold">6. Last Login</th>
                      <th className="p-3 font-semibold text-center">7. Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-gray-500">
                          No team members found matching your search.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u, idx) => {
                        const rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50';
                        const isSelf = u.email.toLowerCase() === currentUser.email.toLowerCase();

                        return (
                          <tr key={u.id} className={`${rowBg} hover:bg-orange-50/40 transition-colors`}>
                            {/* Full Name */}
                            <td className="p-3 font-bold text-[#34383B] flex items-center gap-2">
                              <span>{u.fullName}</span>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] bg-orange-100 text-[#FF7900] font-bold">
                                  You
                                </span>
                              )}
                              {u.mustChangePassword && (
                                <span
                                  className="px-1.5 py-0.5 rounded text-[10px] bg-amber-100 text-amber-800 font-semibold"
                                  title="Temporary password pending user update"
                                >
                                  Temp Pwd
                                </span>
                              )}
                            </td>

                            {/* Email */}
                            <td className="p-3 text-gray-700 font-mono text-[11px]">{u.email}</td>

                            {/* Role */}
                            <td className="p-3">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                  u.role === 'Admin'
                                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                    : u.role === 'Director'
                                    ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                {u.role}
                              </span>
                            </td>

                            {/* Status */}
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                                  u.status === 'Active'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : u.status === 'Deactivated'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-gray-200 text-gray-600'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    u.status === 'Active'
                                      ? 'bg-emerald-500'
                                      : u.status === 'Deactivated'
                                      ? 'bg-red-500'
                                      : 'bg-gray-400'
                                  }`}
                                />
                                {u.status}
                              </span>
                            </td>

                            {/* Created Date */}
                            <td className="p-3 text-gray-500 text-[11px]">
                              {formatDateTime(u.createdAt)}
                            </td>

                            {/* Last Login */}
                            <td className="p-3 text-gray-500 text-[11px]">
                              {u.lastLogin ? formatDateTime(u.lastLogin) : 'Never'}
                            </td>

                            {/* Actions */}
                            <td className="p-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                {/* Edit */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditUser(u)}
                                  className="p-1.5 text-gray-500 hover:text-[#34383B] hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
                                  title="Edit Name & Role"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>

                                {/* Reset Password */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenResetPassword(u)}
                                  className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-md transition-colors cursor-pointer"
                                  title="Reset Password"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                </button>

                                {/* Activate / Deactivate Toggle */}
                                {u.status === 'Active' ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActionConfirmUser({ user: u, action: 'deactivate' })
                                    }
                                    disabled={u.role === 'Admin' && activeAdminCount <= 1}
                                    className="p-1.5 text-amber-600 hover:text-amber-800 hover:bg-amber-50 rounded-md transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                    title="Deactivate User"
                                  >
                                    <UserX className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActionConfirmUser({ user: u, action: 'activate' })
                                    }
                                    className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                                    title="Activate User"
                                  >
                                    <UserCheck className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                {/* Remove / Archive */}
                                <button
                                  type="button"
                                  onClick={() => setActionConfirmUser({ user: u, action: 'remove' })}
                                  disabled={u.role === 'Admin' && activeAdminCount <= 1}
                                  className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                  title="Remove / Archive User"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Exact 3 Roles Permission Matrix Reference */}
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs space-y-2">
                <span className="font-bold text-gray-700 uppercase tracking-wider block">
                  INGRAIN Role Authority Matrix
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                  <div className="bg-white p-3 rounded-lg border border-purple-200">
                    <span className="font-bold text-purple-900 block">ADMIN</span>
                    <p className="text-[11px] text-gray-600 mt-0.5">
                      Full Control. Can manage projects, financial figures, fees, expenses, user accounts, password resets, roles, and Excel bulk imports.
                    </p>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-blue-200">
                    <span className="font-bold text-blue-900 block">DIRECTOR</span>
                    <p className="text-[11px] text-gray-600 mt-0.5">
                      Read-Only Authority. Can view all projects, clients, fees, expenses, forecasts, man-hours, and export reports. All edit controls disabled.
                    </p>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-emerald-200">
                    <span className="font-bold text-emerald-900 block">EDITOR</span>
                    <p className="text-[11px] text-gray-600 mt-0.5">
                      Operational Control. Can register, edit projects, update fees, log payments & expenses, man-hours, and progress. Cannot delete or manage users.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AUDIT LOGS */}
          {activeTab === 'audit_logs' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200 text-xs">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Search audit trail by user, action, details or project ID..."
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg bg-white text-xs focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-gray-500 font-medium">Filter Action:</span>
                  <select
                    value={auditActionFilter}
                    onChange={(e) => setAuditActionFilter(e.target.value)}
                    className="px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white text-xs font-semibold focus:border-[#FF7900] focus:outline-none"
                  >
                    <option value="All">All Actions</option>
                    <option value="User Login">User Login</option>
                    <option value="User Creation">User Creation</option>
                    <option value="User Role Changes">User Role Changes</option>
                    <option value="Password Reset">Password Reset</option>
                    <option value="User Deactivation">User Deactivation</option>
                    <option value="Project Creation">Project Creation</option>
                    <option value="Project Editing">Project Editing</option>
                    <option value="Fee Changes">Fee Changes</option>
                    <option value="Payment Updates">Payment Updates</option>
                    <option value="Expense Updates">Expense Updates</option>
                    <option value="Progress Updates">Progress Updates</option>
                    <option value="Man-Hour Updates">Man-Hour Updates</option>
                    <option value="Project Deletion">Project Deletion</option>
                    <option value="Excel Import">Excel Import</option>
                  </select>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-[#34383B] text-white">
                    <tr>
                      <th className="p-3 font-semibold">Timestamp</th>
                      <th className="p-3 font-semibold">User</th>
                      <th className="p-3 font-semibold">Role</th>
                      <th className="p-3 font-semibold">Action</th>
                      <th className="p-3 font-semibold">Entity</th>
                      <th className="p-3 font-semibold">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredAuditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-gray-500">
                          No audit activity records found.
                        </td>
                      </tr>
                    ) : (
                      filteredAuditLogs.map((log, idx) => {
                        const rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50';
                        return (
                          <tr key={log.id} className={`${rowBg} hover:bg-orange-50/40 transition-colors`}>
                            <td className="p-3 text-gray-500 font-mono text-[11px]">
                              {formatDateTime(log.timestamp)}
                            </td>
                            <td className="p-3 font-semibold text-[#34383B]">
                              <div>{log.userName}</div>
                              <div className="text-[10px] text-gray-400 font-normal">{log.userEmail}</div>
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  log.userRole === 'Admin'
                                    ? 'bg-purple-100 text-purple-800'
                                    : log.userRole === 'Director'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {log.userRole}
                              </span>
                            </td>
                            <td className="p-3 font-bold text-gray-800">{log.action}</td>
                            <td className="p-3 text-gray-600 font-mono text-[11px]">{log.entity}</td>
                            <td className="p-3 text-gray-700 max-w-md truncate" title={log.details}>
                              {log.details || '—'}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* ------------------------------------------------------------- */}
        {/* SUB-MODAL: ADD NEW USER */}
        {/* ------------------------------------------------------------- */}
        {showAddUserModal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-gray-200 overflow-hidden">
              <div className="bg-[#34383B] p-5 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#FF7900]" />
                  <h3 className="font-bold text-base">Add New Team Member</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="p-1 rounded text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddUserSubmit} className="p-6 space-y-4 text-xs">
                {addUserError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">
                    {addUserError}
                  </div>
                )}

                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">1. Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">2. Email Address *</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="rahul@ingrainarchitects.com"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                  />
                  <p className="text-[10px] text-gray-400">Must be unique across the organization.</p>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">3. Assign Role *</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold text-gray-800 focus:border-[#FF7900] focus:outline-none"
                  >
                    <option value="Editor">Editor (View & Edit Project Data)</option>
                    <option value="Director">Director (View-Only Complete Portal)</option>
                    <option value="Admin">Admin (Full System Control)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-gray-700">4. Temporary Password *</label>
                    <button
                      type="button"
                      onClick={() => setNewTempPassword(generateRandomPassword(10))}
                      className="text-[#FF7900] hover:underline font-bold text-[11px]"
                    >
                      Regenerate
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newTempPassword}
                      onChange={(e) => setNewTempPassword(e.target.value)}
                      className="w-full pl-3 pr-9 py-2 border border-gray-300 rounded-lg font-mono text-xs focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-amber-700 bg-amber-50 p-2 rounded border border-amber-200 mt-1">
                    The user will be required to change this temporary password upon their first login.
                  </p>
                </div>

                <div className="pt-3 flex items-center justify-end gap-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowAddUserModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#FF7900] hover:bg-[#E06A00] text-white rounded-lg font-bold shadow-sm"
                  >
                    Create User Account
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* SUB-MODAL: EDIT USER */}
        {/* ------------------------------------------------------------- */}
        {editingUser && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-gray-200 overflow-hidden">
              <div className="bg-[#34383B] p-5 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Edit3 className="w-5 h-5 text-[#FF7900]" />
                  <h3 className="font-bold text-base">Edit User Profile</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="p-1 rounded text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEditUserSubmit} className="p-6 space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Email Address (Read-only)</label>
                  <input
                    type="email"
                    disabled
                    value={editingUser.email}
                    className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 font-mono text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Assigned Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold text-gray-800 focus:border-[#FF7900] focus:outline-none"
                  >
                    <option value="Admin">Admin (Full Control)</option>
                    <option value="Director">Director (View Only)</option>
                    <option value="Editor">Editor (View & Edit Project Data)</option>
                  </select>
                </div>

                <div className="pt-3 flex items-center justify-end gap-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#FF7900] hover:bg-[#E06A00] text-white rounded-lg font-bold shadow-sm"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* SUB-MODAL: RESET PASSWORD */}
        {/* ------------------------------------------------------------- */}
        {resettingUser && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-gray-200 overflow-hidden">
              <div className="bg-[#34383B] p-5 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-[#FF7900]" />
                  <h3 className="font-bold text-base">Reset Password</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setResettingUser(null)}
                  className="p-1 rounded text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleResetPasswordSubmit} className="p-6 space-y-4 text-xs">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                  Resetting password for <strong>{resettingUser.fullName}</strong> ({resettingUser.email}).
                  Their existing active sessions will be invalidated, and they will be forced to change this password on next login.
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-gray-700">New Temporary Password</label>
                    <button
                      type="button"
                      onClick={() => setCustomResetPassword(generateRandomPassword(10))}
                      className="text-[#FF7900] hover:underline font-bold text-[11px]"
                    >
                      Generate Random
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showCustomResetPassword ? 'text' : 'password'}
                      required
                      value={customResetPassword}
                      onChange={(e) => setCustomResetPassword(e.target.value)}
                      className="w-full pl-3 pr-9 py-2 border border-gray-300 rounded-lg font-mono text-xs focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCustomResetPassword(!showCustomResetPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showCustomResetPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end gap-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setResettingUser(null)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold shadow-sm"
                  >
                    Confirm Password Reset
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* SUB-MODAL: CONFIRM ACTION (DEACTIVATE, ACTIVATE, REMOVE) */}
        {/* ------------------------------------------------------------- */}
        {actionConfirmUser && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
            <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-gray-200 p-6 space-y-4 text-xs">
              <div className="w-12 h-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="text-center space-y-1">
                <h3 className="text-base font-bold text-[#34383B]">
                  Confirm {actionConfirmUser.action === 'deactivate' ? 'Deactivation' : actionConfirmUser.action === 'activate' ? 'Activation' : 'Removal'}
                </h3>
                <p className="text-gray-600">
                  Are you sure you want to{' '}
                  <strong className="text-gray-900">{actionConfirmUser.action}</strong>{' '}
                  account for <strong>{actionConfirmUser.user.fullName}</strong> ({actionConfirmUser.user.email})?
                </p>
                {actionConfirmUser.action === 'remove' && (
                  <p className="text-[11px] text-gray-400 pt-1">
                    This account will be archived. All project edits and audit logs associated with this user will be preserved.
                  </p>
                )}
              </div>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActionConfirmUser(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteActionConfirm}
                  className={`px-5 py-2 text-white rounded-lg font-bold shadow-sm ${
                    actionConfirmUser.action === 'activate'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  Yes, {actionConfirmUser.action}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
