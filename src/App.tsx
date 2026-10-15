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
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import { ProjectRecord, ProjectRegistrationFormData, SalesCategoryRecord } from './types.ts';
import { generateProjectId } from './utils/formatters.ts';
import { RegistrationForm } from './components/RegistrationForm.tsx';
import { AdminLoginModal } from './components/AdminLoginModal.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { EditProjectModal } from './components/EditProjectModal.tsx';
import { ProjectDetailsModal } from './components/ProjectDetailsModal.tsx';
import { SalesCategoryManagerModal } from './components/SalesCategoryManagerModal.tsx';
import { ExcelImportModal } from './components/ExcelImportModal.tsx';
import { IngrainLogo } from './components/IngrainLogo.tsx';
import { Lock, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function App() {
  // Application View: 'public' or 'admin'
  const [currentView, setCurrentView] = useState<'public' | 'admin'>('public');

  // Admin authentication state
  const [adminUser, setAdminUser] = useState<string | null>(() => {
    return sessionStorage.getItem('ingrain_admin_session');
  });
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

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
  // Real-time Firestore Subscriptions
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
            salesCategory: data.salesCategory || '',
            feeType: data.feeType || '',
            tenureYears: data.tenureYears !== undefined ? data.tenureYears : '',
            totalFees: data.totalFees !== undefined ? data.totalFees : '',
            historicalFeesReceived: data.historicalFeesReceived !== undefined ? data.historicalFeesReceived : '',
            feesReceivedTillDate: data.feesReceivedTillDate !== undefined ? data.feesReceivedTillDate : '',
            balanceRemaining: data.balanceRemaining !== undefined ? data.balanceRemaining : '',
            paymentStatus: data.paymentStatus,
            payments: data.payments || [],
            isHistoricalImport: data.isHistoricalImport || false,
            team: data.team || '',
            fsiValue: data.fsiValue !== undefined ? data.fsiValue : '',
            fsiUnit: data.fsiUnit || 'Sq. Ft.',
            status: data.status || 'Free Pitching (FP)',
            freePitching: data.freePitching || 'No',
            partnerInCharge: data.partnerInCharge || 'Kiran Kale',
            advanceAmount: data.advanceAmount !== undefined ? data.advanceAmount : 0,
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
  // Seed initial sample project registrations if database is empty
  // -------------------------------------------------------------
  useEffect(() => {
    const seedInitialDataIfNeeded = async () => {
      try {
        const snap = await getDocs(collection(db, 'projects'));
        if (snap.empty) {
          const sampleProjects = [
            {
              projectId: 'ING-PRJ-2026-00001',
              clientName: 'Prestige Estates Projects Ltd',
              clientRepresentatives: [
                { id: 'rep-1', name: 'Rajesh Nair', email: 'rajesh.nair@prestigeconstructions.com' },
                { id: 'rep-2', name: 'Pooja Hegde', email: 'pooja.h@prestigeconstructions.com' },
              ],
              repeatClient: 'Yes',
              location: 'Whitefield',
              city: 'Bengaluru',
              projectType: 'Commercial',
              subType: 'IT Park',
              sector: 'Real Estate',
              services: ['Architecture Design (AD)', 'Comprehensive Design (CD)', 'MEPF', 'Landscape (LS)'],
              scale: 'Large',
              plotAreaValue: 450000,
              plotAreaUnit: 'Sq. Ft.',
              source: 'Direct Business Development',
              sourcePercentage: 0,
              bdTeam: 'A',
              salesCategory: 'Strategic Anchor',
              feeType: 'On Carpet',
              tenureYears: 2,
              totalFees: 4500000,
              feesReceivedTillDate: 2500000,
              balanceRemaining: 2000000,
              payments: [
                {
                  id: 'pay-sample-1',
                  amount: 2500000,
                  date: '2026-03-10',
                  remarks: 'Mobilization advance against invoice #ING-01',
                  recordedBy: 'Kiran Kale',
                  createdAt: new Date().toISOString(),
                },
              ],
              team: 'Team 3',
              fsiValue: 3.5,
              fsiUnit: 'Sq. Ft.',
              status: 'Confirmed Appointment (CA)',
              freePitching: 'No',
              partnerInCharge: 'Kiran Kale',
              advanceAmount: 2500000,
              createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
            },
            {
              projectId: 'ING-PRJ-2026-00002',
              clientName: 'Godrej Properties Ltd',
              clientRepresentatives: [
                { id: 'rep-1', name: 'Vikram Godrej', email: 'vikram.g@godrejproperties.com' },
              ],
              repeatClient: 'No',
              location: 'Bandra Kurla Complex (BKC)',
              city: 'Mumbai',
              projectType: 'Mixed Use',
              subType: 'Residential + Commercial',
              sector: 'Real Estate',
              services: ['Master Planning (MP)', 'Architecture Design (AD)', 'Building Information Modelling (BIM)'],
              scale: 'Large',
              plotAreaValue: 12.5,
              plotAreaUnit: 'Acres',
              source: 'Associate Consultant',
              sourcePercentage: 5,
              bdTeam: 'B',
              salesCategory: 'Prime Luxury',
              feeType: 'Lumpsum',
              tenureYears: 3.5,
              totalFees: 8200000,
              feesReceivedTillDate: 1800000,
              balanceRemaining: 6400000,
              payments: [
                {
                  id: 'pay-sample-2',
                  amount: 1800000,
                  date: '2026-04-01',
                  remarks: 'Concept design token deposit',
                  recordedBy: 'Kiran Kale',
                  createdAt: new Date().toISOString(),
                },
              ],
              team: 'Team 7',
              fsiValue: 4.0,
              fsiUnit: 'Sq. Ft.',
              status: 'Paid Pitching (PP)',
              freePitching: 'No',
              partnerInCharge: 'Abhay Bhonsale',
              advanceAmount: 1800000,
              createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
            },
            {
              projectId: 'ING-PRJ-2026-00003',
              clientName: 'Maharashtra Industrial Development Corporation (MIDC)',
              clientRepresentatives: [
                { id: 'rep-1', name: 'S. K. Deshmukh', email: 'skdeshmukh@midcindia.org' },
              ],
              repeatClient: 'Yes',
              location: 'Chakan Industrial Zone',
              city: 'Pune',
              projectType: 'Industrial',
              subType: 'Logistic park',
              sector: 'Governmental',
              services: ['Urban Design (UD)', 'Structure (RCC)', 'Liaisoning (APP)'],
              scale: 'Large',
              plotAreaValue: 80,
              plotAreaUnit: 'Acres',
              source: 'Government RFP',
              sourcePercentage: 0,
              bdTeam: 'C',
              salesCategory: 'Infrastructure Mandate',
              feeType: 'On Plot Area',
              tenureYears: 1.5,
              totalFees: 2000000,
              feesReceivedTillDate: 0,
              balanceRemaining: 2000000,
              payments: [],
              team: 'Team 12',
              fsiValue: 1.5,
              fsiUnit: 'Sq. Mtr.',
              status: 'Free Pitching (FP)',
              freePitching: 'Yes',
              partnerInCharge: 'Kiran Kale',
              advanceAmount: 750000,
              createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
            },
          ];

          for (const item of sampleProjects) {
            await addDoc(collection(db, 'projects'), item);
          }

          // Seed initial sales categories
          const initialCats = ['Strategic Anchor', 'Prime Luxury', 'Infrastructure Mandate', 'Institutional'];
          for (const name of initialCats) {
            await addDoc(collection(db, 'sales_categories'), {
              name,
              createdAt: new Date().toISOString(),
            });
          }
        }
      } catch (e) {
        console.warn('Initial seeding note:', e);
      }
    };

    seedInitialDataIfNeeded();
  }, []);

  // -------------------------------------------------------------
  // Public Form Submission Handler
  // -------------------------------------------------------------
  const handleRegisterProject = async (
    formData: ProjectRegistrationFormData
  ): Promise<{ projectId: string }> => {
    const projectsPath = 'projects';
    const newProjectId = generateProjectId(projects.length);
    const nowIso = new Date().toISOString();

    const recordToSave = {
      ...formData,
      projectId: newProjectId,
      feesReceivedTillDate: 0,
      balanceRemaining: formData.totalFees !== '' ? Number(formData.totalFees) : '',
      payments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      await addDoc(collection(db, projectsPath), recordToSave);
      return { projectId: newProjectId };
    } catch (error) {
      console.error('Failed to save project:', error);
      handleFirestoreError(error, OperationType.CREATE, projectsPath);
      throw error;
    }
  };

  // -------------------------------------------------------------
  // Admin Operations: Update, Delete, Categories
  // -------------------------------------------------------------
  const handleUpdateProject = async (updatedProject: ProjectRecord) => {
    const projectsPath = 'projects';
    try {
      const docRef = doc(db, projectsPath, updatedProject.id);
      const { id, ...dataToUpdate } = updatedProject;
      await updateDoc(docRef, {
        ...dataToUpdate,
        updatedAt: new Date().toISOString(),
      });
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
    const projectsPath = 'projects';
    try {
      await deleteDoc(doc(db, projectsPath, projectToDelete.id));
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
    const catPath = 'sales_categories';
    try {
      await addDoc(collection(db, catPath), {
        name,
        createdAt: new Date().toISOString(),
      });
      showNotification(`Category "${name}" added.`);
    } catch (error) {
      console.error('Error adding sales category:', error);
      handleFirestoreError(error, OperationType.CREATE, catPath);
    }
  };

  const handleDeleteSalesCategory = async (id: string) => {
    const catPath = 'sales_categories';
    try {
      await deleteDoc(doc(db, catPath, id));
      showNotification('Category removed.');
    } catch (error) {
      console.error('Error deleting sales category:', error);
      handleFirestoreError(error, OperationType.DELETE, `${catPath}/${id}`);
    }
  };

  // Batch save for Excel import
  const handleSaveBatchImport = async (
    newProjects: ProjectRecord[],
    updatedProjects: ProjectRecord[]
  ) => {
    const projectsPath = 'projects';
    for (const p of newProjects) {
      const { id, ...data } = p;
      await addDoc(collection(db, projectsPath), data);
    }
    for (const p of updatedProjects) {
      const { id, ...data } = p;
      await updateDoc(doc(db, projectsPath, id), data);
    }
    showNotification(`Excel Import Complete: ${newProjects.length} added, ${updatedProjects.length} updated.`);
  };

  // -------------------------------------------------------------
  // Admin Authentication Session
  // -------------------------------------------------------------
  const handleLoginSuccess = (email: string) => {
    setAdminUser(email);
    sessionStorage.setItem('ingrain_admin_session', email);
    setCurrentView('admin');
    showNotification('Welcome Kiran Kale. Logged into Admin Dashboard.');
  };

  const handleLogout = () => {
    setAdminUser(null);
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
          {/* Public Header: Left: INGRAIN Official Logo | Right: Admin Login */}
          <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-2xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between">
              {/* Left: INGRAIN Official Logo */}
              <IngrainLogo size="md" variant="light" showSubtitle={true} />

              {/* Right: Admin Login */}
              <div className="flex items-center gap-3">
                {adminUser ? (
                  <button
                    type="button"
                    onClick={() => setCurrentView('admin')}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#34383B] text-white hover:bg-black text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#FF7900]" />
                    <span>Open Dashboard</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsLoginModalOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 hover:border-[#FF7900] hover:text-[#FF7900] text-[#34383B] text-xs font-semibold transition-all shadow-2xs cursor-pointer bg-white"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Admin Login</span>
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Main Public Form */}
          <main className="flex-1">
            <RegistrationForm
              salesCategoryOptions={salesCategoryNames}
              onSubmit={handleRegisterProject}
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
        /* ADMIN DASHBOARD VIEW */
        <div className="flex-1 flex flex-col">
          <AdminDashboard
            projects={projects}
            salesCategories={salesCategories}
            adminEmail={adminUser || 'Admin'}
            onLogout={handleLogout}
            onOpenNewRegistration={() => setCurrentView('public')}
            onViewProject={(p) => setSelectedProjectForView(p)}
            onEditProject={(p) => setSelectedProjectForEdit(p)}
            onDeleteProject={handleDeleteProject}
            onUpdateProject={handleUpdateProject}
            onOpenSalesCategorySettings={() => setIsSalesCategoryModalOpen(true)}
            onOpenExcelImport={() => setIsExcelImportModalOpen(true)}
            onRefreshData={() => showNotification('Database synced.')}
          />
        </div>
      )}

      {/* Admin Login Modal */}
      <AdminLoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* Project Details Modal */}
      <ProjectDetailsModal
        project={selectedProjectForView}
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
      />

      {/* Edit Project Modal */}
      <EditProjectModal
        project={selectedProjectForEdit}
        salesCategoryOptions={salesCategoryNames}
        onClose={() => setSelectedProjectForEdit(null)}
        onSave={handleUpdateProject}
      />

      {/* Sales Category Manager Modal */}
      <SalesCategoryManagerModal
        isOpen={isSalesCategoryModalOpen}
        categories={salesCategories}
        onClose={() => setIsSalesCategoryModalOpen(false)}
        onAddCategory={handleAddSalesCategory}
        onDeleteCategory={handleDeleteSalesCategory}
      />

      {/* Excel Import Modal */}
      <ExcelImportModal
        isOpen={isExcelImportModalOpen}
        existingProjects={projects}
        onClose={() => setIsExcelImportModalOpen(false)}
        onImportComplete={(count) => {
          showNotification(`Imported ${count} project records from Excel.`);
          setIsExcelImportModalOpen(false);
        }}
        onSaveBatch={handleSaveBatchImport}
      />
    </div>
  );
}
