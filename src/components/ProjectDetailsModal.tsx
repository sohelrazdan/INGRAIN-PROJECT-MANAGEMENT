import React, { useState } from 'react';
import { ProjectRecord, ProjectPayment } from '../types.ts';
import { formatINR, formatDateTime, calculateProjectFinancials } from '../utils/formatters.ts';
import {
  X,
  Building2,
  User,
  Mail,
  Briefcase,
  MapPin,
  IndianRupee,
  Layers,
  Tag,
  Calendar,
  Edit3,
  Trash2,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
} from 'lucide-react';

interface ProjectDetailsModalProps {
  project: ProjectRecord | null;
  onClose: () => void;
  onEdit: (project: ProjectRecord) => void;
  onDelete: (project: ProjectRecord) => void;
  onUpdateProject?: (project: ProjectRecord) => Promise<void>;
}

export const ProjectDetailsModal: React.FC<ProjectDetailsModalProps> = ({
  project,
  onClose,
  onEdit,
  onDelete,
  onUpdateProject,
}) => {
  if (!project) return null;

  // Payment Tracking State for direct additions from Dossier
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [payAmount, setPayAmount] = useState<number | ''>('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payRemarks, setPayRemarks] = useState('');
  const [isSavingPayment, setIsSavingPayment] = useState(false);

  const financials = calculateProjectFinancials(project);

  const handleAddPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (payAmount === '' || Number(payAmount) <= 0 || !onUpdateProject) return;

    setIsSavingPayment(true);
    try {
      const newPayment: ProjectPayment = {
        id: `pay-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        amount: Number(payAmount),
        date: payDate,
        remarks: payRemarks.trim(),
        recordedBy: 'Admin',
        createdAt: new Date().toISOString(),
      };

      const updatedPayments = [...(project.payments || []), newPayment];
      const updatedTotalReceived = financials.feesReceivedTillDate + Number(payAmount);
      const totalFeesVal = typeof project.totalFees === 'number' ? project.totalFees : null;
      const updatedBalance = totalFeesVal !== null ? totalFeesVal - updatedTotalReceived : null;

      const updatedProject: ProjectRecord = {
        ...project,
        payments: updatedPayments,
        feesReceivedTillDate: updatedTotalReceived,
        balanceRemaining: updatedBalance !== null ? updatedBalance : '',
        updatedAt: new Date().toISOString(),
      };

      await onUpdateProject(updatedProject);
      setPayAmount('');
      setPayRemarks('');
      setShowAddPayment(false);
    } catch (err) {
      console.error('Failed to add payment:', err);
    } finally {
      setIsSavingPayment(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-200 my-8">
        {/* Header */}
        <div className="p-6 bg-[#34383B] text-white rounded-t-2xl flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-[#FF7900] font-semibold">
                Project Dossier & Payment Tracking
              </div>
              <h3 className="text-xl font-bold font-mono">{project.projectId}</h3>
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

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-[#34383B]">
          {/* Top Key Facts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-[#F5F5F4] border border-gray-200">
            <div>
              <span className="text-xs text-gray-500 font-medium block">1. Client Name</span>
              <span className="text-base font-bold text-[#34383B]">{project.clientName}</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 font-medium block">3. Repeat Client</span>
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold mt-0.5 ${
                  project.repeatClient === 'Yes'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {project.repeatClient || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-gray-500 font-medium block">6. Project Type</span>
              <span className="font-semibold text-[#34383B]">{project.projectType || '—'}</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 font-medium block">7. Sub Type</span>
              <span className="font-medium text-gray-700">{project.subType || '—'}</span>
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* NEW SECTION: FEES & PAYMENT TRACKING */}
          {/* ------------------------------------------------------------- */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-gray-50 to-orange-50/30 border-2 border-orange-200/70 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#FF7900]" />
                <h4 className="font-bold text-sm sm:text-base text-[#34383B]">
                  Fees & Payment Tracking
                </h4>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  financials.paymentStatus === 'Fully Paid'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : financials.paymentStatus === 'Partially Paid'
                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                    : financials.paymentStatus === 'Overpaid'
                    ? 'bg-red-100 text-red-800 border border-red-200'
                    : 'bg-gray-100 text-gray-700 border border-gray-200'
                }`}
              >
                {financials.paymentStatus}
              </span>
            </div>

            {/* Overpayment Alert */}
            {financials.isOverpaid && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>
                  <strong>Overpayment Notice:</strong> Total fees received exceed total contracted fees by{' '}
                  <strong>{formatINR(Math.abs(financials.balanceRemaining || 0))}</strong>.
                </span>
              </div>
            )}

            {/* 3 Main Figures Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* 1. Total Fees */}
              <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  1. Total Fees
                </span>
                <span className="text-xl font-black text-[#34383B] mt-1 block">
                  {financials.totalFees !== null ? formatINR(financials.totalFees) : 'Not Specified'}
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">From Field 17 (Total Fees)</span>
              </div>

              {/* 2. Fees Received Till Date */}
              <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  2. Fees Received Till Date
                </span>
                <span className="text-xl font-black text-emerald-600 mt-1 block">
                  {formatINR(financials.feesReceivedTillDate)}
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  {financials.totalPaymentsCount > 0
                    ? `From ${financials.totalPaymentsCount} recorded payment(s)`
                    : 'Direct client payment entry'}
                </span>
              </div>

              {/* 3. Balance Remaining */}
              <div className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider block">
                  3. Balance Remaining
                </span>
                <span
                  className={`text-xl font-black mt-1 block ${
                    financials.isOverpaid
                      ? 'text-red-600'
                      : (financials.balanceRemaining || 0) === 0 && financials.totalFees !== null
                      ? 'text-emerald-600'
                      : 'text-[#FF7900]'
                  }`}
                >
                  {financials.balanceRemaining !== null
                    ? formatINR(financials.balanceRemaining)
                    : '—'}
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5 block">
                  Total Fees − Received Till Date
                </span>
              </div>
            </div>

            {/* Payment History List */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#FF7900]" />
                  <span>Payment History ({project.payments?.length || 0})</span>
                </span>
                {onUpdateProject && (
                  <button
                    type="button"
                    onClick={() => setShowAddPayment(!showAddPayment)}
                    className="text-xs font-semibold text-[#FF7900] hover:text-[#E06A00] flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddPayment ? 'Cancel' : 'Add Payment'}</span>
                  </button>
                )}
              </div>

              {/* Add Payment Form */}
              {showAddPayment && (
                <form
                  onSubmit={handleAddPaymentSubmit}
                  className="p-3 bg-white rounded-xl border border-orange-200 shadow-xs mb-3 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold text-gray-600 block mb-0.5">
                        Payment Amount (₹) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        required
                        value={payAmount}
                        onChange={(e) =>
                          setPayAmount(e.target.value === '' ? '' : parseFloat(e.target.value))
                        }
                        placeholder="e.g. 500000"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs text-[#34383B] focus:border-[#FF7900] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-gray-600 block mb-0.5">
                        Payment Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={payDate}
                        onChange={(e) => setPayDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs text-[#34383B] focus:border-[#FF7900] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-gray-600 block mb-0.5">
                        Remarks (Optional)
                      </label>
                      <input
                        type="text"
                        value={payRemarks}
                        onChange={(e) => setPayRemarks(e.target.value)}
                        placeholder="e.g. Stage 1 milestone / Cheque"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs text-[#34383B] focus:border-[#FF7900] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddPayment(false)}
                      className="px-3 py-1 rounded text-xs text-gray-600 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingPayment}
                      className="px-3.5 py-1 bg-[#FF7900] hover:bg-[#E06A00] text-white text-xs font-semibold rounded shadow-xs"
                    >
                      {isSavingPayment ? 'Saving...' : 'Record Payment'}
                    </button>
                  </div>
                </form>
              )}

              {project.payments && project.payments.length > 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-100 text-gray-600 border-b border-gray-200">
                      <tr>
                        <th className="p-2.5 font-semibold">Date</th>
                        <th className="p-2.5 font-semibold">Amount (₹)</th>
                        <th className="p-2.5 font-semibold">Remarks</th>
                        <th className="p-2.5 font-semibold">Recorded By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {project.payments.map((pay) => (
                        <tr key={pay.id} className="hover:bg-gray-50/50">
                          <td className="p-2.5 font-mono text-gray-600">{pay.date}</td>
                          <td className="p-2.5 font-bold text-emerald-700">{formatINR(pay.amount)}</td>
                          <td className="p-2.5 text-gray-600">{pay.remarks || '—'}</td>
                          <td className="p-2.5 text-gray-400">{pay.recordedBy || 'Admin'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-gray-400 italic">No individual payment entries recorded yet.</p>
              )}
            </div>
          </div>

          {/* 2. Client Representatives */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#FF7900]" />
              <span>2. Client Representatives ({project.clientRepresentatives?.length || 0})</span>
            </h4>
            {project.clientRepresentatives && project.clientRepresentatives.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {project.clientRepresentatives.map((rep, idx) => (
                  <div key={idx} className="p-3 rounded-lg border border-gray-200 bg-white">
                    <div className="font-semibold text-sm text-[#34383B]">
                      {rep.name || 'Unnamed Representative'}
                    </div>
                    {rep.email ? (
                      <a
                        href={`mailto:${rep.email}`}
                        className="text-xs text-[#FF7900] hover:underline flex items-center gap-1 mt-1"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{rep.email}</span>
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400 mt-1 block">No email provided</span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic">No client representatives recorded.</p>
            )}
          </div>

          {/* Location & Sector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-gray-100 pt-4">
            <div>
              <span className="text-xs text-gray-500 block">4. Location</span>
              <span className="font-medium flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span>{project.location || '—'}</span>
              </span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">5. City</span>
              <span className="font-medium mt-0.5 block">{project.city || '—'}</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">8. Sector</span>
              <span className="font-medium mt-0.5 block">{project.sector || '—'}</span>
            </div>
          </div>

          {/* 9. Services */}
          <div className="space-y-2 border-t border-gray-100 pt-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#FF7900]" />
              <span>9. Registered Services ({project.services?.length || 0})</span>
            </h4>
            {project.services && project.services.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {project.services.map((srv, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-orange-50 text-[#FF7900] border border-orange-200 rounded-full text-xs font-medium"
                  >
                    {srv}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic">No services specified.</p>
            )}
          </div>

          {/* Scale, Plot Area, FSI */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-gray-100 pt-4">
            <div>
              <span className="text-xs text-gray-500 block">10. Scale</span>
              <span className="font-medium block">{project.scale || '—'}</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">11. Plot Area</span>
              <span className="font-medium block">
                {project.plotAreaValue !== '' && project.plotAreaValue !== undefined
                  ? `${project.plotAreaValue} ${project.plotAreaUnit}`
                  : '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">19. FSI</span>
              <span className="font-medium block">
                {project.fsiValue !== '' && project.fsiValue !== undefined
                  ? `${project.fsiValue} ${project.fsiUnit}`
                  : '—'}
              </span>
            </div>
          </div>

          {/* BD Team, Team, Sales Category, Fee Type */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 border-t border-gray-100 pt-4">
            <div>
              <span className="text-xs text-gray-500 block">13. BD Team</span>
              <span className="font-bold text-[#FF7900] block">Team {project.bdTeam || '—'}</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">18. Team</span>
              <span className="font-medium block">{project.team || '—'}</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">14. Sales Category</span>
              <span className="font-medium block">{project.salesCategory || '—'}</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">15. Fee Type</span>
              <span className="font-medium block">{project.feeType || '—'}</span>
            </div>
          </div>

          {/* 16. Tenure (Years) & 17. Total Fees */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-gray-100 pt-4">
            <div>
              <span className="text-xs text-gray-500 block">16. Tenure (Years)</span>
              <span className="font-semibold text-[#34383B] block mt-0.5">
                {project.tenureYears !== '' && project.tenureYears !== undefined
                  ? `${project.tenureYears} Years`
                  : '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">17. Total Fees (₹)</span>
              <span className="font-bold text-emerald-700 block mt-0.5">
                {project.totalFees !== '' && project.totalFees !== undefined
                  ? formatINR(project.totalFees)
                  : '—'}
              </span>
            </div>
          </div>

          {/* Source & Source Percentage */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-gray-100 pt-4">
            <div>
              <span className="text-xs text-gray-500 block">12. Source</span>
              <span className="font-medium block">{project.source || '—'}</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">Source Percentage</span>
              <span className="font-medium block">
                {project.sourcePercentage !== '' && project.sourcePercentage !== undefined
                  ? `${project.sourcePercentage}%`
                  : '—'}
              </span>
            </div>
          </div>

          {/* Status & Immediate Action Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 border-t border-gray-100 pt-4 p-4 bg-orange-50/40 rounded-xl border border-orange-100">
            <div>
              <span className="text-xs text-gray-500 block">20. Status</span>
              <span className="font-bold text-[#34383B] text-xs block mt-0.5">
                {project.status || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">21. Free Pitching</span>
              <span className="font-semibold text-gray-800 block mt-0.5">
                {project.freePitching || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">22. Partner In Charge</span>
              <span className="font-semibold text-gray-800 block mt-0.5">
                {project.partnerInCharge || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">23. Advance Amount (Approx.)</span>
              <span className="font-bold text-[#FF7900] text-sm block mt-0.5">
                {formatINR(project.advanceAmount)}
              </span>
            </div>
          </div>

          {/* Registration Timestamps */}
          <div className="border-t border-gray-100 pt-4 flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Registered on: {formatDateTime(project.createdAt)}</span>
            </div>
            {project.updatedAt && (
              <div>Last updated: {formatDateTime(project.updatedAt)}</div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 rounded-b-2xl flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => onDelete(project)}
            className="px-3.5 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Project</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(project)}
              className="px-4 py-2 rounded-lg bg-[#34383B] hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Project</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
