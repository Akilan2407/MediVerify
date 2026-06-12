import React, { useState } from 'react';
import { Cpu, Activity, Database, Clock, Users, FileText } from 'lucide-react';
import { useUserClaims, useUsers, usePricingList, useVerifyHospital, useUpdateUserRole, useAuditLogs } from '../hooks/useClaims';
import { StatCard } from '../components/shared/StatCard';
import { UserManagement } from '../components/admin/UserManagement';
import { VerificationQueue } from '../components/admin/VerificationQueue';
import { FraudCaseInvestigation } from '../components/admin/FraudCaseInvestigation';
import { SystemAnalytics } from '../components/admin/SystemAnalytics';
import { StandardPricingManager } from '../components/admin/StandardPricingManager';
import { ActivityLog } from '../components/admin/ActivityLog';
import { Claim } from '../types';

export const AdminDashboard: React.FC = () => {
  const { data: claims = [], isLoading, refetch: refetchClaims } = useUserClaims();
  const { data: users = [], refetch: refetchUsers } = useUsers();
  const { data: pricing = [] } = usePricingList();
  const { data: logs = [] } = useAuditLogs();

  const verifyHospitalMutation = useVerifyHospital();
  const updateRoleMutation = useUpdateUserRole();

  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'verifications' | 'pricing' | 'logs'>('overview');
  const [investigatingClaim, setInvestigatingClaim] = useState<Claim | null>(null);

  const tabClass = (active: boolean) =>
    `pb-2 font-semibold border-b-2 transition cursor-pointer text-xs ${
      active ? 'border-blue-500 text-blue-500' : 'border-transparent'
    }`;

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 rounded-xl w-48" style={{ background: 'var(--bg-elevated)' }} />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl" style={{ background: 'var(--bg-elevated)' }} />
          ))}
        </div>
      </div>
    );
  }

  const totalClaims = claims.length;
  const pendingHospitals = users.filter(u => u.user_type === 'hospital' && !u.is_verified);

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
      {/* Header */}
      <div className="pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
        <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>System Administration</h2>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Node Management & Core Configuration</p>
      </div>

      {investigatingClaim ? (
        <FraudCaseInvestigation claim={investigatingClaim} onBack={() => { setInvestigatingClaim(null); refetchClaims(); }} />
      ) : (
        <>
          {/* Tabs */}
          <div className="flex gap-4 pb-1 flex-wrap" style={{ borderBottom: '1px solid var(--border)' }}>
            <button onClick={() => setActiveTab('overview')} className={tabClass(activeTab === 'overview')}
              style={activeTab !== 'overview' ? { color: 'var(--text-secondary)' } : undefined}>Control Center</button>
            <button onClick={() => setActiveTab('users')} className={tabClass(activeTab === 'users')}
              style={activeTab !== 'users' ? { color: 'var(--text-secondary)' } : undefined}>User Nodes</button>
            <button onClick={() => setActiveTab('verifications')} className={tabClass(activeTab === 'verifications')}
              style={activeTab !== 'verifications' ? { color: 'var(--text-secondary)' } : undefined}>
              Verification Queue ({pendingHospitals.length})
            </button>
            <button onClick={() => setActiveTab('pricing')} className={tabClass(activeTab === 'pricing')}
              style={activeTab !== 'pricing' ? { color: 'var(--text-secondary)' } : undefined}>Code Pricing</button>
            <button onClick={() => setActiveTab('logs')} className={tabClass(activeTab === 'logs')}
              style={activeTab !== 'logs' ? { color: 'var(--text-secondary)' } : undefined}>Audit Trail</button>
          </div>

          {activeTab === 'users' && <UserManagement users={users} onUpdateRole={handleUpdateRole} onToggleVerification={handleToggleVerification} />}
          {activeTab === 'verifications' && <VerificationQueue pendingHospitals={pendingHospitals} onApproveHospital={handleApproveHospital} />}
          {activeTab === 'pricing' && <StandardPricingManager pricing={pricing} />}
          {activeTab === 'logs' && <ActivityLog logs={logs} />}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="Node Uptime" value="99.98%" icon={<Cpu className="w-4 h-4 text-emerald-400" />} glowColor="green" />
                <StatCard title="API Response" value="12 ms" icon={<Activity className="w-4 h-4 text-blue-400" />} glowColor="blue" />
                <StatCard title="Validator Status" value="ACTIVE" icon={<Database className="w-4 h-4 text-yellow-400" />} glowColor="yellow" />
                <StatCard title="Pending Audits" value={pendingHospitals.length} icon={<Clock className="w-4 h-4 text-rose-400" />} glowColor="red" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  {/* Quick actions */}
                  <div className="grid grid-cols-3 gap-4 text-xs font-semibold">
                    <button onClick={() => setActiveTab('users')} className="btn btn-primary gap-1.5 text-xs">
                      <Users className="w-4 h-4" /> Verify User
                    </button>
                    <button onClick={() => setActiveTab('pricing')} className="btn-secondary flex items-center justify-center gap-1.5 text-xs"
                      style={{ padding: '0.65rem', borderRadius: '10px', cursor: 'pointer' }}>
                      <FileText className="w-4 h-4 text-blue-400" /> Manage Pricing
                    </button>
                    <button onClick={() => setActiveTab('logs')} className="btn-secondary flex items-center justify-center gap-1.5 text-xs"
                      style={{ padding: '0.65rem', borderRadius: '10px', cursor: 'pointer' }}>
                      <Database className="w-4 h-4 text-emerald-400" /> View Logs
                    </button>
                  </div>

                  <SystemAnalytics />

                  {/* Recent fraud table */}
                  <div className="card">
                    <h4 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                      Recent Fraud / High Risk Cases
                    </h4>
                    {recentFraudCases.length > 0 ? (
                      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                              <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Claim Ref</th>
                              <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Provider</th>
                              <th className="p-3 text-[10px] font-semibold uppercase tracking-wider text-right">Amount</th>
                              <th className="p-3 text-[10px] font-semibold uppercase tracking-wider text-right">Risk</th>
                              <th className="p-3 text-[10px] font-semibold uppercase tracking-wider text-center">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {recentFraudCases.map((claim) => (
                              <tr key={claim.claim_id} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td className="p-3 font-bold" style={{ color: 'var(--text-primary)' }}>{claim.claim_number}</td>
                                <td className="p-3" style={{ color: 'var(--text-secondary)' }}>{claim.hospital_name || claim.hospital_id}</td>
                                <td className="p-3 text-right font-mono" style={{ color: 'var(--text-primary)' }}>${claim.total_amount.toFixed(2)}</td>
                                <td className="p-3 text-right text-rose-500 font-bold font-mono">{Math.round(claim.fraud_score * 100)}%</td>
                                <td className="p-3 text-center">
                                  <button
                                    onClick={() => setInvestigatingClaim(claim)}
                                    className="text-[10px] font-semibold px-2.5 py-1 rounded text-rose-500"
                                    style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', cursor: 'pointer' }}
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
                      <p className="text-xs italic py-2" style={{ color: 'var(--text-secondary)' }}>
                        No active fraud cases. System healthy.
                      </p>
                    )}
                  </div>
                </div>

                {/* Right column */}
                <div className="space-y-6">
                  <VerificationQueue pendingHospitals={pendingHospitals} onApproveHospital={handleApproveHospital} />

                  <div className="card">
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--text-primary)' }}>
                      Blockchain Ledger Health
                    </h4>
                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-secondary)' }}>Genesis Hash:</span>
                        <span className="text-emerald-500 font-semibold font-mono">00000000...</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-secondary)' }}>Audit caching:</span>
                        <span className="text-blue-500 font-semibold">Enabled</span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--text-secondary)' }}>Total Ledgers:</span>
                        <span className="font-bold font-mono" style={{ color: 'var(--text-primary)' }}>{totalClaims} blocks</span>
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
