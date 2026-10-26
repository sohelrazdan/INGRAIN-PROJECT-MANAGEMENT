import React, { useState, useEffect } from 'react';
import {
  collection,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  getDocs,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, sanitizeForFirestore } from './firebase.ts';
import { ProjectRecord, ProjectRegistrationFormData, SalesCategoryRecord, UserSession } from './types.ts';
import { generateProjectId, calculateProjectFinancials } from './utils/formatters.ts';
import { logAuditAction, seedInitialUsersIfNeeded } from './utils/authSecurity.ts';
import { RegistrationForm } from './components/RegistrationForm.tsx';
import { TeamLoginModal } from './components/TeamLoginModal.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { EditProjectModal } from './components/EditProjectModal.tsx';
import { ProjectDetailsModal } from './components/ProjectDetailsModal.tsx';
import { SalesCategoryManagerModal } from './components/SalesCategoryManagerModal.tsx';
import { ExcelImportModal } from './components/ExcelImportModal.tsx';
import { TeamManagementModal } from './components/TeamManagementModal.tsx';
import { ChangePasswordModal } from './components/ChangePasswordModal.tsx';
import { ContractViewerModal } from './components/ContractViewerModal.tsx';
import { ContractSyncModal } from './components/ContractSyncModal.tsx';
import { ContractIntegrationSettingsModal } from './components/ContractIntegrationSettingsModal.tsx';
import { IngrainLogo } from './components/IngrainLogo.tsx';
import { Lock, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function App() {
  // Application View: 'public' or 'admin'
  const [currentView, setCurrentView] = useState<'public' | 'admin'>('public');

  // Authenticated User Session State
  const [userSession, setUserSession] = useState<UserSession | null>(() => {
    const saved = sessionStorage.getItem('ingrain_user_session');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    // Backward compatibility for legacy session
    const legacyAdmin = sessionStorage.getItem('ingrain_admin_session');
    if (legacyAdmin) {
      return {
        id: 'admin-legacy',
        email: legacyAdmin,
        fullName: 'Kiran Kale',
        role: 'Admin',
        status: 'Active',
        mustChangePassword: false,
      };
    }
    return null;
  });

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isTeamManagementModalOpen, setIsTeamManagementModalOpen] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);

  // Contract Integration Modals & State
  const [selectedContractIdForViewer, setSelectedContractIdForViewer] = useState<string | null>(null);
  const [isContractIntegrationSettingsOpen, setIsContractIntegrationSettingsOpen] = useState(false);
  const [projectForContractSync, setProjectForContractSync] = useState<ProjectRecord | null>(null);

  // Firestore Data State
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [salesCategories, setSalesCategories] = useState<SalesCategoryRecord[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Active Modals in Admin Dashboard
  const [selectedProjectForView, setSelectedProjectForView] = useState<ProjectRecord | null>(null);
  const [selectedProjectForEdit, setSelectedProjectForEdit] = useState<ProjectRecord | null>(null);
  const [isSalesCategoryModalOpen, setIsSalesCategoryModalOpen] = useState(false);
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = useState(false);

  // Toast / Status Message
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // -------------------------------------------------------------
  // Seed Users on Initial Boot
  // -------------------------------------------------------------
  useEffect(() => {
    seedInitialUsersIfNeeded();
  }, []);

  // -------------------------------------------------------------
  // Real-time Session Validation (Instant Deactivation / Role Sync)
  // -------------------------------------------------------------
  useEffect(() => {
    if (!userSession?.id || userSession.id === 'admin-legacy') return;

    const unsub = onSnapshot(
      doc(db, 'users', userSession.id),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.status === 'Deactivated' || data.status === 'Archived') {
            handleLogout();
            showNotification('Your account has been deactivated. Please contact an Administrator.', 'error');
            return;
          }

          if (
            data.role !== userSession.role ||
            data.fullName !== userSession.fullName ||
            data.mustChangePassword !== userSession.mustChangePassword
          ) {
            const updated: UserSession = {
              ...userSession,
              role: data.role,
              fullName: data.fullName,
              status: data.status,
              mustChangePassword: !!data.mustChangePassword,
            };
            setUserSession(updated);
            sessionStorage.setItem('ingrain_user_session', JSON.stringify(updated));
          }
        }
      },
      (err) => {
        console.warn('Session watch note:', err);
      }
    );

    return () => unsub();
  }, [userSession?.id]);

  // -------------------------------------------------------------
  // Real-time Firestore Subscriptions for Projects & Categories
  // -------------------------------------------------------------
  useEffect(() => {
    const projectsPath = 'projects';
    const salesCatPath = 'sales_categories';

    // 1. Subscribe to Projects collection
    const unsubProjects = onSnapshot(
      collection(db, projectsPath),
      (snapshot) => {
        const fetchedProjects: ProjectRecord[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          fetchedProjects.push({
            id: docSnap.id,
            projectId: data.projectId || `ING-PRJ-${docSnap.id.slice(0, 6)}`,
            projectCode: data.projectCode || '',
            projectName: data.projectName || '',
            clientName: data.clientName || '',
            clientRepresentatives: data.clientRepresentatives || [],
            repeatClient: data.repeatClient || 'No',
            location: data.location || '',
            city: data.city || '',
            projectType: data.projectType || '',
            subType: data.subType || '',
            sector: data.sector || '',
            services: data.services || [],
            scale: data.scale || 'Large',
            plotAreaValue: data.plotAreaValue !== undefined ? data.plotAreaValue : '',
            plotAreaUnit: data.plotAreaUnit || 'Sq. Ft.',
            source: data.source || '',
            sourcePercentage: data.sourcePercentage !== undefined ? data.sourcePercentage : '',
            bdTeam: data.bdTeam || 'A',
            bdPercentage: data.bdPercentage !== undefined ? data.bdPercentage : '',
            salesCategory: data.salesCategory || '',
            feeType: data.feeType || '',
            tenureYears: data.tenureYears !== undefined ? data.tenureYears : '',
            manHoursAllowed: data.manHoursAllowed !== undefined ? data.manHoursAllowed : '',
            totalFees: data.totalFees !== undefined ? data.totalFees : '',
            historicalFeesReceived: data.historicalFeesReceived !== undefined ? data.historicalFeesReceived : '',
            feesReceivedTillDate: data.feesReceivedTillDate !== undefined ? data.feesReceivedTillDate : '',
            balanceRemaining: data.balanceRemaining !== undefined ? data.balanceRemaining : '',
            paymentStatus: data.paymentStatus || 'Not Invoiced',
            payments: data.payments || [],
            associateFees: data.associateFees || [],
            isHistoricalImport: data.isHistoricalImport || false,
            startDate: data.startDate,
            workCompletionPercentage: data.workCompletionPercentage !== undefined ? data.workCompletionPercentage : 0,
            progressHistory: data.progressHistory || [],
            manHoursConsumed: data.manHoursConsumed !== undefined ? data.manHoursConsumed : 0,
            manHoursLogs: data.manHoursLogs || [],
            expenses: data.expenses || [],
            team: data.team || '',
            fsiValue: data.fsiValue !== undefined ? data.fsiValue : '',
            fsiUnit: data.fsiUnit || 'Sq. Ft.',
            status: data.status || 'Free Pitching (FP)',
            freePitching: data.freePitching || 'No',
            partnerInCharge: data.partnerInCharge || 'Kiran Kale',
            advanceAmount: data.advanceAmount !== undefined ? data.advanceAmount : 0,
            contractStatus: data.contractStatus || 'Not Sent to Contract',
            contractId: data.contractId || '',
            contractUrl: data.contractUrl || '',
            contractSentAt: data.contractSentAt || '',
            contractLastSyncedAt: data.contractLastSyncedAt || '',
            contractSyncHistory: data.contractSyncHistory || [],
            contractSnapshot: data.contractSnapshot || undefined,
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt,
          });
        });

        // Sort latest first
        fetchedProjects.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setProjects(fetchedProjects);
        setIsLoadingData(false);
      },
      (error) => {
        console.error('Error listening to projects:', error);
        handleFirestoreError(error, OperationType.GET, projectsPath);
        setIsLoadingData(false);
      }
    );

    // 2. Subscribe to Sales Categories collection
    const unsubSalesCats = onSnapshot(
      collection(db, salesCatPath),
      (snapshot) => {
        const fetchedCats: SalesCategoryRecord[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          fetchedCats.push({
            id: docSnap.id,
            name: data.name,
            createdAt: data.createdAt || new Date().toISOString(),
          });
        });
        setSalesCategories(fetchedCats);
      },
      (error) => {
        console.error('Error listening to sales categories:', error);
        handleFirestoreError(error, OperationType.GET, salesCatPath);
      }
    );

    return () => {
      unsubProjects();
      unsubSalesCats();
    };
  }, []);

  // -------------------------------------------------------------
  // Public Form Submission Handler
  // -------------------------------------------------------------
  const handleRegisterProject = async (
    formData: ProjectRegistrationFormData,
    actionType: 'save' | 'send_to_contract' = 'save'
  ): Promise<{ projectId: string; id: string; projectRecord?: ProjectRecord }> => {
    const projectsPath = 'projects';
    const newProjectId = generateProjectId(projects.length);
    const nowIso = new Date().toISOString();

    const recordToSave = sanitizeForFirestore({
      ...formData,
      projectId: newProjectId,
      projectCode: formData.projectCode || '',
      projectName: formData.projectName || '',
      feesReceivedTillDate: 0,
      balanceRemaining: formData.totalFees !== '' ? Number(formData.totalFees) : '',
      paymentStatus: 'Not Invoiced',
      payments: [],
      associateFees: [],
      contractStatus: 'Not Sent to Contract',
      contractId: '',
      contractUrl: '',
      contractSentAt: '',
      contractLastSyncedAt: '',
      contractSyncHistory: [],
      workCompletionPercentage: 0,
      progressHistory: [],
      manHoursConsumed: 0,
      manHoursLogs: [],
      expenses: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    try {
      const docRef = await addDoc(collection(db, projectsPath), recordToSave);

      // Audit Log if performed by a logged-in user
      if (userSession) {
        await logAuditAction(
          userSession,
          'Project Creation',
          'Project',
          newProjectId,
          `Registered project ${newProjectId} (${formData.clientName}) [Action: ${actionType === 'send_to_contract' ? 'Send to Contract' : 'Save'}].`
        );
      }

      return {
        projectId: newProjectId,
        id: docRef.id,
        projectRecord: {
          ...recordToSave,
          id: docRef.id,
        } as ProjectRecord,
      };
    } catch (error) {
      console.error('Failed to save project:', error);
      handleFirestoreError(error, OperationType.CREATE, projectsPath);
      throw error;
    }
  };

  // -------------------------------------------------------------
  // Role-Based Project Operations: Update, Delete, Categories
  // -------------------------------------------------------------
  const handleUpdateProject = async (updatedProject: ProjectRecord) => {
    // RBAC: Director cannot edit
    if (userSession && userSession.role === 'Director') {
      showNotification('Permission Denied: Director accounts have read-only authority.', 'error');
      throw new Error('Permission Denied: Director role is read-only.');
    }

    const projectsPath = 'projects';
    try {
      const docRef = doc(db, projectsPath, updatedProject.id);
      const { id, ...dataToUpdate } = updatedProject;

      // Ensure valid paymentStatus
      const fin = calculateProjectFinancials(updatedProject);
      const safePaymentStatus = updatedProject.paymentStatus || fin.paymentStatus || 'Not Invoiced';

      const sanitizedData = sanitizeForFirestore({
        ...dataToUpdate,
        paymentStatus: safePaymentStatus,
        updatedAt: new Date().toISOString(),
      });

      await updateDoc(docRef, sanitizedData);

      // Audit Log
      if (userSession) {
        await logAuditAction(
          userSession,
          'Project Editing',
          'Project',
          updatedProject.projectId,
          `Updated project ${updatedProject.projectId} (${updatedProject.clientName}).`
        );
      }

      showNotification(`Project ${updatedProject.projectId} updated successfully.`);
      if (selectedProjectForView?.id === updatedProject.id) {
        setSelectedProjectForView(updatedProject);
      }
    } catch (error) {
      console.error('Error updating project:', error);
      handleFirestoreError(error, OperationType.UPDATE, `${projectsPath}/${updatedProject.id}`);
      throw error;
    }
  };

  const handleDeleteProject = async (projectToDelete: ProjectRecord) => {
    // RBAC: Only Admin can delete
    if (!userSession || userSession.role !== 'Admin') {
      showNotification('Permission Denied: Only Admin can permanently delete projects.', 'error');
      return;
    }

    const projectsPath = 'projects';
    try {
      await deleteDoc(doc(db, projectsPath, projectToDelete.id));

      // Audit Log
      await logAuditAction(
        userSession,
        'Project Deletion',
        'Project',
        projectToDelete.projectId,
        `Permanently deleted project ${projectToDelete.projectId} (${projectToDelete.clientName}).`
      );

      showNotification(`Project ${projectToDelete.projectId} deleted successfully.`);
      if (selectedProjectForView?.id === projectToDelete.id) {
        setSelectedProjectForView(null);
      }
    } catch (error) {
      console.error('Error deleting project:', error);
      handleFirestoreError(error, OperationType.DELETE, `${projectsPath}/${projectToDelete.id}`);
    }
  };

  const handleAddSalesCategory = async (name: string) => {
    if (!userSession || userSession.role !== 'Admin') {
      showNotification('Permission Denied: Only Admin can modify sales categories.', 'error');
      return;
    }

    const catPath = 'sales_categories';
    try {
      await addDoc(collection(db, catPath), {
        name,
        createdAt: new Date().toISOString(),
      });

      await logAuditAction(
        userSession,
        'Application Settings',
        'Settings',
        name,
        `Added sales category: "${name}".`
      );

      showNotification(`Category "${name}" added.`);
    } catch (error) {
      console.error('Error adding sales category:', error);
      handleFirestoreError(error, OperationType.CREATE, catPath);
    }
  };

  const handleDeleteSalesCategory = async (id: string) => {
    if (!userSession || userSession.role !== 'Admin') {
      showNotification('Permission Denied: Only Admin can modify sales categories.', 'error');
      return;
    }

    const catPath = 'sales_categories';
    try {
      await deleteDoc(doc(db, catPath, id));

      await logAuditAction(
        userSession,
        'Application Settings',
        'Settings',
        id,
        'Removed sales category.'
      );

      showNotification('Category removed.');
    } catch (error) {
      console.error('Error deleting sales category:', error);
      handleFirestoreError(error, OperationType.DELETE, `${catPath}/${id}`);
    }
  };

  // Batch save for Excel import (Admin Only)
  const handleSaveBatchImport = async (
    newProjects: ProjectRecord[],
    updatedProjects: ProjectRecord[]
  ) => {
    if (!userSession || userSession.role !== 'Admin') {
      showNotification('Permission Denied: Only Admin can import Excel data.', 'error');
      return;
    }

    const projectsPath = 'projects';
    for (const p of newProjects) {
      const { id, ...data } = p;
      await addDoc(collection(db, projectsPath), sanitizeForFirestore(data));
    }
    for (const p of updatedProjects) {
      const { id, ...data } = p;
      await updateDoc(doc(db, projectsPath, id), sanitizeForFirestore(data));
    }

    await logAuditAction(
      userSession,
      'Excel Import',
      'Project',
      'Bulk',
      `Imported ${newProjects.length} new and updated ${updatedProjects.length} projects.`
    );

    showNotification(`Excel Import Complete: ${newProjects.length} added, ${updatedProjects.length} updated.`);
  };

  // -------------------------------------------------------------
  // Authentication Handlers
  // -------------------------------------------------------------
  const handleLoginSuccess = (session: UserSession) => {
    setUserSession(session);
    sessionStorage.setItem('ingrain_user_session', JSON.stringify(session));
    setCurrentView('admin');
    showNotification(`Welcome ${session.fullName}. Signed in as ${session.role}.`);
  };

  const handleLogout = () => {
    if (userSession) {
      logAuditAction(
        userSession,
        'User Logout',
        'User',
        userSession.id,
        `${userSession.fullName} logged out.`
      );
    }
    setUserSession(null);
    sessionStorage.removeItem('ingrain_user_session');
    sessionStorage.removeItem('ingrain_admin_session');
    setCurrentView('public');
    showNotification('Logged out successfully.');
  };

  // Extract sales categories array for dropdowns
  const salesCategoryNames = salesCategories.map((c) => c.name);

  // -------------------------------------------------------------
  // RENDER APP
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#F5F5F4] text-[#34383B] flex flex-col font-sans selection:bg-[#FF7900]/20 selection:text-[#34383B]">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold text-white transition-all animate-in fade-in slide-in-from-top-3 ${
            notification.type === 'error' ? 'bg-red-600' : 'bg-[#34383B]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-[#FF7900]" />
          <span>{notification.message}</span>
        </div>
      )}

      {/* PUBLIC VIEW (Single-page registration form) */}
      {currentView === 'public' ? (
        <div className="flex-1 flex flex-col">
          {/* Public Header: Left: INGRAIN Official Logo | Right: Team Login */}
          <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-2xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between">
              {/* Left: INGRAIN Official Logo */}
              <IngrainLogo size="md" variant="light" showSubtitle={true} />

              {/* Right: Team Login Button */}
              <div className="flex items-center gap-3">
                {userSession ? (
                  <button
                    type="button"
                    onClick={() => setCurrentView('admin')}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#34383B] text-white hover:bg-black text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#FF7900]" />
                    <span>Open Dashboard ({userSession.role})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsLoginModalOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 hover:border-[#FF7900] hover:text-[#FF7900] text-[#34383B] text-xs font-semibold transition-all shadow-2xs cursor-pointer bg-white"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>Team Login</span>
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Main Public Form */}
          <main className="flex-1">
            <RegistrationForm
              salesCategoryOptions={salesCategoryNames}
              existingProjects={projects}
              onSubmit={handleRegisterProject}
              onOpenContract={(contractId) => setSelectedContractIdForViewer(contractId)}
              onOpenIntegrationSettings={() => setIsContractIntegrationSettingsOpen(true)}
              onUpdateProject={handleUpdateProject}
            />
          </main>

          {/* Clean Public Footer */}
          <footer className="bg-white border-t border-gray-200 py-6 text-center text-xs text-gray-500">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#34383B]">INGRAIN</span>
                <span>• Project Registration Portal</span>
              </div>
              <div className="text-[11px] text-gray-400">
                Authorized for Business Development & Commercial Opportunities
              </div>
            </div>
          </footer>
        </div>
      ) : (
        /* DASHBOARD VIEW (Admin / Director / Editor) */
        <div className="flex-1 flex flex-col">
          <AdminDashboard
            projects={projects}
            salesCategories={salesCategories}
            adminEmail={userSession?.email || 'admin@ingrain.in'}
            currentUser={userSession || undefined}
            onLogout={handleLogout}
            onOpenNewRegistration={() => setCurrentView('public')}
            onViewProject={(p) => setSelectedProjectForView(p)}
            onEditProject={(p) => setSelectedProjectForEdit(p)}
            onDeleteProject={handleDeleteProject}
            onUpdateProject={handleUpdateProject}
            onOpenSalesCategorySettings={() => setIsSalesCategoryModalOpen(true)}
            onOpenExcelImport={() => setIsExcelImportModalOpen(true)}
            onOpenTeamManagement={() => setIsTeamManagementModalOpen(true)}
            onOpenChangePassword={() => setIsChangePasswordModalOpen(true)}
            onRefreshData={() => showNotification('Database synced.')}
            onOpenContract={(contractId) => setSelectedContractIdForViewer(contractId)}
            onSyncContract={(p) => setProjectForContractSync(p)}
            onOpenIntegrationSettings={() => setIsContractIntegrationSettingsOpen(true)}
          />
        </div>
      )}

      {/* Team Login Modal */}
      {isLoginModalOpen && (
        <TeamLoginModal
          isOpen={true}
          onClose={() => setIsLoginModalOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {/* Project Details Modal */}
      {selectedProjectForView && (
        <ProjectDetailsModal
          project={selectedProjectForView}
          currentUser={userSession || undefined}
          onClose={() => setSelectedProjectForView(null)}
          onEdit={(p) => {
            setSelectedProjectForView(null);
            setSelectedProjectForEdit(p);
          }}
          onDelete={(p) => {
            handleDeleteProject(p);
            setSelectedProjectForView(null);
          }}
          onUpdateProject={handleUpdateProject}
          onOpenContract={(contractId) => setSelectedContractIdForViewer(contractId)}
          onSyncContract={(p) => setProjectForContractSync(p)}
          onOpenIntegrationSettings={() => setIsContractIntegrationSettingsOpen(true)}
        />
      )}

      {/* Edit Project Modal */}
      {selectedProjectForEdit && (
        <EditProjectModal
          project={selectedProjectForEdit}
          salesCategoryOptions={salesCategoryNames}
          existingProjects={projects}
          onClose={() => setSelectedProjectForEdit(null)}
          onSave={handleUpdateProject}
          onSyncContract={(p) => setProjectForContractSync(p)}
        />
      )}

      {/* Sales Category Manager Modal */}
      {isSalesCategoryModalOpen && (
        <SalesCategoryManagerModal
          isOpen={true}
          categories={salesCategories}
          onClose={() => setIsSalesCategoryModalOpen(false)}
          onAddCategory={handleAddSalesCategory}
          onDeleteCategory={handleDeleteSalesCategory}
        />
      )}

      {/* Excel Import Modal */}
      {isExcelImportModalOpen && (
        <ExcelImportModal
          isOpen={true}
          existingProjects={projects}
          onClose={() => setIsExcelImportModalOpen(false)}
          onImportComplete={(count) => {
            showNotification(`Imported ${count} project records from Excel.`);
            setIsExcelImportModalOpen(false);
          }}
          onSaveBatch={handleSaveBatchImport}
        />
      )}

      {/* Team Management Modal (Admin Only) */}
      {isTeamManagementModalOpen && userSession && userSession.role === 'Admin' && (
        <TeamManagementModal
          isOpen={true}
          currentUser={userSession}
          onClose={() => setIsTeamManagementModalOpen(false)}
        />
      )}

      {/* Change Password Modal (Voluntary or Mandatory upon First Login) */}
      {userSession && (isChangePasswordModalOpen || !!userSession.mustChangePassword) && (
        <ChangePasswordModal
          isOpen={true}
          currentUser={userSession}
          isMandatoryChange={!!userSession.mustChangePassword}
          onClose={() => setIsChangePasswordModalOpen(false)}
          onSuccess={(updatedSession) => {
            setUserSession(updatedSession);
            showNotification('Password updated successfully.');
          }}
        />
      )}

      {/* Contract Viewer Modal */}
      {selectedContractIdForViewer && (
        <ContractViewerModal
          isOpen={true}
          contractId={selectedContractIdForViewer}
          onClose={() => setSelectedContractIdForViewer(null)}
          onStatusUpdated={(cid, newStatus) => {
            showNotification(`Contract ${cid} status updated: ${newStatus}`);
          }}
        />
      )}

      {/* Contract Sync Comparison Diff Modal */}
      {projectForContractSync && (
        <ContractSyncModal
          isOpen={true}
          project={projectForContractSync}
          onClose={() => setProjectForContractSync(null)}
          onSyncSuccess={(updatedProj) => {
            showNotification(`Successfully synced project ${updatedProj.projectId} with Contract Portal.`);
            if (selectedProjectForView?.id === updatedProj.id) {
              setSelectedProjectForView(updatedProj);
            }
          }}
        />
      )}

      {/* Contract Integration Configuration Settings Modal */}
      {isContractIntegrationSettingsOpen && (
        <ContractIntegrationSettingsModal
          isOpen={true}
          onClose={() => setIsContractIntegrationSettingsOpen(false)}
          currentUserRole={userSession?.role || 'Admin'}
        />
      )}
    </div>
  );
}
