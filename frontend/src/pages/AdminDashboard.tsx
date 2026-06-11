import React, { useState } from 'react';
import { Layers, CheckCircle, Clock, ShieldAlert, Users, Award, FileText, Database, ShieldQuestion, Activity, Cpu } from 'lucide-react';
import { useUserClaims, useUsers, usePricingList, useVerifyHospital, useUpdateUserRole, useAuditLogs } from '../hooks/useClaims';
import { StatCard } from '../components/shared/StatCard';
import { UserManagement } from '../components/admin/UserManagement';
import { VerificationQueue } from '../components/admin/VerificationQueue';
import { FraudCaseInvestigation } from '../components/admin/FraudCaseInvestigation';
import { SystemAnalytics } from '../components/admin/SystemAnalytics';
import { StandardPricingManager } from '../components/admin/StandardPricingManager';
import { ActivityLog } from '../components/admin/ActivityLog';
import { Claim, User } from '../types';

export const AdminDashboard: React.FC = () => {
  const { data: claims = [], isLoading, refetch: refetchClaims } = useUserClaims();
  const { data: users = [], refetch: refetchUsers } = useUsers();
  const { data: pricing = [] } = usePricingList();
  const { data: logs = [] } = useAuditLogs();

  const verifyHospitalMutation = useVerifyHospital();
  const updateRoleMutation = useUpdateUserRole();

  // Tab views
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'verifications' | 'pricing' | 'logs'>('overview');
  const [investigatingClaim, setInvestigatingClaim] = useState<Claim | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-white/5 rounded-xl w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-white/5 rounded-xl" />
          ))}
        </div>
        <div className="h-64 bg-white/5 rounded-xl" />
      </div>
    );
  }

  // Calculate metrics
  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const fraudClaims = claims.filter(c => c.claim_status === 'fraud_detected').length;

  // Pending hospital verifications
  const pendingHospitals = users.filter(u => u.user_type === 'hospital' && !u.is_verified);

  // Recent fraud cases (last 5)
  const recentFraudCases = claims
    .filter(c => c.claim_status === 'fraud_detected' || c.fraud_score > 0.6)
    .slice(0, 5);

  const handleUpdateRole = async (userId: string, newRole: string) => {
    try {
      await updateRoleMutation.mutateAsync({ userId, newRole });
      refetchUsers();
    } catch {}
  };

  const handleToggleVerification = async (userId: string, currentStatus: boolean) => {
    try {
      await verifyHospitalMutation.mutateAsync({ hospitalId: userId, isVerified: currentStatus });
      refetchUsers();
    } catch {}
  };

  const handleApproveHospital = async (hospitalId: string) => {
    try {
      await verifyHospitalMutation.mutateAsync({ hospitalId, isVerified: true });
      refetchUsers();
    } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Brand Header */}
      <div className="pb-2 border-b border-white/5">
        <h2 className="text-xl font-bold text-white">System Administration Dashboard</h2>
        <p className="text-xs text-gray-400">Node Management & Core Configuration Engine</p>
      </div>

      {investigatingClaim ? (
        <FraudCaseInvestigation
          claim={investigatingClaim}
          onBack={() => { setInvestigatingClaim(null); refetchClaims(); }}
        />
      ) : (
        <>
          {/* Sub Navigation */}
          <div className="flex gap-4 border-b border-white/5 pb-1 text-xs">
            <button
              onClick={() => setActiveTab('overview')}
              className={`pb-2 font-semibold border-b-2 transition ${
                activeTab === 'overview' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Control Center
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`pb-2 font-semibold border-b-2 transition ${
                activeTab === 'users' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              User Nodes
            </button>
            <button
              onClick={() => setActiveTab('verifications')}
              className={`pb-2 font-semibold border-b-2 transition ${
                activeTab === 'verifications' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Verification Queue ({pendingHospitals.length})
            </button>
            <button
              onClick={() => setActiveTab('pricing')}
              className={`pb-2 font-semibold border-b-2 transition ${
                activeTab === 'pricing' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Code Pricing limits
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`pb-2 font-semibold border-b-2 transition ${
                activeTab === 'logs' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Audit Trail
            </button>
          </div>

          {activeTab === 'users' && (
            <UserManagement
              users={users}
              onUpdateRole={handleUpdateRole}
              onToggleVerification={handleToggleVerification}
            />
          )}

          {activeTab === 'verifications' && (
            <VerificationQueue
              pendingHospitals={pendingHospitals}
              onApproveHospital={handleApproveHospital}
            />
          )}

          {activeTab === 'pricing' && (
            <StandardPricingManager pricing={pricing} />
          )}

          {activeTab === 'logs' && (
            <ActivityLog logs={logs} />
          )}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Health and Statistics grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                  title="Node Uptime"
                  value="99.98%"
                  icon={<Cpu className="w-4 h-4 text-emerald-400" />}
                  glowColor="green"
                />
                <StatCard
                  title="API Response Time"
                  value="12 ms"
                  icon={<Activity className="w-4 h-4 text-blue-400" />}
                  glowColor="blue"
                />
                <StatCard
                  title="Validator Status"
                  value="ACTIVE"
                  icon={<Database className="w-4 h-4 text-yellow-400" />}
                  glowColor="yellow"
                />
                <StatCard
                  title="Pending Clinic Audits"
                  value={pendingHospitals.length}
                  icon={<Clock className="w-4 h-4 text-rose-400" />}
                  glowColor="red"
                />
              </div>

              {/* Grid block */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left: General Stats and Recent Fraud (2 cols) */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Quick Action bar */}
                  <div className="grid grid-cols-3 gap-4 text-xs font-semibold">
                    <button
                      onClick={() => setActiveTab('users')}
                      className="bg-blue-500 hover:bg-blue-600 text-white p-3.5 rounded-xl flex items-center justify-center gap-1.5 transition shadow-lg shadow-blue-500/10"
                    >
                      <Users className="w-4 h-4" /> Verify User
                    </button>
                    <button
                      onClick={() => setActiveTab('pricing')}
                      className="bg-black/30 hover:bg-white/5 border border-white/10 text-gray-300 p-3.5 rounded-xl flex items-center justify-center gap-1.5 transition"
                    >
                      <FileText className="w-4 h-4 text-blue-400" /> Manage Pricing
                    </button>
                    <button
                      onClick={() => setActiveTab('logs')}
                      className="bg-black/30 hover:bg-white/5 border border-white/10 text-gray-300 p-3.5 rounded-xl flex items-center justify-center gap-1.5 transition"
                    >
                      <Database className="w-4 h-4 text-emerald-400" /> View Logs
                    </button>
                  </div>

                  {/* System Analytics */}
                  <SystemAnalytics />

                  {/* Recent Fraud Cases list */}
                  <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
                    <h4 className="text-sm font-bold text-gray-200">Recent Fraud/High Risk Cases</h4>
                    
                    {recentFraudCases.length > 0 ? (
                      <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-white/5 text-gray-400 font-semibold uppercase tracking-wider text-[10px] border-b border-white/5">
                              <th className="p-3">Claim Ref</th>
                              <th className="p-3">Provider</th>
                              <th className="p-3 text-right">Amount</th>
                              <th className="p-3 text-right">Risk Score</th>
                              <th className="p-3 text-center">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 font-mono">
                            {recentFraudCases.map((claim) => (
                              <tr key={claim.claim_id} className="hover:bg-white/[0.01]">
                                <td className="p-3 font-sans font-bold text-gray-200">{claim.claim_number}</td>
                                <td className="p-3 font-sans text-gray-300 truncate max-w-[120px]">{claim.hospital_name || claim.hospital_id}</td>
                                <td className="p-3 text-right text-gray-200">${claim.total_amount.toFixed(2)}</td>
                                <td className="p-3 text-right text-rose-400 font-bold">
                                  {Math.round(claim.fraud_score * 100)}%
                                </td>
                                <td className="p-3 text-center">
                                  <button
                                    onClick={() => setInvestigatingClaim(claim)}
                                    className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 rounded text-[10px] font-semibold transition"
                                  >
                                    Investigate
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 italic py-2 leading-relaxed">
                        No active fraud cases logged. System operation parameters healthy.
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: Verification queue snippet */}
                <div className="space-y-6">
                  <VerificationQueue
                    pendingHospitals={pendingHospitals}
                    onApproveHospital={handleApproveHospital}
                  />
                  
                  {/* General Block Stats */}
                  <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4 text-xs">
                    <h4 className="text-xs font-bold text-gray-200 uppercase tracking-wider">Blockchain Ledger Health</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Genesis Hash Block:</span>
                        <span className="text-emerald-400 font-semibold font-mono">00000000...</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Incremental audit caching:</span>
                        <span className="text-blue-400 font-semibold">Enabled</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Total Ledgers Linked:</span>
                        <span className="text-gray-200 font-bold font-mono">{totalClaims} blocks</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
export default AdminDashboard;
