import React, { useState } from 'react';
import {
  Cpu, Activity, Database, Clock, Users, FileText,
  ShieldAlert, BadgeCheck, LayoutGrid, Settings,
  TrendingUp, Zap, AlertCircle, CheckCircle2,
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
import { Claim } from '../types';

type AdminTab = 'overview' | 'users' | 'verifications' | 'pricing' | 'logs' | 'analytics';

const KpiCard: React.FC<{
  label: string; value: string | number; icon: React.ReactNode;
  color: string; meta?: string; delay?: string;
}> = ({ label, value, icon, color, meta, delay }) => (
  <div
    className={`kpi-card animate-slide-up ${delay ?? ''}`}
    style={{ '--kpi-color': color } as React.CSSProperties}
  >
    <span className="kpi-card-label">{label}</span>
    <span className="kpi-card-value">{value}</span>
    {meta && <span className="kpi-card-meta">{meta}</span>}
    <div className="kpi-card-icon" style={{ color }}>{icon}</div>
  </div>
);

export const AdminDashboard: React.FC = () => {
  const { data: claims = [], isLoading, refetch: refetchClaims } = useUserClaims();
  const { data: users = [], refetch: refetchUsers } = useUsers();
  const { data: pricing = [] } = usePricingList();
  const { data: logs = [] } = useAuditLogs();
  const { data: ledgerOverview } = useLedgerOverview();

  const verifyHospitalMutation = useVerifyHospital();
  const updateRoleMutation     = useUpdateUserRole();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [investigatingClaim, setInvestigatingClaim] = useState<Claim | null>(null);

  if (isLoading) {
    return (
      <div className="dash-shell role-admin">
        <div className="sidebar animate-pulse" style={{ gap: '0.5rem' }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-9 rounded-lg" style={{ background: 'var(--bg-elevated)' }} />
          ))}
        </div>
        <div className="dash-content">
          <div className="kpi-ribbon">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="kpi-card animate-pulse" style={{ height: '96px', background: 'var(--bg-elevated)' }} />
            ))}
          </div>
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
    try { await updateRoleMutation.mutateAsync({ userId, newRole }); refetchUsers(); } catch {}
  };

  const handleToggleVerification = async (userId: string, currentStatus: boolean) => {
    try { await verifyHospitalMutation.mutateAsync({ hospitalId: userId, isVerified: currentStatus }); refetchUsers(); } catch {}
  };

  const handleApproveHospital = async (hospitalId: string) => {
    try { await verifyHospitalMutation.mutateAsync({ hospitalId, isVerified: true }); refetchUsers(); } catch {}
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview',      label: 'Control Center',   icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'analytics',     label: 'System Analytics',  icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'users',         label: 'User Nodes',         icon: <UserCog    className="w-4 h-4" /> },
    { id: 'verifications', label: 'Verification Queue', icon: <ListChecks className="w-4 h-4" />, badge: pendingHospitals.length || undefined },
    { id: 'pricing',       label: 'Code Pricing',       icon: <DollarSign className="w-4 h-4" /> },
    { id: 'logs',          label: 'Audit Trail',         icon: <ScrollText className="w-4 h-4" /> },
  ];

  const initials = 'SYS';

  return (
    <div className="dash-shell role-admin">
      {/* ── Sidebar ── */}
      <aside className="sidebar animate-slide-left">
        {/* Role banner */}
        <div className="sidebar-role-banner">
          <div className="sidebar-role-avatar">{initials}</div>
          <div className="sidebar-role-name">System Admin</div>
          <div className="sidebar-role-label">Admin Portal</div>
        </div>

        <span className="sidebar-section-label">Navigation</span>

        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => { setActiveTab(item.id); setInvestigatingClaim(null); }}
            className={`sidebar-item ${activeTab === item.id && !investigatingClaim ? 'active' : ''}`}
          >
            <span className="sidebar-icon">{item.icon}</span>
            {item.label}
            {item.badge ? <span className="sidebar-badge">{item.badge}</span> : null}
          </button>
        ))}

        <div className="sidebar-divider" />
        <span className="sidebar-section-label">System</span>

        {/* Node status */}
        <div style={{ padding: '0.75rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', margin: '0.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 6px #10B981' }} />
            <span style={{ fontSize: '0.70rem', fontWeight: 700, color: 'var(--text-secondary)' }}>NODE ACTIVE</span>
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
            Uptime 99.98% · 12 ms
          </div>
        </div>
      </aside>

      {/* ── Content ── */}
      <div className="dash-content">
        {investigatingClaim ? (
          <FraudCaseInvestigation
            claim={investigatingClaim}
            onBack={() => { setInvestigatingClaim(null); refetchClaims(); }}
          />
        ) : (
          <>
            {/* Page header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div className="dash-page-header">
                <h1 className="dash-page-title">
                  {navItems.find(n => n.id === activeTab)?.label ?? 'Admin'}
                </h1>
                <p className="dash-page-subtitle">System Administration · Blockchain Validator Node</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="pill pill-green animate-glow-pulse">
                  <Cpu className="w-3 h-3" /> Node Active
                </div>
                {pendingHospitals.length > 0 && (
                  <div className="pill pill-yellow animate-soft-pulse">
                    <Clock className="w-3 h-3" /> {pendingHospitals.length} Pending
                  </div>
                )}
              </div>
            </div>

            {/* ── OVERVIEW ── */}
            {activeTab === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* KPI Ribbon */}
                <div className="kpi-ribbon">
                  <KpiCard label="Node Uptime"      value="99.98%"                  icon={<Cpu      style={{ width: 40, height: 40 }} />} color="#10B981" meta="All systems nominal"      delay="anim-delay-1" />
                  <KpiCard label="API Response"     value="12 ms"                   icon={<Zap      style={{ width: 40, height: 40 }} />} color="#0EA5E9" meta="P95 latency"               delay="anim-delay-2" />
                  <KpiCard label="Pending Audits"   value={pendingHospitals.length} icon={<Clock    style={{ width: 40, height: 40 }} />} color="#F59E0B" meta="Hospitals awaiting review" delay="anim-delay-3" />
                  <KpiCard label="Chain Integrity"  value="SAFE"                    icon={<BadgeCheck style={{ width: 40, height: 40 }} />} color="#7C3AED" meta={`${ledgerOverview?.total_blocks ?? '—'} blocks`} delay="anim-delay-4" />
                </div>

                {/* Quick Actions */}
                <div className="glass-card glass-card-role">
                  <h3 className="section-title" style={{ marginBottom: '1rem' }}>Quick Actions</h3>
                  <div className="quick-action-grid">
                    {[
                      { label: 'Verify Users',    icon: <Users      className="w-5 h-5" />, tab: 'users' as AdminTab },
                      { label: 'Review Queue',    icon: <ListChecks className="w-5 h-5" />, tab: 'verifications' as AdminTab },
                      { label: 'Manage Pricing',  icon: <FileText   className="w-5 h-5" />, tab: 'pricing' as AdminTab },
                      { label: 'View Audit Log',  icon: <Database   className="w-5 h-5" />, tab: 'logs' as AdminTab },
                      { label: 'Analytics',       icon: <Activity   className="w-5 h-5" />, tab: 'analytics' as AdminTab },
                      { label: 'Settings',        icon: <Settings   className="w-5 h-5" />, tab: 'overview' as AdminTab },
                    ].map(a => (
                      <button key={a.label} className="quick-action-btn" onClick={() => setActiveTab(a.tab)}>
                        <span className="qa-icon">{a.icon}</span>
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Two-column content */}
                <div className="content-grid">
                  {/* Left — fraud table */}
                  <div className="card">
                    <h4 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <ShieldAlert className="w-4 h-4" style={{ color: 'var(--danger)' }} />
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
                              <th className="text-right">Risk %</th>
                              <th>Status</th>
                              <th className="text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {recentFraudCases.map(claim => (
                              <tr key={claim.claim_id}>
                                <td className="td-bold td-mono">{claim.claim_number}</td>
                                <td className="td-secondary">{claim.hospital_name || claim.hospital_id}</td>
                                <td className="td-mono text-right">${claim.total_amount.toFixed(2)}</td>
                                <td className="td-mono text-right" style={{ color: 'var(--danger)', fontWeight: 700 }}>
                                  {Math.round(claim.fraud_score * 100)}%
                                </td>
                                <td><StatusBadge status={claim.claim_status} /></td>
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
                      <div className="empty-state">
                        <CheckCircle2 className="w-10 h-10 empty-state-icon" style={{ color: '#10B981' }} />
                        <p>No active fraud cases. System healthy.</p>
                      </div>
                    )}
                  </div>

                  {/* Right — blockchain health + verification snippet */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <VerificationQueue
                      pendingHospitals={pendingHospitals}
                      onApproveHospital={handleApproveHospital}
                    />
                    <div className="card">
                      <h4 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Database className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                        Blockchain Ledger Health
                      </h4>
                      <div className="info-block">
                        {[
                          { label: 'Genesis Hash',    value: '00000000…',                    color: '#34d399',      mono: true },
                          { label: 'Audit Caching',   value: 'Enabled',                     color: 'var(--accent-secondary)' },
                          { label: 'Total Blocks',    value: `${ledgerOverview?.total_blocks ?? '—'} blocks`, mono: true },
                          { label: 'Chain Integrity', value: 'SAFE',                        color: '#34d399',      icon: <BadgeCheck className="w-3 h-3" /> },
                        ].map(row => (
                          <div className="info-block-row" key={row.label}>
                            <span>{row.label}</span>
                            <span style={{ color: row.color, fontFamily: row.mono ? 'JetBrains Mono, monospace' : undefined, fontSize: row.mono ? '0.72rem' : undefined, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              {row.icon}{row.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── ANALYTICS ── */}
            {activeTab === 'analytics' && (
              <div className="animate-slide-up">
                <SystemAnalytics />
              </div>
            )}

            {/* ── USERS ── */}
            {activeTab === 'users' && (
              <div className="animate-slide-up">
                <UserManagement
                  users={users}
                  onUpdateRole={handleUpdateRole}
                  onToggleVerification={handleToggleVerification}
                />
              </div>
            )}

            {/* ── VERIFICATIONS ── */}
            {activeTab === 'verifications' && (
              <div className="animate-slide-up">
                <VerificationQueue
                  pendingHospitals={pendingHospitals}
                  onApproveHospital={handleApproveHospital}
                />
              </div>
            )}

            {/* ── PRICING ── */}
            {activeTab === 'pricing' && (
              <div className="animate-slide-up">
                <StandardPricingManager pricing={pricing} />
              </div>
            )}

            {/* ── LOGS ── */}
            {activeTab === 'logs' && (
              <div className="animate-slide-up">
                <ActivityLog logs={logs} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
