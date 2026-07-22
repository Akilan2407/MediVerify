import React, { useState } from 'react';
import {
  Cpu, Activity, Database, Clock, Users, FileText,
  ShieldAlert, BadgeCheck, LayoutGrid, Settings,
  TrendingUp, Zap, CheckCircle2, ArrowRight,
  UserCog, ListChecks, DollarSign, ScrollText
} from 'lucide-react';
import {
  useUserClaims, useUsers, usePricingList,
  useVerifyHospital, useUpdateUserRole, useAuditLogs, useLedgerOverview
} from '../hooks/useClaims';
import { UserManagement } from '../components/admin/UserManagement';
import { VerificationQueue } from '../components/admin/VerificationQueue';
import { FraudCaseInvestigation } from '../components/admin/FraudCaseInvestigation';
import { SystemAnalytics } from '../components/admin/SystemAnalytics';
import { StandardPricingManager } from '../components/admin/StandardPricingManager';
import { ActivityLog } from '../components/admin/ActivityLog';
import { StatusBadge } from '../components/shared/StatusBadge';
import { Claim, User } from '../types';

type AdminTab = 'overview' | 'users' | 'verifications' | 'pricing' | 'logs' | 'analytics';

const KpiCard: React.FC<{
  label: string; value: string | number; icon: React.ReactNode;
  color: string; meta?: string; delay?: string;
}> = ({ label, value, icon, color, meta, delay }) => (
  <div
    className={`card animate-slide-up ${delay ?? ''}`}
    style={{ borderTop: `4px solid ${color}`, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{label}</span>
      <div style={{ color }}>{icon}</div>
    </div>
    <span style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>{value}</span>
    {meta && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{meta}</span>}
  </div>
);

interface AdminDashboardProps {
  currentUser: User;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch: refetchClaims } = useUserClaims();
  const { data: users = [], refetch: refetchUsers } = useUsers();
  const { data: pricing = [] } = usePricingList();
  const { data: logs = [] } = useAuditLogs();
  const { data: ledgerOverview } = useLedgerOverview();

  const verifyHospitalMutation = useVerifyHospital();
  const updateRoleMutation = useUpdateUserRole();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [investigatingClaim, setInvestigatingClaim] = useState<Claim | null>(null);

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
        <div className="hero-header animate-pulse" style={{ height: '200px' }} />
        <div style={{ maxWidth: '1200px', margin: '3rem auto', padding: '0 2rem' }}>
          <div className="h-64 rounded-xl animate-pulse" style={{ background: 'var(--bg-elevated)' }} />
        </div>
      </div>
    );
  }

  const pendingHospitals = users.filter(u => u.user_type === 'hospital' && !u.is_verified);
  const recentFraudCases = claims
    .filter(c => c.claim_status === 'fraud_detected' || c.fraud_score > 0.6)
    .slice(0, 8);

  const handleUpdateRole = async (userId: string, newRole: string) => {
    try { await updateRoleMutation.mutateAsync({ userId, newRole }); refetchUsers(); } catch { }
  };

  const handleToggleVerification = async (userId: string, currentStatus: boolean) => {
    try { await verifyHospitalMutation.mutateAsync({ hospitalId: userId, isVerified: currentStatus }); refetchUsers(); } catch { }
  };

  const handleApproveHospital = async (hospitalId: string) => {
    try { await verifyHospitalMutation.mutateAsync({ hospitalId, isVerified: true }); refetchUsers(); } catch { }
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Control Center', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'analytics', label: 'System Analytics', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'users', label: 'User Nodes', icon: <UserCog className="w-4 h-4" /> },
    { id: 'verifications', label: 'Verification Queue', icon: <ListChecks className="w-4 h-4" />, badge: pendingHospitals.length || undefined },
    { id: 'pricing', label: 'Code Pricing', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'logs', label: 'Audit Trail', icon: <ScrollText className="w-4 h-4" /> },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      
      {/* ── HERO HEADER ── */}
      <header className="hero-header">
        <div style={{ display: 'inline-block', background: '#25c2a1', color: '#fff', padding: '0.4rem 1rem', fontWeight: 800, fontSize: '0.9rem', letterSpacing: '0.05em', marginBottom: '1rem', borderRadius: '4px' }}>
          SYSTEM ADMINISTRATION
        </div>
        <h1>{currentUser.full_name || 'Admin Dashboard'}</h1>
        <p>Monitor blockchain integrity, manage nodes, and oversee global system analytics.</p>
        
        <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-elevated)', padding: '0.5rem 1rem', borderRadius: '999px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 8px #10B981' }} />
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            NODE ACTIVE · 99.98% UPTIME
          </span>
        </div>
      </header>

      {/* ── HORIZONTAL TABS ── */}
      <nav className="horizontal-tabs">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => { setActiveTab(item.id); setInvestigatingClaim(null); }}
            className={activeTab === item.id && !investigatingClaim ? 'active' : ''}
            style={activeTab === item.id && !investigatingClaim ? { '--fill-violet': 'rgba(37,194,161,0.1)', color: '#25c2a1' } as React.CSSProperties : {}}
          >
            {item.icon} {item.label}
            {item.badge ? (
              <span style={{ background: '#F59E0B', color: '#fff', padding: '0.1rem 0.4rem', borderRadius: '999px', fontSize: '0.7rem' }}>
                {item.badge}
              </span>
            ) : null}
          </button>
        ))}
      </nav>

      {/* ── CONTENT ── */}
      <main style={{ flex: 1, maxWidth: '1200px', width: '100%', margin: '0 auto', padding: '3rem 2rem' }}>
        
        {investigatingClaim ? (
          <div className="card animate-slide-up" style={{ borderTop: '4px solid #EF4444' }}>
            <FraudCaseInvestigation
              claim={investigatingClaim}
              onBack={() => { setInvestigatingClaim(null); refetchClaims(); }}
            />
          </div>
        ) : (
          <>
            {/* VIEW: OVERVIEW */}
            {activeTab === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                
                {/* KPI Ribbon */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
                  <KpiCard label="Network Nodes" value={users.length} icon={<Database />} color="#25c2a1" meta="Active participants" />
                  <KpiCard label="Total Ledgers" value={claims.length} icon={<Layers />} color="#0EA5E9" meta="Processed claims" />
                  <KpiCard label="Pending Hospitals" value={pendingHospitals.length} icon={<Users />} color="#F59E0B" meta="Awaiting verification" />
                  <KpiCard label="High Risk Flags" value={recentFraudCases.length} icon={<ShieldAlert />} color="#EF4444" meta="Requires audit" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem' }}>
                  {/* Left: System Analytics */}
                  <div className="card" style={{ borderTop: '4px solid #25c2a1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>System Health & Analytics</h3>
                    </div>
                    <SystemAnalytics claims={claims} />
                  </div>

                  {/* Right: Security & Alerts Panel */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    
                    {/* Node Status */}
                    <div className="card" style={{ borderTop: '4px solid #10B981' }}>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10B981' }}>
                        <Activity className="w-5 h-5" /> Network Status
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {[
                          { label: 'Consensus Rate', value: '100%', color: '#10B981' },
                          { label: 'Avg Block Time', value: '0.4s', color: '#0EA5E9' },
                          { label: 'Active Channels', value: '3', color: '#8B5CF6' },
                        ].map(row => (
                          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.4rem', borderBottom: '1px solid var(--border)' }}>
                            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{row.label}</span>
                            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: row.color, fontFamily: 'JetBrains Mono' }}>{row.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Fraud Alerts */}
                    <div className="card" style={{ borderTop: '4px solid #EF4444' }}>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#EF4444' }}>
                        <AlertTriangle className="w-5 h-5" /> Urgent Audits
                      </h3>
                      {recentFraudCases.length === 0 ? (
                        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1rem', fontSize: '0.9rem' }}>No urgent cases.</div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                          {recentFraudCases.slice(0, 4).map(claim => (
                            <div key={claim.claim_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', background: 'var(--bg-primary)', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border)' }} onClick={() => setInvestigatingClaim(claim)}>
                              <div>
                                <div style={{ fontSize: '0.85rem', fontWeight: 700, fontFamily: 'JetBrains Mono' }}>{claim.claim_number}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Risk Score: {Math.round(claim.fraud_score * 100)}/100</div>
                              </div>
                              <ArrowRight className="w-4 h-4 text-gray-400" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW: USERS */}
            {activeTab === 'users' && (
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #8B5CF6' }}>
                <div style={{ marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>User Node Directory</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>Manage all network participants, reassign roles, and audit access.</p>
                </div>
                <UserManagement users={users} onUpdateRole={handleUpdateRole} />
              </div>
            )}

            {/* VIEW: VERIFICATIONS */}
            {activeTab === 'verifications' && (
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #F59E0B' }}>
                <div style={{ marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>Hospital Credentialing</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>Review and approve pending institutional nodes.</p>
                </div>
                <VerificationQueue
                  hospitals={users.filter(u => u.user_type === 'hospital')}
                  onToggleVerification={handleToggleVerification}
                  onApprove={handleApproveHospital}
                />
              </div>
            )}

            {/* VIEW: PRICING */}
            {activeTab === 'pricing' && (
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #0EA5E9' }}>
                <div style={{ marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>Standard Code Pricing</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>Maintain the universal pricing ledger for automated upcoding detection.</p>
                </div>
                <StandardPricingManager pricing={pricing} onUpdate={refetchClaims} />
              </div>
            )}

            {/* VIEW: LOGS */}
            {activeTab === 'logs' && (
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #10B981' }}>
                <div style={{ marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>System Audit Trail</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>Immutable logs of every critical action performed on the network.</p>
                </div>
                <ActivityLog logs={logs} />
              </div>
            )}

            {/* VIEW: ANALYTICS */}
            {activeTab === 'analytics' && (
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #25c2a1' }}>
                <div style={{ marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>Global Analytics</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>Deep insights into ledger performance and fraud vectors.</p>
                </div>
                <SystemAnalytics claims={claims} />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
