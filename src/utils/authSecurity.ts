import { collection, addDoc, doc, updateDoc, getDocs, query, where, getDoc } from 'firebase/firestore';
import { db } from '../firebase.ts';
import { AppUser, UserRole, UserStatus, AuditAction, AuditLogRecord, UserSession } from '../types.ts';
import { AUTHORIZED_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD } from '../constants.ts';

// -------------------------------------------------------------
// Cryptographic Password Hashing (Salted SHA-256)
// -------------------------------------------------------------

export function generateRandomSalt(length = 16): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let salt = '';
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);
  for (let i = 0; i < length; i++) {
    salt += chars[randomValues[i] % chars.length];
  }
  return salt;
}

export async function hashPasswordWithSalt(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${password}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateRandomPassword(length = 10): string {
  // Generates secure temporary password with letters, digits, and symbol
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';

  let pwd = '';
  const rL = new Uint8Array(length - 4);
  crypto.getRandomValues(rL);
  for (let i = 0; i < rL.length; i++) pwd += letters[rL[i] % letters.length];

  const rD = new Uint8Array(2);
  crypto.getRandomValues(rD);
  for (let i = 0; i < rD.length; i++) pwd += digits[rD[i] % digits.length];

  const rS = new Uint8Array(2);
  crypto.getRandomValues(rS);
  for (let i = 0; i < rS.length; i++) pwd += symbols[rS[i] % symbols.length];

  // Shuffle
  return pwd.split('').sort(() => 0.5 - Math.random()).join('');
}

// -------------------------------------------------------------
// Role-Based Permissions Logic (Exact 3 Roles Matrix)
// -------------------------------------------------------------

export const RolePermissions = {
  // Admin: Full Control
  // Director: View Everything, Edit Nothing
  // Editor: View & Edit Project Data, No Administrative Control

  canViewDashboard: (_role: UserRole) => true,
  canViewAllProjects: (_role: UserRole) => true,
  canCreateProject: (role: UserRole) => role === 'Admin' || role === 'Editor',
  canEditProject: (role: UserRole) => role === 'Admin' || role === 'Editor',
  canDeleteProject: (role: UserRole) => role === 'Admin',
  canEditFees: (role: UserRole) => role === 'Admin' || role === 'Editor',
  canUpdatePayments: (role: UserRole) => role === 'Admin' || role === 'Editor',
  canUpdateExpenses: (role: UserRole) => role === 'Admin' || role === 'Editor',
  canUpdateManHours: (role: UserRole) => role === 'Admin' || role === 'Editor',
  canUpdateProjectProgress: (role: UserRole) => role === 'Admin' || role === 'Editor',
  canViewForecasts: (_role: UserRole) => true,
  canExportExcel: (_role: UserRole) => true,
  canImportExcel: (role: UserRole) => role === 'Admin',
  canManageUsers: (role: UserRole) => role === 'Admin',
  canResetUserPassword: (role: UserRole) => role === 'Admin',
  canChangeUserRoles: (role: UserRole) => role === 'Admin',
  canAccessSettings: (role: UserRole) => role === 'Admin',
  canViewAuditLogs: (role: UserRole) => role === 'Admin',
};

// -------------------------------------------------------------
// Audit Logger (Records Immutable Trails to Firestore)
// -------------------------------------------------------------

export async function logAuditAction(
  actor: { id: string; fullName: string; email: string; role: UserRole },
  action: AuditAction,
  entity: 'User' | 'Project' | 'Payment' | 'Expense' | 'Progress' | 'ManHour' | 'Settings',
  entityId: string,
  details?: string,
  previousValue?: any,
  updatedValue?: any
): Promise<void> {
  try {
    const logData = {
      userId: actor.id || 'system',
      userName: actor.fullName || 'System',
      userEmail: actor.email || 'system@ingrain.in',
      userRole: actor.role || 'Admin',
      action,
      entity,
      entityId,
      details: details || `${action} on ${entity} (${entityId})`,
      ...(previousValue !== undefined ? { previousValue: sanitizeForAudit(previousValue) } : {}),
      ...(updatedValue !== undefined ? { updatedValue: sanitizeForAudit(updatedValue) } : {}),
      timestamp: new Date().toISOString(),
    };

    await addDoc(collection(db, 'audit_logs'), logData);
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}

// Never store passwords or sensitive secrets in audit logs
function sanitizeForAudit(val: any): any {
  if (!val || typeof val !== 'object') return val;
  const clone = { ...val };
  delete clone.password;
  delete clone.passwordHash;
  delete clone.salt;
  delete clone.temporaryPassword;
  return clone;
}

// -------------------------------------------------------------
// Initial User Seeding (Preserves Kiran Kale as Admin)
// -------------------------------------------------------------

export async function seedInitialUsersIfNeeded(): Promise<void> {
  try {
    const usersCol = collection(db, 'users');
    const snap = await getDocs(usersCol);

    const kiranEmail = AUTHORIZED_ADMIN_EMAIL.toLowerCase();
    let hasKiran = false;

    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.email?.toLowerCase() === kiranEmail) {
        hasKiran = true;
      }
    });

    if (!hasKiran) {
      // Seed Kiran Kale as Admin
      const kiranSalt = generateRandomSalt(16);
      const kiranHash = await hashPasswordWithSalt(DEFAULT_ADMIN_PASSWORD, kiranSalt);
      const now = new Date().toISOString();

      await addDoc(usersCol, {
        fullName: 'Kiran Kale',
        email: kiranEmail,
        role: 'Admin' as UserRole,
        status: 'Active' as UserStatus,
        passwordHash: kiranHash,
        salt: kiranSalt,
        mustChangePassword: false,
        createdAt: now,
        updatedAt: now,
        createdBy: 'System Initialization',
      });
    }

    // If database was empty or only has 1 user, seed a sample Director and Editor for demonstration and verification
    if (snap.size <= 1) {
      const dirEmail = 'director@ingrainarchitects.com';
      const editorEmail = 'editor@ingrainarchitects.com';

      let hasDir = false;
      let hasEd = false;
      snap.forEach((d) => {
        const em = d.data().email?.toLowerCase();
        if (em === dirEmail) hasDir = true;
        if (em === editorEmail) hasEd = true;
      });

      const now = new Date().toISOString();

      if (!hasDir) {
        const dirSalt = generateRandomSalt(16);
        const dirHash = await hashPasswordWithSalt('Director@Ingrain2026', dirSalt);
        await addDoc(usersCol, {
          fullName: 'Abhay Bhonsale',
          email: dirEmail,
          role: 'Director' as UserRole,
          status: 'Active' as UserStatus,
          passwordHash: dirHash,
          salt: dirSalt,
          mustChangePassword: false,
          createdAt: now,
          updatedAt: now,
          createdBy: 'System Initialization',
        });
      }

      if (!hasEd) {
        const edSalt = generateRandomSalt(16);
        const edHash = await hashPasswordWithSalt('Editor@Ingrain2026', edSalt);
        await addDoc(usersCol, {
          fullName: 'Design Studio Lead',
          email: editorEmail,
          role: 'Editor' as UserRole,
          status: 'Active' as UserStatus,
          passwordHash: edHash,
          salt: edSalt,
          mustChangePassword: false,
          createdAt: now,
          updatedAt: now,
          createdBy: 'System Initialization',
        });
      }
    }
  } catch (error) {
    console.warn('Error during user seeding:', error);
  }
}
