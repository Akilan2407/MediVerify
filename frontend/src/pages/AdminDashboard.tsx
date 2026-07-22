import React, { useState } from 'react';
import {
  useUserClaims, useUsers, usePricingList,
  useVerifyHospital, useUpdateUserRole, useAuditLogs
} from '../hooks/useClaims';
import { UserManagement } from '../components/admin/UserManagement';
import { VerificationQueue } from '../components/admin/VerificationQueue';
import { FraudCaseInvestigation } from '../components/admin/FraudCaseInvestigation';
import { SystemAnalytics } from '../components/admin/SystemAnalytics';
import { StandardPricingManager } from '../components/admin/StandardPricingManager';
import { ActivityLog } from '../components/admin/ActivityLog';
import { Claim, User } from '../types';

type AdminTab = 'overview' | 'users' | 'verifications' | 'pricing' | 'logs' | 'analytics';

interface AdminDashboardProps {
  currentUser: User;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch: refetchClaims } = useUserClaims();
  const { data: users = [], refetch: refetchUsers } = useUsers();
  const { data: pricing = [] } = usePricingList();
  const { data: logs = [] } = useAuditLogs();

  const verifyHospitalMutation = useVerifyHospital();
  const updateRoleMutation = useUpdateUserRole();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [investigatingClaim, setInvestigatingClaim] = useState<Claim | null>(null);

  if (isLoading) return <div style={{ minHeight: '100vh', background: 'var(--paper)' }}></div>;

  const pendingHospitals = users.filter(u => u.user_type === 'hospital' && !u.is_verified);
  const recentFraudCases = claims.filter(c => c.claim_status === 'fraud_detected' || c.fraud_score > 0.6);

  const navItems: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Control Center' },
    { id: 'analytics', label: 'System Analytics' },
    { id: 'users', label: 'User Nodes' },
    { id: 'verifications', label: 'Verification Queue' },
    { id: 'pricing', label: 'Code Pricing' },
    { id: 'logs', label: 'Audit Trail' },
  ];

  return (
    <div className="app">
      {/* LEDGER RAIL */}
      <aside className="rail">
        <div className="brand">
          <div className="brand-mark">
            <svg viewBox="0 0 24 24" fill="none" stroke="#dfe3ec" strokeWidth="1.6"><circle cx="7" cy="7" r="3"/><circle cx="17" cy="17" r="3"/><path d="M9.5 9.5l5 5"/></svg>
          </div>
          <div>
            <div className="brand-name">MediVerify</div>
            <div className="brand-sub">Chain-of-Custody</div>
          </div>
        </div>

        <nav className="nav">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); setInvestigatingClaim(null); }}
              className={activeTab === item.id && !investigatingClaim ? 'active' : ''}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="chain-feed">
          <div className="chain-label">— Latest Blocks</div>
          <div className="chain-track">
            <div className="block"><b>#48213</b>a91f...c72e confirmed</div>
            <div className="block"><b>#48212</b>7cd0...44ab confirmed</div>
            <div className="block"><b>#48211</b>15e9...ff31 confirmed</div>
          </div>
          
          <div style={{ marginTop: '20px' }}>
             <button onClick={() => {
                import('../services/api').then(({ authService }) => {
                  authService.logout();
                  window.location.href = '/';
                });
              }} style={{ background: 'transparent', border: 'none', color: '#c3c9da', fontSize: '12px', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>
                Sign Out
              </button>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="main">
        <div className="tear-header">
          <div>
            <div className="role-tag">System Administration</div>
            <h1 className="tear-title">{currentUser.full_name}'s Control Center</h1>
          </div>
          <div className="stamp">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 6L9 17l-5-5"/></svg>
            <span>ACTIVE</span>
          </div>
        </div>

        {investigatingClaim ? (
          <div className="panel" style={{ padding: '24px' }}>
            <FraudCaseInvestigation claim={investigatingClaim} onBack={() => { setInvestigatingClaim(null); refetchClaims(); }} />
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                <div className="stats">
                  <div className="stat-card">
                    <div className="stat-label">Network Nodes</div>
                    <div className="stat-value">{users.length}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Total Ledgers</div>
                    <div className="stat-value">{claims.length}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Pending Verifications</div>
                    <div className="stat-value" style={{ color: 'var(--amber)' }}>{pendingHospitals.length}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">High Risk Flags</div>
                    <div className="stat-value red">{recentFraudCases.length}</div>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-head">
                    <h2>Urgent Audits</h2>
                  </div>
                  <table>
                    <thead>
                      <tr>
                        <th>Claim ID</th>
                        <th>Risk Score</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentFraudCases.length === 0 ? (
                        <tr><td colSpan={3} style={{ textAlign: 'center', padding: '20px', color: 'var(--ink-soft)' }}>No urgent cases.</td></tr>
                      ) : (
                        recentFraudCases.slice(0, 5).map(claim => (
                          <tr key={claim.claim_id}>
                            <td><span className="claim-id">{claim.claim_number}</span></td>
                            <td>
                              <span className="risk high">
                                {Math.round(claim.fraud_score * 100)}/100
                              </span>
                            </td>
                            <td>
                              <button className="btn btn-reject" onClick={() => setInvestigatingClaim(claim)}>Investigate</button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeTab === 'analytics' && <div className="panel" style={{ padding: '24px' }}><SystemAnalytics /></div>}
            {activeTab === 'users' && <div className="panel" style={{ padding: '24px' }}><UserManagement users={users} onUpdateRole={async (id, role) => { await updateRoleMutation.mutateAsync({ userId: id, newRole: role }); refetchUsers(); }} onToggleVerification={async (id, status) => { await verifyHospitalMutation.mutateAsync({ hospitalId: id, isVerified: status }); refetchUsers(); }} /></div>}
            {activeTab === 'verifications' && <div className="panel" style={{ padding: '24px' }}><VerificationQueue pendingHospitals={users.filter(u => u.user_type === 'hospital' && !u.is_verified)} onApproveHospital={async (id) => { await verifyHospitalMutation.mutateAsync({ hospitalId: id, isVerified: true }); refetchUsers(); }} /></div>}
            {activeTab === 'pricing' && <div className="panel" style={{ padding: '24px' }}><StandardPricingManager pricing={pricing} /></div>}
            {activeTab === 'logs' && <div className="panel" style={{ padding: '24px' }}><ActivityLog logs={logs} /></div>}
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
