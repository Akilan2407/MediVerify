import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Clock, ChevronLeft, Link as LinkIcon, Info } from 'lucide-react';
import { Claim } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { FraudScoreIndicator } from '../shared/FraudScoreIndicator';
import { ledgerService } from '../../services/api';
import { useSubmitEvidence } from '../../hooks/useClaims';
import { toast } from 'react-toastify';

interface ClaimDetailsProps {
  claim: Claim;
  onBack: () => void;
}

export const ClaimDetails: React.FC<ClaimDetailsProps> = ({ claim, onBack }) => {
  const [verifyingBlock, setVerifyingBlock] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const submitEvidenceMutation = useSubmitEvidence();
  const [evidenceItemId, setEvidenceItemId] = useState<number | null>(null);
  const [evidenceText, setEvidenceText] = useState('');

  const handleEvidenceSubmit = async (itemId: number) => {
    if (!evidenceText.trim()) {
      toast.warning('Please enter evidence explanation');
      return;
    }
    try {
      await submitEvidenceMutation.mutateAsync({ claimId: claim.claim_id, itemId, evidence: evidenceText });
      toast.success('Evidence submitted and flag overturned');
      setEvidenceItemId(null);
      setEvidenceText('');
    } catch (err) {
      toast.error('Failed to submit evidence');
    }
  };

  const handleBlockchainVerify = async () => {
    if (!claim.blockchain_tx_hash) {
      toast.warning('This claim is not yet cryptographically anchored to the blockchain.');
      return;
    }
    setVerifyingBlock(true);
    setVerificationResult(null);
    try {
      const data = await ledgerService.verifyBlockHash(claim.blockchain_tx_hash);
      setVerificationResult(data);
      if (data.verified) {
        toast.success('Block authenticity verified successfully.');
      } else {
        toast.error('Cryptographic signature check failed!');
      }
    } catch {
      toast.error('Connection to ledger validator failed');
    } finally {
      setVerifyingBlock(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back */}
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs transition hover:opacity-80" style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>
        <ChevronLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card space-y-5">
            <div className="flex justify-between items-center pb-4" style={{ borderBottom: '1px solid var(--border)' }}>
              <div>
                <span className="text-xs font-semibold font-mono" style={{ color: 'var(--text-secondary)' }}>{claim.claim_id}</span>
                <h3 className="text-xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{claim.claim_number}</h3>
              </div>
              <StatusBadge status={claim.claim_status} />
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { label: 'Patient', value: claim.patient_name || claim.patient_id },
                { label: 'Hospital Provider', value: claim.hospital_name || claim.hospital_id },
                { label: 'Created Date', value: new Date(claim.created_at).toLocaleDateString() },
              ].map((f, i) => (
                <div key={i} className="form-section" style={{ padding: '0.7rem 0.9rem' }}>
                  <span className="form-label" style={{ marginBottom: '0.3rem' }}>{f.label}</span>
                  <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)', display: 'block' }}>{f.value}</span>
                </div>
              ))}
            </div>

            {/* Bill Items */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)', letterSpacing: '0.08em' }}>Bill Items Breakdown</h4>
              <div className="pro-table-wrap">
                <table className="pro-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Item Details</th>
                      <th className="col-center">Qty</th>
                      <th className="col-right">Unit Price</th>
                      <th className="col-right">Deviation</th>
                      <th className="col-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claim.items && claim.items.length > 0 ? (
                      claim.items.map((item, idx) => (
                        <tr key={idx}>
                          <td>
                            <span className="badge" style={{ background: 'rgba(20,184,166,0.08)', color: 'var(--accent-primary)', borderColor: 'rgba(20,184,166,0.2)', fontSize: '0.62rem' }}>
                              {item.bill_category}
                            </span>
                          </td>
                          <td className="col-bold">{item.bill_item_name}</td>
                          <td className="col-center col-mono">{item.quantity}</td>
                          <td className="col-amount">${item.unit_price.toFixed(2)}</td>
                          <td className="col-right">
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: '0.78rem', color: item.price_deviation > 30 ? '#ef4444' : item.price_deviation > 0 ? '#f59e0b' : '#34d399' }}>
                              {item.price_deviation > 0 ? '+' : ''}{item.price_deviation}%
                            </span>
                          </td>
                          <td className="col-center">
                            {item.is_overturned ? (
                              <span className="badge badge-info" style={{ fontSize: '0.6rem' }} title={`Overturned: ${item.patient_evidence}`}>Overturned</span>
                            ) : item.is_validated ? (
                              <span className="badge badge-success" style={{ fontSize: '0.6rem' }}>Valid</span>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'center' }}>
                                <div style={{ position: 'relative' }} className="group">
                                  <span className="badge badge-danger" style={{ fontSize: '0.6rem', animation: 'soft-pulse 2s ease-in-out infinite', cursor: 'help' }}>Flagged</span>
                                  {item.xai_reason && (
                                    <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 w-48 p-2 bg-slate-800 text-white text-[10px] rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 text-center border border-slate-700">
                                      {item.xai_reason}
                                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                                    </div>
                                  )}
                                </div>
                                {claim.claim_status === 'pending' && (
                                  evidenceItemId === item.id ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.25rem' }}>
                                      <input type="text" value={evidenceText} onChange={e => setEvidenceText(e.target.value)} placeholder="Why is this valid?" className="form-input" style={{ padding: '0.25rem 0.4rem', fontSize: '0.7rem', textAlign: 'center', width: '110px' }} />
                                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center' }}>
                                        <button onClick={() => handleEvidenceSubmit(item.id!)} className="btn btn-primary btn-sm" style={{ padding: '0.2rem 0.5rem', fontSize: '0.65rem' }} disabled={submitEvidenceMutation.isPending}>Send</button>
                                        <button onClick={() => { setEvidenceItemId(null); setEvidenceText(''); }} className="btn btn-outline btn-sm" style={{ padding: '0.2rem 0.5rem', fontSize: '0.65rem' }}>Cancel</button>
                                      </div>
                                    </div>
                                  ) : (
                                    <button onClick={() => setEvidenceItemId(item.id!)} style={{ fontSize: '0.68rem', color: '#60a5fa', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Overturn</button>
                                  )
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>No bill items recorded.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="total-row">
              <span className="total-label">Total Claim Amount</span>
              <span className="total-amount">${claim.total_amount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Right column: AI & Blockchain */}
        <div className="space-y-6">
          {/* Risk Card */}
          <div className="card flex flex-col gap-4">
            <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>AI Security Profiler</h4>
            <FraudScoreIndicator score={claim.fraud_score} />

            <div className="p-3.5 rounded-xl text-xs space-y-2" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                <Info className="w-4 h-4 text-blue-400" />
                <span>AI Auditor Verdict</span>
              </div>
              <p style={{ color: 'var(--text-secondary)' }} className="leading-relaxed">
                {claim.ai_verification_result}
              </p>
            </div>
          </div>

          {/* Blockchain Proof */}
          <div className="card space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Blockchain Cryptographic Proof</h4>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--text-secondary)' }}>Verification Status</span>
                <span className={`inline-flex items-center gap-1 font-semibold ${claim.blockchain_verified ? 'text-emerald-400' : ''}`}
                  style={!claim.blockchain_verified ? { color: 'var(--text-secondary)' } : undefined}>
                  {claim.blockchain_verified ? (
                    <><ShieldCheck className="w-4 h-4" /> Cryptographically Locked</>
                  ) : (
                    <><Clock className="w-4 h-4" /> Unsubmitted</>
                  )}
                </span>
              </div>

              {claim.blockchain_tx_hash ? (
                <div className="space-y-3">
                  <div className="flex flex-col gap-1 p-2.5 rounded-xl font-mono text-[10px]"
                    style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                    <span className="font-sans font-semibold text-[9px] uppercase tracking-wider flex items-center gap-1">
                      <LinkIcon className="w-3.5 h-3.5 text-blue-400" /> Transaction Block Hash
                    </span>
                    <span className="mt-1 break-all select-all text-blue-400 hover:underline cursor-pointer">
                      {claim.blockchain_tx_hash}
                    </span>
                  </div>

                  <button
                    onClick={handleBlockchainVerify}
                    disabled={verifyingBlock}
                    className="btn btn-primary w-full text-xs font-semibold gap-1.5"
                    style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.25)' }}
                  >
                    {verifyingBlock ? 'Auditing Hash Linkage...' : 'Run Ledger Signature Check'}
                  </button>
                </div>
              ) : (
                <p className="text-xs italic leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  This claim is pending approval. Cryptographic blocks are generated upon claim approval.
                </p>
              )}
            </div>

            {verificationResult && (
              <div className={`p-3 rounded-xl border text-xs space-y-1 ${
                verificationResult.verified
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                  : 'bg-red-500/10 border-red-500/25 text-red-400'
              }`}>
                <div className="font-semibold flex items-center gap-1">
                  {verificationResult.verified ? (
                    <><ShieldCheck className="w-4 h-4" /> AUTHENTIC LEDGER RECORD</>
                  ) : (
                    <><ShieldAlert className="w-4 h-4" /> CHAIN COMPROMISED</>
                  )}
                </div>
                <p className="text-[11px] mt-1" style={{ color: 'var(--text-secondary)' }}>{verificationResult.message}</p>
                <div className="text-[10px] font-mono mt-1.5 flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                  <span>Block Index: #{verificationResult.block_index}</span>
                  <span>Checked: {new Date(verificationResult.checked_at).toLocaleTimeString()}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default ClaimDetails;
