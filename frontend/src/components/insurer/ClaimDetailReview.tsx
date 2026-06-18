import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, FileText, ChevronLeft, Info, Check, X, DollarSign, AlertTriangle } from 'lucide-react';
import { Claim } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { FraudScoreIndicator } from '../shared/FraudScoreIndicator';
import { useApproveClaim, useRejectClaim } from '../../hooks/useClaims';
import { toast } from 'react-toastify';

interface ClaimDetailReviewProps {
  claim: Claim;
  onBack: () => void;
}

export const ClaimDetailReview: React.FC<ClaimDetailReviewProps> = ({ claim, onBack }) => {
  const approveClaimMutation = useApproveClaim();
  const rejectClaimMutation = useRejectClaim();

  const [activeTab, setActiveTab] = useState<'info' | 'items' | 'docs' | 'ai'>('info');
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approvedAmount, setApprovedAmount] = useState<number>(claim.total_amount);
  const [rejectionReason, setRejectionReason] = useState('Pricing anomaly flagged (>30% deviation)');
  const [customReason, setCustomReason] = useState('');

  const predefinedReasons = [
    'Pricing anomaly flagged (>30% deviation)',
    'Clinical accreditation node verification required',
    'Treatment details code mismatch',
    'Suspected duplicate claim record',
    'Incomplete clinical supporting documents',
  ];

  const handleApprove = async () => {
    try {
      await approveClaimMutation.mutateAsync(claim.claim_id);
      toast.success('Claim approved. Block generated and locked.');
      setShowApproveModal(false);
      onBack();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to approve claim');
    }
  };

  const handleReject = async () => {
    const finalReason = rejectionReason === 'Other (provide details below)' ? customReason : rejectionReason;
    if (!finalReason) { toast.warning('Please enter a rejection reason.'); return; }
    try {
      await rejectClaimMutation.mutateAsync({ claimId: claim.claim_id, reason: finalReason });
      toast.success('Claim rejected successfully');
      setShowRejectModal(false);
      onBack();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to reject claim');
    }
  };

  const TABS = [
    { id: 'info', label: 'Claim Info' },
    { id: 'items', label: 'Bill Items' },
    { id: 'docs', label: 'Documents' },
    { id: 'ai', label: 'AI Risk Audit' },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs transition hover:opacity-80"
        style={{ color: 'var(--text-secondary)', cursor: 'pointer', background: 'none', border: 'none' }}
      >
        <ChevronLeft style={{ width: '1rem', height: '1rem' }} /> Back to Claims Queue
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left pane */}
        <div className="lg:col-span-2 space-y-5">
          <div className="card space-y-5">
            {/* Header */}
            <div className="flex justify-between items-start pb-4" style={{ borderBottom: '2px solid var(--border)' }}>
              <div>
                <span className="col-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{claim.claim_id}</span>
                <h3 className="text-xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{claim.claim_number}</h3>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={claim.claim_status} />
                {claim.claim_status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowRejectModal(true)}
                      className="btn btn-sm"
                      style={{
                        background: 'rgba(239,68,68,0.08)', color: '#f87171',
                        border: '1px solid rgba(239,68,68,0.25)', cursor: 'pointer', gap: '0.3rem',
                      }}
                    >
                      <X style={{ width: '0.85rem', height: '0.85rem' }} /> Reject
                    </button>
                    <button
                      onClick={() => setShowApproveModal(true)}
                      className="btn btn-sm btn-success"
                      style={{ gap: '0.3rem', cursor: 'pointer' }}
                    >
                      <Check style={{ width: '0.85rem', height: '0.85rem' }} /> Approve
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', gap: '0.25rem' }}>
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '0.5rem 1rem',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    borderBottom: `2px solid ${activeTab === tab.id ? 'var(--accent-primary)' : 'transparent'}`,
                    color: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--text-muted)',
                    transition: 'color 0.15s, border-color 0.15s',
                    marginBottom: '-1px',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="text-sm pt-1 animate-fade-in">
              {/* Claim Info */}
              {activeTab === 'info' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {[
                    { label: 'Patient Full Name', value: claim.patient_name || claim.patient_id },
                    { label: 'Medical Provider', value: claim.hospital_name || claim.hospital_id },
                    { label: 'Total Billed Amount', value: `$${claim.total_amount.toFixed(2)}`, large: true },
                    { label: 'Billed Date', value: new Date(claim.created_at).toLocaleString() },
                  ].map((field, i) => (
                    <div key={i} className="form-section" style={{ padding: '0.85rem 1rem' }}>
                      <span className="form-label" style={{ marginBottom: '0.35rem' }}>{field.label}</span>
                      <span
                        style={{
                          fontWeight: field.large ? 800 : 600,
                          fontSize: field.large ? '1.25rem' : '0.9rem',
                          color: field.large ? 'var(--accent-primary)' : 'var(--text-primary)',
                          fontFamily: field.large ? "'JetBrains Mono', monospace" : 'inherit',
                          display: 'block',
                        }}
                      >
                        {field.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Bill Items */}
              {activeTab === 'items' && (
                <div className="pro-table-wrap">
                  <table className="pro-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Billing Item</th>
                        <th className="col-center">Qty</th>
                        <th className="col-right">Unit Price</th>
                        <th className="col-right">Deviation</th>
                        <th className="col-center">Audit Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {claim.items?.map((item, idx) => (
                        <tr key={idx}>
                          <td>
                            <span
                              className="badge"
                              style={{
                                background: 'rgba(20,184,166,0.08)', color: 'var(--accent-primary)',
                                borderColor: 'rgba(20,184,166,0.2)', fontSize: '0.62rem',
                              }}
                            >
                              {item.bill_category}
                            </span>
                          </td>
                          <td className="col-bold">{item.bill_item_name}</td>
                          <td className="col-center col-mono">{item.quantity}</td>
                          <td className="col-amount">${item.unit_price.toFixed(2)}</td>
                          <td className="col-right">
                            <span
                              style={{
                                fontFamily: "'JetBrains Mono', monospace",
                                fontWeight: 700,
                                fontSize: '0.78rem',
                                color: item.price_deviation > 30 ? '#ef4444'
                                  : item.price_deviation > 0 ? '#f59e0b'
                                  : '#34d399',
                              }}
                            >
                              {item.price_deviation > 0 ? '+' : ''}{item.price_deviation}%
                            </span>
                          </td>
                          <td className="col-center">
                            {item.is_validated ? (
                              <span className="badge badge-success" style={{ fontSize: '0.6rem' }}>Verified</span>
                            ) : (
                              <span className="badge badge-danger" style={{ fontSize: '0.6rem', animation: 'soft-pulse 2s ease-in-out infinite' }}>
                                Deviation Flag
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Documents */}
              {activeTab === 'docs' && (
                <div className="space-y-3">
                  <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>Pre-fetched clinical files from IPFS:</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { name: 'medical_report_signed.pdf', size: '2.4 MB' },
                      { name: 'hospital_bill_invoice.pdf', size: '850 KB' },
                    ].map((doc, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-3.5 rounded-xl transition"
                        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{
                            padding: '0.5rem', borderRadius: '8px',
                            background: 'rgba(59,130,246,0.1)', color: '#60a5fa', flexShrink: 0
                          }}>
                            <FileText style={{ width: '1.1rem', height: '1.1rem' }} />
                          </div>
                          <div>
                            <p className="font-semibold text-xs" style={{ color: 'var(--text-primary)' }}>{doc.name}</p>
                            <span className="col-mono" style={{ fontSize: '0.68rem' }}>{doc.size}</span>
                          </div>
                        </div>
                        <button style={{ background: 'none', border: 'none', color: '#60a5fa', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                          View IPFS
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Analysis */}
              {activeTab === 'ai' && (
                <div className="space-y-4">
                  <div
                    className="p-4 rounded-xl space-y-2"
                    style={{ background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.15)' }}
                  >
                    <h5
                      className="font-bold flex items-center gap-1.5"
                      style={{ fontSize: '0.72rem', color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.08em' }}
                    >
                      <Info style={{ width: '0.9rem', height: '0.9rem' }} /> AI Scoring Breakdown
                    </h5>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                      {claim.ai_verification_result}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="form-section" style={{ padding: '0.85rem 1rem' }}>
                      <span className="form-label" style={{ marginBottom: '0.4rem' }}>Provider verified node</span>
                      <span style={{
                        fontWeight: 700, fontSize: '0.85rem',
                        color: claim.fraud_score > 0.3 ? '#ef4444' : '#34d399',
                      }}>
                        {claim.fraud_score > 0.3 ? 'Flagged Node' : 'Clear Node'}
                      </span>
                    </div>
                    <div className="form-section" style={{ padding: '0.85rem 1rem' }}>
                      <span className="form-label" style={{ marginBottom: '0.4rem' }}>Item deviations</span>
                      <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)', fontFamily: "'JetBrains Mono', monospace" }}>
                        {claim.items?.filter(item => !item.is_validated).length || 0}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right pane: Risk */}
        <div className="space-y-5">
          <div className="card space-y-4">
            <h4
              style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em' }}
            >
              AI Fraud Evaluation
            </h4>
            <FraudScoreIndicator score={claim.fraud_score} />
            <div className="form-section" style={{ padding: '0.85rem 1rem' }}>
              <span className="form-label" style={{ marginBottom: '0.5rem' }}>Risk Classification</span>
              <p
                style={{
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  textTransform: 'capitalize',
                  color: claim.fraud_risk_level === 'critical' ? '#ef4444'
                    : claim.fraud_risk_level === 'high' ? '#f97316'
                    : claim.fraud_risk_level === 'medium' ? '#f59e0b'
                    : '#34d399',
                  animation: claim.fraud_risk_level === 'critical' ? 'soft-pulse 1.5s ease-in-out infinite' : 'none',
                }}
              >
                {claim.fraud_risk_level} Risk Profile
              </p>
              <p className="text-xs mt-2" style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Pricing markup indices combined with blockchain node validation histories.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Approve Modal ── */}
      {showApproveModal && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 50, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', padding: '1rem',
          }}
        >
          <div
            className="animate-slide-up"
            style={{
              background: 'var(--bg-secondary)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)', maxWidth: '420px', width: '100%',
              padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{ padding: '0.65rem', borderRadius: '12px', background: 'rgba(16,185,129,0.12)', color: '#34d399', flexShrink: 0 }}>
                <ShieldCheck style={{ width: '1.4rem', height: '1.4rem' }} />
              </div>
              <div>
                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem' }}>Confirm Payout Approval</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>Claim {claim.claim_number}</p>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                <DollarSign style={{ width: '0.7rem', height: '0.7rem' }} />
                Approved Amount ($) <span className="label-required">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={approvedAmount}
                onChange={(e) => setApprovedAmount(parseFloat(e.target.value) || 0)}
                className="form-input"
                style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: '1.1rem' }}
              />
              <div
                className="grid grid-cols-2 gap-2 mt-1.5"
                style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}
              >
                <div
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                >
                  Insurance (80%): <strong style={{ color: '#34d399' }}>${(approvedAmount * 0.8).toFixed(2)}</strong>
                </div>
                <div
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                >
                  Patient (20%): <strong style={{ color: '#60a5fa' }}>${(approvedAmount * 0.2).toFixed(2)}</strong>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setShowApproveModal(false)}
                className="btn btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleApprove}
                disabled={approveClaimMutation.isPending}
                className="btn btn-success flex-1"
                style={{ cursor: 'pointer' }}
              >
                {approveClaimMutation.isPending ? 'Processing...' : 'Confirm Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reject Modal ── */}
      {showRejectModal && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 50, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', padding: '1rem',
          }}
        >
          <div
            className="animate-slide-up"
            style={{
              background: 'var(--bg-secondary)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)', maxWidth: '420px', width: '100%',
              padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{ padding: '0.65rem', borderRadius: '12px', background: 'rgba(239,68,68,0.12)', color: '#f87171', flexShrink: 0 }}>
                <ShieldAlert style={{ width: '1.4rem', height: '1.4rem' }} />
              </div>
              <div>
                <h4 style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem' }}>Reject Claim Request</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>Claim {claim.claim_number}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="form-group">
                <label className="form-label">
                  <AlertTriangle style={{ width: '0.7rem', height: '0.7rem' }} />
                  Predefined Reason
                </label>
                <select
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="form-input"
                >
                  {predefinedReasons.map((r, i) => (
                    <option key={i} value={r}>{r}</option>
                  ))}
                  <option value="Other (provide details below)">Other (provide details below)</option>
                </select>
              </div>

              {rejectionReason === 'Other (provide details below)' && (
                <div className="form-group">
                  <label className="form-label">Custom Explanation <span className="label-required">*</span></label>
                  <textarea
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    rows={3}
                    placeholder="Enter audit detail here..."
                    className="form-input"
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setShowRejectModal(false)}
                className="btn btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={rejectClaimMutation.isPending}
                className="btn btn-danger flex-1"
                style={{ cursor: 'pointer' }}
              >
                {rejectClaimMutation.isPending ? 'Processing...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ClaimDetailReview;
