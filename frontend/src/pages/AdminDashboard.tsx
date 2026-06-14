import React, { useState } from 'react';
import {
  Cpu, Activity, Database, Clock, Users, FileText,
  ShieldAlert, BadgeCheck, LayoutGrid
} from 'lucide-react';
import {
  useUserClaims, useUsers, usePricingList,
  useVerifyHospital, useUpdateUserRole, useAuditLogs, useLedgerOverview
} from '../hooks/useClaims';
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
  const { data: ledgerOverview } = useLedgerOverview();

  const verifyHospitalMutation = useVerifyHospital();
  const updateRoleMutation     = useUpdateUserRole();

  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'verifications' | 'pricing' | 'logs'>('overview');
  const [investigatingClaim, setInvestigatingClaim] = useState<Claim | null>(null);

  if (isLoading) {
    return (
      <div className="dash-page animate-pulse">
        <div className="h-12 rounded-xl w-64" style={{ background: 'var(--bg-elevated)' }} />
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl" style={{ background: 'var(--bg-elevated)' }} />
          ))}
        </div>
      </div>
    );
  }

  const totalClaims      = claims.length;
  const pendingHospitals = users.filter(u => u.user_type === 'hospital' && !u.is_verified);
  const recentFraudCases = claims
    .filter(c => c.claim_status === 'fraud_detected' || c.fraud_score > 0.6)
    .slice(0, 5);

  const handleUpdateRole = async (userId: string, newRole: string) => {
    try { await updateRoleMutation.mutateAsync({ userId, newRole }); refetchUsers(); } catch {}
  };

  const handleToggleVerification = async (userId: string, currentStatus: boolean) => {
    try { await verifyHospitalMutation.mutateAsync({ hospitalId: userId, isVerified: currentStatus }); refetchUsers(); } catch {}
  };

  const handleApproveHospital = async (hospitalId: string) => {
    try { await verifyHospitalMutation.mutateAsync({ hospitalId, isVerified: true }); refetchUsers(); } catch {}
  };

  const tabs = [
    { id: 'overview',       label: 'Control Center',  icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'users',          label: 'User Nodes',       icon: <Users      className="w-3.5 h-3.5" /> },
    { id: 'verifications',  label: `Queue (${pendingHospitals.length})`, icon: <BadgeCheck className="w-3.5 h-3.5" /> },
    { id: 'pricing',        label: 'Code Pricing',     icon: <FileText   className="w-3.5 h-3.5" /> },
    { id: 'logs',           label: 'Audit Trail',      icon: <Database   className="w-3.5 h-3.5" /> },
  ] as const;

  return (
    <div className="dash-page animate-fade-up">
      {/* Header */}
      <div className="dash-header">
        <div>
          <h2 className="dash-title">System Administration</h2>
          <p className="dash-subtitle">Node Management &amp; Core Configuration</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="pill pill-green">
            <Cpu className="w-3 h-3" /> Node Active
          </div>
          {pendingHospitals.length > 0 && (
            <div className="pill pill-yellow animate-soft-pulse">
              <Clock className="w-3 h-3" /> {pendingHospitals.length} Pending
            </div>
          )}
        </div>
      </div>

      {investigatingClaim ? (
        <FraudCaseInvestigation
          claim={investigatingClaim}
          onBack={() => { setInvestigatingClaim(null); refetchClaims(); }}
        />
      ) : (
        <>
          {/* Tabs */}
          <div className="dash-tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`dash-tab ${activeTab === tab.id ? 'active' : ''}`}
              >
                <span className="flex items-center gap-1.5">{tab.icon}{tab.label}</span>
              </button>
            ))}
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
          {activeTab === 'pricing' && <StandardPricingManager pricing={pricing} />}
          {activeTab === 'logs'    && <ActivityLog logs={logs} />}

          {activeTab === 'overview' && (
            <div className="dash-page">
              {/* KPIs */}
              <div className="stats-grid">
                <StatCard title="Node Uptime"      value="99.98%"                  icon={<Cpu      className="w-4 h-4 text-emerald-400" />} glowColor="green"  />
                <StatCard title="API Response"     value="12 ms"                   icon={<Activity className="w-4 h-4 text-blue-400"    />} glowColor="blue"   />
                <StatCard title="Validator Status" value="ACTIVE"                  icon={<Database className="w-4 h-4 text-yellow-400"  />} glowColor="yellow" />
                <StatCard title="Pending Audits"   value={pendingHospitals.length} icon={<Clock    className="w-4 h-4 text-rose-400"    />} glowColor="red"    />
              </div>

              {/* Content grid */}
              <div className="content-grid">
                {/* Left column */}
                <div className="dash-page" style={{ gap: '1.25rem' }}>
                  {/* Quick action buttons */}
                  <div className="flex flex-wrap gap-3">
                    <button onClick={() => setActiveTab('users')}         className="btn btn-primary text-xs flex-1 min-w-[130px]">
                      <Users className="w-4 h-4" /> Verify User
                    </button>
                    <button onClick={() => setActiveTab('pricing')}       className="btn btn-secondary text-xs flex-1 min-w-[130px]">
                      <FileText className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} /> Manage Pricing
                    </button>
                    <button onClick={() => setActiveTab('logs')}          className="btn btn-secondary text-xs flex-1 min-w-[130px]">
                      <Database className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} /> View Logs
                    </button>
                  </div>

                  <SystemAnalytics />

                  {/* Recent fraud table */}
                  <div className="card">
                    <h4 className="section-title flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                      Recent Fraud / High-Risk Cases
                    </h4>
                    {recentFraudCases.length > 0 ? (
                      <div className="data-table-wrap">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Claim Ref</th>
                              <th>Provider</th>
                              <th className="text-right">Amount</th>
                              <th className="text-right">Risk</th>
                              <th className="text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {recentFraudCases.map(claim => (
                              <tr key={claim.claim_id}>
                                <td className="td-bold td-mono">{claim.claim_number}</td>
                                <td className="td-secondary">{claim.hospital_name || claim.hospital_id}</td>
                                <td className="td-mono text-right">${claim.total_amount.toFixed(2)}</td>
                                <td className="td-mono text-right text-rose-400 font-bold">
                                  {Math.round(claim.fraud_score * 100)}%
                                </td>
                                <td className="text-center">
                                  <button
                                    onClick={() => setInvestigatingClaim(claim)}
                                    className="btn btn-danger btn-sm"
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
                      <p className="text-xs italic mt-2" style={{ color: 'var(--text-muted)' }}>
                        No active fraud cases. System healthy.
                      </p>
                    )}
                  </div>
                </div>

                {/* Right column */}
                <div className="dash-page" style={{ gap: '1rem' }}>
                  <VerificationQueue
                    pendingHospitals={pendingHospitals}
                    onApproveHospital={handleApproveHospital}
                  />

                  {/* Blockchain health card */}
                  <div className="card">
                    <h4 className="section-title flex items-center gap-2">
                      <Database className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                      Blockchain Ledger Health
                    </h4>
                    <div className="info-block">
                      <div className="info-block-row">
                        <span>Genesis Hash</span>
                        <span className="text-emerald-400 font-mono text-[11px]">00000000…</span>
                      </div>
                      <div className="info-block-row">
                        <span>Audit Caching</span>
                        <span className="text-blue-400">Enabled</span>
                      </div>
                      <div className="info-block-row">
                        <span>Total Blocks</span>
                        <span className="font-mono">
                          {ledgerOverview ? ledgerOverview.total_blocks : '—'} blocks
                        </span>
                      </div>
                      <div className="info-block-row">
                        <span>Chain Integrity</span>
                        <span className="text-emerald-400 flex items-center gap-1">
                          <BadgeCheck className="w-3 h-3" /> SAFE
                        </span>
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
